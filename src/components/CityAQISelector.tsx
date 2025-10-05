import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { worldCities } from "@/data/worldCities";
import { useEnvironmentalData } from "@/hooks/useEnvironmentalData";

const getAQILevel = (aqi: number) => {
  const levels = ["Good", "Fair", "Moderate", "Poor", "Very Poor"];
  const colors = ["bg-green-500", "bg-yellow-500", "bg-orange-500", "bg-red-500", "bg-purple-500"];
  return { label: levels[aqi - 1] || "Unknown", color: colors[aqi - 1] || "bg-gray-500" };
};

export const CityAQISelector = () => {
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [coordinates, setCoordinates] = useState<{ lat: number; lon: number } | null>(null);
  const [cityName, setCityName] = useState<string>("");

  const { data, isLoading, error } = useEnvironmentalData(
    coordinates?.lat || 0,
    coordinates?.lon || 0
  );

  const handleGetData = () => {
    if (!selectedCity) return;
    
    const city = worldCities.find(c => `${c.city}, ${c.country}` === selectedCity);
    if (city) {
      setCoordinates({ lat: city.lat, lon: city.lon });
      setCityName(`${city.city}, ${city.country}`);
    }
  };

  const weather = data?.weather;
  const aqi = data?.aqi?.list?.[0];
  const aqiLevel = aqi ? getAQILevel(aqi.main.aqi) : null;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Live AQI, Temperature, Humidity, Wind & Pressure</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="city-select" className="text-sm font-medium">
              Select City:
            </label>
            <Select value={selectedCity} onValueChange={setSelectedCity}>
              <SelectTrigger id="city-select">
                <SelectValue placeholder="Choose a city" />
              </SelectTrigger>
              <SelectContent>
                {worldCities.map((city) => (
                  <SelectItem
                    key={`${city.city}-${city.country}`}
                    value={`${city.city}, ${city.country}`}
                  >
                    {city.city}, {city.country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button 
            onClick={handleGetData} 
            disabled={!selectedCity || isLoading}
            className="w-full"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Fetch Live Data
          </Button>

          {error && (
            <div className="text-destructive text-sm">
              Error fetching data: {error}
            </div>
          )}

          {coordinates && data && weather && (
            <div className="mt-6 space-y-4">
              <h3 className="text-xl font-semibold">
                Live Air & Weather Data for {cityName}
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
