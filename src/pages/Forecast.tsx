import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Loader2, Wind, Droplets, Gauge, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import BackButton from "@/components/BackButton";

interface ForecastDay {
  date: string;
  dayName: string;
  temp: number;
  minTemp: number;
  maxTemp: number;
  humidity: number;
  wind: number;
  pressure: number;
  icon: string;
  description: string;
  aqi: {
    value: number;
    category: string;
    color: string;
    components: any;
  } | null;
}

interface ForecastData {
  location: {
    name: string;
    country: string;
    lat: number;
    lon: number;
  };
  forecast: ForecastDay[];
}

const Forecast = () => {
  const navigate = useNavigate();
  const [city, setCity] = useState("London");
  const [days, setDays] = useState("5");
  const [forecastData, setForecastData] = useState<ForecastData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchForecast();
  }, []);

  const fetchForecast = async () => {
    if (!city.trim()) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('weather-forecast', {
        body: { city: city.trim(), days: parseInt(days) }
      });

      if (error) throw error;

      if (data?.forecast) {
        setForecastData(data);
      } else {
        throw new Error('No forecast data received');
      }
    } catch (error: any) {
      console.error("Error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch forecast. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchForecast();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background/95 to-background/90 p-4 transition-all duration-300">
      <div className="container max-w-7xl mx-auto">
        <div className="mb-6">
          <BackButton onClick={() => navigate(-1)} />
        </div>

        <h1 className="text-3xl font-bold text-center mb-6 text-foreground transition-colors duration-300">
          🌤️ Weather Forecast
        </h1>

        <Card className="mb-6 shadow-elegant transition-all duration-300">
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 flex gap-3">
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Enter city name..."
                  disabled={isLoading}
                  className="flex-1 transition-all duration-300"
                />
                <Select value={days} onValueChange={setDays} disabled={isLoading}>
                  <SelectTrigger className="w-32 transition-all duration-300">
                    <SelectValue placeholder="Days" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 Days</SelectItem>
                    <SelectItem value="5">5 Days</SelectItem>
                    <SelectItem value="7">7 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                type="submit" 
                disabled={isLoading || !city.trim()}
                className="transition-all duration-300"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Loading...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4 mr-2" />
                    Search
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {forecastData && (
          <div className="mb-6">
            <div className="flex items-center justify-center gap-2 mb-6">
              <MapPin className="h-5 w-5 text-primary" />
              <h2 className="text-2xl font-semibold text-foreground transition-colors duration-300">
                {forecastData.location.name}, {forecastData.location.country}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {forecastData.forecast.map((day, index) => (
                <Card 
                  key={day.date} 
                  className={`shadow-elegant hover:shadow-xl transition-all duration-300 ${
                    index === 0 ? 'ring-2 ring-primary' : ''
                  }`}
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center justify-between">
                      <span className="transition-colors duration-300">
                        {index === 0 ? 'Today' : day.dayName}
                      </span>
                      <img 
                        src={`https://openweathermap.org/img/wn/${day.icon}@2x.png`}
                        alt={day.description}
                        className="h-12 w-12"
                      />
                    </CardTitle>
                    <p className="text-sm text-muted-foreground transition-colors duration-300">
                      {new Date(day.date).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="text-3xl font-bold text-foreground transition-colors duration-300">
                        {day.temp}°C
                      </div>
                      <div className="text-sm text-muted-foreground transition-colors duration-300">
                        {day.minTemp}° / {day.maxTemp}°
                      </div>
                      <p className="text-sm text-muted-foreground capitalize mt-1 transition-colors duration-300">
                        {day.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t transition-colors duration-300">
                      <div className="flex items-center gap-2 text-sm">
                        <Droplets className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground transition-colors duration-300">
                          Humidity: {day.humidity}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Wind className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground transition-colors duration-300">
                          Wind: {day.wind} m/s
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Gauge className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground transition-colors duration-300">
                          Pressure: {day.pressure} hPa
                        </span>
                      </div>
                    </div>

                    {day.aqi && (
                      <div className="pt-2 border-t transition-colors duration-300">
                        <div className="text-sm font-semibold mb-1 text-foreground transition-colors duration-300">
                          Air Quality
                        </div>
                        <div 
                          className="px-2 py-1 rounded text-sm font-medium text-white transition-all duration-300"
                          style={{ backgroundColor: day.aqi.color }}
                        >
                          {day.aqi.category} (AQI {day.aqi.value})
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {!forecastData && !isLoading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg transition-colors duration-300">
              Enter a city name to see the weather forecast
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Forecast;
