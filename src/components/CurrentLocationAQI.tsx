import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, MapPin } from "lucide-react";
import { useEnvironmentalData } from "@/hooks/useEnvironmentalData";

const getAQILevel = (aqi: number) => {
  const levels = ["Good", "Fair", "Moderate", "Poor", "Very Poor"];
  const colors = ["bg-green-500", "bg-yellow-500", "bg-orange-500", "bg-red-500", "bg-purple-500"];
  return { label: levels[aqi - 1] || "Unknown", color: colors[aqi - 1] || "bg-gray-500" };
};

export const CurrentLocationAQI = () => {
  const [coordinates, setCoordinates] = useState<{ lat: number; lon: number } | null>(null);
  const [locationName, setLocationName] = useState<string>("");
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const { data, isLoading, error } = useEnvironmentalData(
    coordinates?.lat || 0,
    coordinates?.lon || 0
  );

  const handleGetLocation = () => {
    setGeoError(null);
    setIsLocating(true);

    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser.");
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setCoordinates({ lat, lon });
        setIsLocating(false);
      },
      (err) => {
        setGeoError("Unable to retrieve your location. Please allow location access.");
        setIsLocating(false);
        console.error("Geolocation error:", err);
      }
    );
  };

  const weather = data?.weather;
  const aqi = data?.aqi?.list?.[0];
  const aqiLevel = aqi ? getAQILevel(aqi.main.aqi) : null;

  // Update location name when weather data is available
  React.useEffect(() => {
    if (weather?.name) {
      setLocationName(weather.name);
    }
  }, [weather]);

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Get Live Location, AQI & Weather Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={handleGetLocation} 
            disabled={isLocating || isLoading}
            className="w-full"
          >
            {(isLocating || isLoading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {!isLocating && !isLoading && <MapPin className="mr-2 h-4 w-4" />}
            Get Current Location Data
          </Button>

          {geoError && (
            <Alert variant="destructive">
              <AlertDescription>{geoError}</AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription>Error fetching data: {error}</AlertDescription>
            </Alert>
          )}

          {coordinates && isLocating && (
            <div className="text-sm text-muted-foreground">
              Latitude: {coordinates.lat.toFixed(4)}, Longitude: {coordinates.lon.toFixed(4)}
              <br />
              Fetching live AQI and weather...
            </div>
          )}

          {coordinates && data && weather && (
            <div className="mt-6 space-y-4">
              <h3 className="text-xl font-semibold">
                Current Location: {locationName || 'Unknown'}
              </h3>
              
              {aqiLevel && (
                <div className="flex items-center gap-2">
                  <Badge className={`${aqiLevel.color} text-white`}>
                    AQI: {aqi.main.aqi} ({aqiLevel.label})
                  </Badge>
                </div>
              )}

              <ul className="space-y-3 pl-5 list-none">
                <li className="flex items-start">
                  <strong className="min-w-[140px]">AQI:</strong>
                  <span>{aqi.main.aqi} ({aqiLevel?.label || 'Unknown'})</span>
                </li>
                <li className="flex items-start">
                  <strong className="min-w-[140px]">Temperature:</strong>
                  <span>{weather.main.temp.toFixed(1)} °C</span>
                </li>
                <li className="flex items-start">
                  <strong className="min-w-[140px]">Humidity:</strong>
                  <span>{weather.main.humidity} %</span>
                </li>
                <li className="flex items-start">
                  <strong className="min-w-[140px]">Wind Speed:</strong>
                  <span>{weather.wind.speed.toFixed(1)} m/s</span>
                </li>
                <li className="flex items-start">
                  <strong className="min-w-[140px]">Pressure:</strong>
                  <span>{weather.main.pressure} hPa</span>
                </li>
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
