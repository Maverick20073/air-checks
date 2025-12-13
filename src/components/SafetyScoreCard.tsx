import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, Wind, Thermometer, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface SafetyData {
  score: number;
  status: 'Safe' | 'Moderate' | 'Unhealthy' | 'Hazardous';
  aqi: number;
  pm25: number;
  temp: number;
  wind: number;
  location: string;
}

const computeSafetyScore = (aqi: number, temp: number, wind: number): number => {
  let score = 100;

  if (aqi <= 50) score -= 0;
  else if (aqi <= 100) score -= 15;
  else if (aqi <= 150) score -= 35;
  else if (aqi <= 200) score -= 55;
  else score -= 75;

  if (temp > 35) score -= 10;
  if (wind < 2) score -= 10;

  return Math.max(0, Math.min(100, score));
};

const getStatus = (score: number): SafetyData['status'] => {
  if (score >= 80) return 'Safe';
  if (score >= 60) return 'Moderate';
  if (score >= 40) return 'Unhealthy';
  return 'Hazardous';
};

const getStatusColor = (status: SafetyData['status']) => {
  switch (status) {
    case 'Safe': return 'text-green-500';
    case 'Moderate': return 'text-yellow-500';
    case 'Unhealthy': return 'text-orange-500';
    case 'Hazardous': return 'text-red-500';
  }
};

const getScoreRingColor = (status: SafetyData['status']) => {
  switch (status) {
    case 'Safe': return 'stroke-green-500';
    case 'Moderate': return 'stroke-yellow-500';
    case 'Unhealthy': return 'stroke-orange-500';
    case 'Hazardous': return 'stroke-red-500';
  }
};

const getHealthRecommendations = (status: SafetyData['status']): string[] => {
  switch (status) {
    case 'Safe':
      return [
        'Great time for outdoor activities',
        'No precautions needed',
        'Enjoy your time outside!'
      ];
    case 'Moderate':
      return [
        'Sensitive groups should limit prolonged outdoor exertion',
        'Consider wearing a mask if you have respiratory issues',
        'Stay hydrated'
      ];
    case 'Unhealthy':
      return [
        'Wear an N95 mask outdoors',
        'Avoid outdoor exercise',
        'Keep windows closed',
        'Use air purifiers indoors'
      ];
    case 'Hazardous':
      return [
        'Stay indoors if possible',
        'Wear N95 mask if going outside is necessary',
        'Avoid all outdoor physical activities',
        'Seek medical attention if experiencing symptoms'
      ];
  }
};

export const SafetyScoreCard = () => {
  const [data, setData] = useState<SafetyData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cityInput, setCityInput] = useState('');
  const [showCityInput, setShowCityInput] = useState(false);

  const fetchSafetyData = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);

    try {
      const { data: result, error: fnError } = await supabase.functions.invoke(
        'fetch-environmental-data',
        { body: { lat, lon } }
      );

      if (fnError) throw fnError;

      const aqi = result.aqi?.list?.[0]?.main?.aqi || 0;
      const pm25 = result.aqi?.list?.[0]?.components?.pm2_5 || 0;
      const temp = result.weather?.main?.temp || 0;
      const wind = result.weather?.wind?.speed || 0;
      const location = result.weather?.name || 'Unknown';

      const score = computeSafetyScore(aqi * 50, temp, wind); // Convert 1-5 scale to approx AQI
      const status = getStatus(score);

      setData({ score, status, aqi: aqi * 50, pm25, temp, wind, location });
    } catch (err: any) {
      setError(err.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchSafetyData(pos.coords.latitude, pos.coords.longitude),
      () => {
        setLoading(false);
        setShowCityInput(true);
        setError('Location access denied. Enter city manually.');
      }
    );
  };

  const handleCitySearch = async () => {
    if (!cityInput.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const { data: geoData, error: geoError } = await supabase.functions.invoke(
        'geocode-location',
        { body: { query: cityInput } }
      );

      if (geoError || !geoData.locations?.length) {
        throw new Error('City not found');
      }

      const { lat, lon } = geoData.locations[0];
      await fetchSafetyData(lat, lon);
      setShowCityInput(false);
    } catch (err: any) {
      setError(err.message || 'Failed to find city');
      setLoading(false);
    }
  };

  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = data ? circumference - (data.score / 100) * circumference : circumference;

  return (
    <Card className="w-full bg-card border-border">
      <CardContent className="p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4 text-center">
          Is It Safe to Go Outside Right Now?
        </h2>

        {!data && !loading && (
          <div className="space-y-3">
            <Button onClick={handleUseLocation} className="w-full" size="lg">
              <MapPin className="mr-2 h-4 w-4" />
              Use My Location
            </Button>

            {showCityInput && (
              <div className="flex gap-2">
                <Input
                  placeholder="Enter city name"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCitySearch()}
                />
                <Button onClick={handleCitySearch}>Check</Button>
              </div>
            )}

            {error && <p className="text-destructive text-sm text-center">{error}</p>}
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground mt-2">Checking safety...</p>
          </div>
        )}

        {data && !loading && (
          <div className="flex flex-col items-center space-y-4">
            {/* Score Ring */}
            <div className="relative w-32 h-32">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="45"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted/30"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="45"
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={getScoreRingColor(data.status)}
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-foreground">{data.score}</span>
                <span className="text-xs text-muted-foreground">/ 100</span>
              </div>
            </div>

            {/* Status */}
            <div className={`text-xl font-semibold ${getStatusColor(data.status)}`}>
              {data.status}
            </div>

            {/* Location */}
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {data.location}
            </p>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-4 w-full pt-2 border-t border-border">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">AQI</p>
                <p className="font-semibold text-foreground">{Math.round(data.aqi)}</p>
              </div>
              <div className="text-center flex flex-col items-center">
                <Thermometer className="h-3 w-3 text-muted-foreground" />
                <p className="font-semibold text-foreground">{Math.round(data.temp)}°C</p>
              </div>
              <div className="text-center flex flex-col items-center">
                <Wind className="h-3 w-3 text-muted-foreground" />
                <p className="font-semibold text-foreground">{data.wind.toFixed(1)} m/s</p>
              </div>
            </div>

            {/* Health Recommendations */}
            <div className="w-full pt-3 border-t border-border">
              <p className="text-xs font-medium text-muted-foreground mb-2">Recommendations:</p>
              <ul className="space-y-1">
                {getHealthRecommendations(data.status).map((tip, i) => (
                  <li key={i} className="text-xs text-foreground flex items-start gap-2">
                    <span className={`mt-1 w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      data.status === 'Safe' ? 'bg-green-500' :
                      data.status === 'Moderate' ? 'bg-yellow-500' :
                      data.status === 'Unhealthy' ? 'bg-orange-500' : 'bg-red-500'
                    }`} />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => { setData(null); setShowCityInput(false); }}
            >
              Check Another Location
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
