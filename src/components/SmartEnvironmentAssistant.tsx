import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

const cities = [
  { country: "USA", city: "New York", lat: 40.7128, lon: -74.006 },
  { country: "UK", city: "London", lat: 51.5074, lon: -0.1278 },
  { country: "India", city: "New Delhi", lat: 28.6139, lon: 77.209 },
  { country: "India", city: "Mumbai", lat: 19.076, lon: 72.8777 },
  { country: "India", city: "Hyderabad", lat: 17.3768704, lon: 78.4924672 },
  { country: "Australia", city: "Sydney", lat: -33.8688, lon: 151.2093 },
  { country: "Japan", city: "Tokyo", lat: 35.6762, lon: 139.6503 },
  { country: "China", city: "Beijing", lat: 39.9042, lon: 116.4074 },
  { country: "France", city: "Paris", lat: 48.8566, lon: 2.3522 },
  { country: "Germany", city: "Berlin", lat: 52.52, lon: 13.405 },
];

const explanations = {
  temperature: (temp: number) => {
    if (temp < 0) return "Freezing cold. Stay warm!";
    if (temp < 15) return "Cool weather, possibly needs a jacket.";
    if (temp < 25) return "Comfortable, pleasant temperature.";
    if (temp < 35) return "Warm weather, stay hydrated.";
    return "Very hot! Avoid prolonged sun exposure.";
  },
  humidity: (hum: number) => {
    if (hum < 30) return "Low humidity, air is dry.";
    if (hum < 60) return "Comfortable humidity level.";
    return "High humidity, it may feel muggy.";
  },
  wind: (speed: number) => {
    if (speed < 1) return "Calm, little or no wind.";
    if (speed < 5) return "Light breeze.";
    if (speed < 15) return "Moderate wind.";
    return "Strong wind—be careful outdoors.";
  },
  aqi: (aqi: number) => {
    const levels = ["Good", "Fair", "Moderate", "Poor", "Very Poor"];
    const messages = [
      "Air quality is good. Safe to go outside.",
      "Air quality is fair. Usually acceptable.",
      "Air quality is moderate. Sensitive groups should take care.",
      "Air quality is poor. Limit prolonged outdoor exertion.",
      "Air quality is very poor. Avoid outdoor activities.",
    ];
    return `${levels[aqi - 1]}: ${messages[aqi - 1]}`;
  },
};

export const SmartEnvironmentAssistant = () => {
  const [selectedCity, setSelectedCity] = useState<string>("live");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const { toast } = useToast();

  const handleQuery = async () => {
    setLoading(true);
    setData(null);

    try {
      let lat: number, lon: number;

      if (selectedCity === "live") {
        if (!navigator.geolocation) {
          toast({
            title: "Error",
            description: "Geolocation is not supported by your browser.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });

        lat = position.coords.latitude;
        lon = position.coords.longitude;
      } else {
        const [latStr, lonStr] = selectedCity.split(",");
        lat = parseFloat(latStr);
        lon = parseFloat(lonStr);
      }

      const today = new Date();
      const startDate = new Date(today.getFullYear(), 0, 1);
      const formattedStartDate = startDate.toISOString().split("T")[0].replace(/-/g, "");
      const formattedEndDate = today.toISOString().split("T")[0].replace(/-/g, "");

      const { data: envData, error } = await supabase.functions.invoke(
        "fetch-environmental-data",
        {
          body: {
            lat,
            lon,
            startDate: formattedStartDate,
            endDate: formattedEndDate,
          },
        }
      );

      if (error) throw error;

      const temperature = envData.weather?.main?.temp;
      const humidity = envData.weather?.main?.humidity;
      const windSpeed = envData.weather?.wind?.speed;
      const aqi = envData.aqi?.list?.[0]?.main?.aqi;
      const locationName = envData.weather?.name || "Your location";

      setData({
        locationName,
        temperature,
        humidity,
        windSpeed,
        aqi,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch environmental data.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>AI Assistant for Real-time Weather & AQI</CardTitle>
          <CardDescription>
            Select a city or use your live location to get AI-powered environmental insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="city-select" className="text-sm font-medium">
              Select a City or choose Live Location
            </label>
            <Select value={selectedCity} onValueChange={setSelectedCity}>
              <SelectTrigger>
                <SelectValue placeholder="Choose location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="live">🌐 Use My Live Location</SelectItem>
                {cities.map((city) => (
                  <SelectItem
                    key={`${city.city}-${city.country}`}
                    value={`${city.lat},${city.lon}`}
                  >
                    {city.city}, {city.country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleQuery} disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Fetching data...
              </>
            ) : (
              "Ask AI about Current Conditions"
            )}
          </Button>

          {data && (
            <div className="space-y-4 mt-6">
              <Card className="bg-muted/50">
                <CardHeader>
                  <CardTitle className="text-lg">Current Conditions</CardTitle>
                  <CardDescription>{data.locationName}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="font-semibold">Temperature:</span> {data.temperature}°C
                    </div>
                    <div>
                      <span className="font-semibold">Humidity:</span> {data.humidity}%
                    </div>
                    <div>
                      <span className="font-semibold">Wind Speed:</span> {data.windSpeed} m/s
                    </div>
                    <div>
                      <span className="font-semibold">AQI:</span> {data.aqi}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-primary/5 border-primary/20">
                <CardHeader>
                  <CardTitle className="text-lg">AI Analysis</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div>
                    <span className="font-semibold text-primary">Temperature:</span>{" "}
                    {explanations.temperature(data.temperature)}
                  </div>
                  <div>
                    <span className="font-semibold text-primary">Humidity:</span>{" "}
                    {explanations.humidity(data.humidity)}
                  </div>
                  <div>
                    <span className="font-semibold text-primary">Wind:</span>{" "}
                    {explanations.wind(data.windSpeed)}
                  </div>
                  <div>
                    <span className="font-semibold text-primary">Air Quality Index:</span>{" "}
                    {explanations.aqi(data.aqi)}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
