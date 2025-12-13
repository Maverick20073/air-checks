import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface WeatherData {
  city: string;
  country: string;
  description: string;
  temp: number;
  humidity: number;
  pressure: number;
  wind: number;
}

interface AQIData {
  aqi: number;
  level: string;
}

const getAQILevel = (aqi: number): string => {
  const levels = ["", "Good", "Fair", "Moderate", "Poor", "Very Poor"];
  return levels[aqi] || "Unknown";
};

const getAQIColor = (aqi: number): string => {
  switch (aqi) {
    case 1: return "text-green-600 dark:text-green-400";
    case 2: return "text-yellow-600 dark:text-yellow-400";
    case 3: return "text-orange-600 dark:text-orange-400";
    case 4: return "text-red-600 dark:text-red-400";
    case 5: return "text-purple-600 dark:text-purple-400";
    default: return "text-muted-foreground";
  }
};

export function SmartWeatherWidget() {
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aqi, setAqi] = useState<AQIData | null>(null);

  const clearMessages = () => {
    setError("");
    setStatus("");
    setWeather(null);
    setAqi(null);
  };

  const fetchWeatherAndAQI = async (lat: number, lon: number) => {
    try {
      const { data, error: fnError } = await supabase.functions.invoke("fetch-environmental-data", {
        body: { lat, lon }
      });

      if (fnError) throw fnError;

      // Parse weather data from raw OpenWeatherMap response
      if (data?.weather) {
        const w = data.weather;
        setWeather({
          city: w.name || "Unknown",
          country: w.sys?.country || "",
          description: w.weather?.[0]?.description || "",
          temp: Math.round(w.main?.temp || 0),
          humidity: w.main?.humidity || 0,
          pressure: w.main?.pressure || 0,
          wind: w.wind?.speed || 0
        });
      }

      // Parse AQI from raw OpenWeatherMap air_pollution response
      // Structure is: { coord: {...}, list: [{ main: { aqi: 1-5 }, components: {...} }] }
      if (data?.aqi?.list?.[0]?.main?.aqi !== undefined) {
        const aqiValue = data.aqi.list[0].main.aqi;
        setAqi({
          aqi: aqiValue,
          level: getAQILevel(aqiValue)
        });
      }
    } catch (err: any) {
      throw new Error(err.message || "Failed to fetch weather data");
    }
  };

  const handleSearch = async () => {
    const trimmedCity = city.trim();
    if (!trimmedCity) {
      setError("Please enter a city name.");
      return;
    }

    clearMessages();
    setLoading(true);
    setStatus("Loading...");

    try {
      // First geocode the city to get coordinates
      const { data: geoData, error: geoError } = await supabase.functions.invoke("geocode-location", {
        body: { query: trimmedCity }
      });

      if (geoError || !geoData?.lat || !geoData?.lon) {
        throw new Error("City not found");
      }

      await fetchWeatherAndAQI(geoData.lat, geoData.lon);
      setStatus("");
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
      setStatus("");
    } finally {
      setLoading(false);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported in this browser.");
      return;
    }

    clearMessages();
    setStatus("Detecting your location...");
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          await fetchWeatherAndAQI(latitude, longitude);
          setStatus("");
        } catch (err: any) {
          setError(err.message || "Something went wrong.");
          setStatus("");
        } finally {
          setLoading(false);
        }
      },
      () => {
        setError("Unable to get location permission.");
        setStatus("");
        setLoading(false);
      }
    );
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !loading) {
      handleSearch();
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-center">Weather & AQI</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Row */}
        <div className="flex gap-2">
          <Input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter city (e.g. Hyderabad)"
            disabled={loading}
          />
          <Button onClick={handleSearch} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>

        {/* Location Button */}
        <Button
          variant="secondary"
          className="w-full"
          onClick={handleUseLocation}
          disabled={loading}
        >
          <MapPin className="h-4 w-4 mr-2" />
          Use My Location
        </Button>

        {/* Status */}
        {status && (
          <p className="text-sm text-muted-foreground text-center">{status}</p>
        )}

        {/* Error */}
        {error && (
          <p className="text-sm text-destructive text-center">{error}</p>
        )}

        {/* Results */}
        {weather && (
          <div className="space-y-2 pt-4 border-t">
            <div className="flex justify-between">
              <span className="font-medium">Location:</span>
              <span>{weather.city}{weather.country ? `, ${weather.country}` : ""}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Conditions:</span>
              <span className="capitalize">{weather.description}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Temperature:</span>
              <span>{weather.temp} °C</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Humidity:</span>
              <span>{weather.humidity} %</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Pressure:</span>
              <span>{weather.pressure} hPa</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Wind Speed:</span>
              <span>{weather.wind} m/s</span>
            </div>
            {aqi && (
              <div className="flex justify-between">
                <span className="font-medium">Air Quality:</span>
                <span className={getAQIColor(aqi.aqi)}>
                  {aqi.aqi} ({aqi.level})
                </span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
