import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Loader2, Wind, Droplets, Gauge, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import PageLayout from "@/components/layout/PageLayout";
import BottomNav from "@/components/layout/BottomNav";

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
    <>
      <PageLayout className="pb-20 md:pb-0">
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              🌤️ Weather Forecast
            </h1>
            <p className="text-muted-foreground mt-1">
              Get detailed weather forecasts for any city
            </p>
          </div>

          {/* Search Form */}
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 flex flex-col sm:flex-row gap-3">
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Enter city name..."
                    disabled={isLoading}
                    className="flex-1"
                  />
                  <Select value={days} onValueChange={setDays} disabled={isLoading}>
                    <SelectTrigger className="w-full sm:w-32">
                      <SelectValue placeholder="Days" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">3 Days</SelectItem>
                      <SelectItem value="5">5 Days</SelectItem>
                      <SelectItem value="7">7 Days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={isLoading || !city.trim()} className="w-full sm:w-auto">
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

          {/* Results */}
          {forecastData && (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                <h2 className="text-xl sm:text-2xl font-semibold">
                  {forecastData.location.name}, {forecastData.location.country}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                {forecastData.forecast.map((day, index) => (
                  <Card 
                    key={day.date} 
                    className={`hover:shadow-lg transition-shadow ${
                      index === 0 ? 'ring-2 ring-primary' : ''
                    }`}
                  >
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center justify-between">
                        <span>{index === 0 ? 'Today' : day.dayName}</span>
                        <img 
                          src={`https://openweathermap.org/img/wn/${day.icon}@2x.png`}
                          alt={day.description}
                          className="h-10 w-10"
                        />
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {new Date(day.date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <div className="text-2xl font-bold">{day.temp}°C</div>
                        <div className="text-xs text-muted-foreground">
                          {day.minTemp}° / {day.maxTemp}°
                        </div>
                        <p className="text-xs text-muted-foreground capitalize mt-1">
                          {day.description}
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t text-xs">
                        <div className="flex items-center gap-2">
                          <Droplets className="h-3 w-3 text-primary" />
                          <span className="text-muted-foreground">Humidity: {day.humidity}%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Wind className="h-3 w-3 text-primary" />
                          <span className="text-muted-foreground">Wind: {day.wind} m/s</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Gauge className="h-3 w-3 text-primary" />
                          <span className="text-muted-foreground">Pressure: {day.pressure} hPa</span>
                        </div>
                      </div>

                      {day.aqi && (
                        <div className="pt-2 border-t">
                          <div className="text-xs font-semibold mb-1">Air Quality</div>
                          <div 
                            className="px-2 py-1 rounded text-xs font-medium text-white"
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
              <p className="text-muted-foreground">
                Enter a city name to see the weather forecast
              </p>
            </div>
          )}
        </div>
      </PageLayout>
      
      <BottomNav />
    </>
  );
};

export default Forecast;
