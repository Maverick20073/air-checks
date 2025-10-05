import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Wind, Droplets, Gauge, ThermometerSun, Cloud } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LocationData } from "@/data/locations";
import { EnvironmentalData } from "@/hooks/useEnvironmentalData";

interface AirQualityMetricsProps {
  locationData: LocationData | null;
  environmentalData: EnvironmentalData | null;
  isLoading: boolean;
  error: string | null;
}

const getAQILevel = (aqi: number) => {
  if (aqi === 1) return { label: "Good", color: "bg-green-500" };
  if (aqi === 2) return { label: "Fair", color: "bg-yellow-500" };
  if (aqi === 3) return { label: "Moderate", color: "bg-orange-500" };
  if (aqi === 4) return { label: "Poor", color: "bg-red-500" };
  return { label: "Very Poor", color: "bg-purple-500" };
};

const AirQualityMetrics: React.FC<AirQualityMetricsProps> = ({
  locationData,
  environmentalData,
  isLoading,
  error,
}) => {
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-4 w-[200px]" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!environmentalData) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>No environmental data available. Please check API configuration.</AlertDescription>
      </Alert>
    );
  }

  const weather = environmentalData.weather?.main ? environmentalData.weather : null;
  const aqi = environmentalData.aqi?.list?.[0];
  const aqiLevel = aqi ? getAQILevel(aqi.main.aqi) : null;
  const hasNasaData = environmentalData.nasa && Object.keys(environmentalData.nasa).length > 0;

  console.log("Environmental Data:", {
    hasWeather: !!weather,
    hasAqi: !!aqi,
    hasNasaData,
    hasCo2Url: !!environmentalData.co2Url,
    nasaKeys: environmentalData.nasa ? Object.keys(environmentalData.nasa) : [],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">{locationData?.name || weather?.name || "Location"}</h2>
        {aqiLevel && (
          <Badge className={`${aqiLevel.color} text-white`}>
            AQI: {aqiLevel.label}
          </Badge>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Current Weather */}
        {weather && (
          <>
            <Card key="temperature">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ThermometerSun className="h-5 w-5" />
                  Temperature
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{weather.main.temp?.toFixed(1)}°C</p>
                <p className="text-sm text-muted-foreground">
                  Feels like: {weather.main.feels_like?.toFixed(1)}°C
                </p>
              </CardContent>
            </Card>

            <Card key="humidity">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="h-5 w-5" />
                  Humidity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{weather.main.humidity}%</p>
              </CardContent>
            </Card>

            <Card key="wind-speed">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wind className="h-5 w-5" />
                  Wind Speed
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{weather.wind?.speed?.toFixed(1)} m/s</p>
              </CardContent>
            </Card>

            <Card key="pressure">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gauge className="h-5 w-5" />
                  Pressure
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{weather.main.pressure} hPa</p>
              </CardContent>
            </Card>

            <Card key="condition">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cloud className="h-5 w-5" />
                  Condition
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold capitalize">{weather.weather?.[0]?.description || "N/A"}</p>
              </CardContent>
            </Card>
          </>
        )}

        {/* Air Quality Components */}
        {aqi && (
          <Card key="air-quality">
            <CardHeader>
              <CardTitle>Air Quality Components</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>PM2.5:</span>
                <span className="font-semibold">{aqi.components.pm2_5?.toFixed(2)} μg/m³</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>PM10:</span>
                <span className="font-semibold">{aqi.components.pm10?.toFixed(2)} μg/m³</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>NO₂:</span>
                <span className="font-semibold">{aqi.components.no2?.toFixed(2)} μg/m³</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>O₃:</span>
                <span className="font-semibold">{aqi.components.o3?.toFixed(2)} μg/m³</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* No Data Alert if no weather and no aqi */}
        {!weather && !aqi && (
          <Card key="no-data" className="md:col-span-2 lg:col-span-3">
            <CardContent className="pt-6">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Weather and AQI data currently unavailable. Please check your OpenWeatherMap API key configuration. NASA climate data is still available below.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        )}
      </div>

      {/* NASA POWER Climate Data */}
      {hasNasaData && (
        <Card key="nasa-data">
          <CardHeader>
            <CardTitle>NASA POWER Climate Data</CardTitle>
            <CardDescription>Historical climate parameters (Latest Valid Data)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {environmentalData.nasa?.T2M && Object.keys(environmentalData.nasa.T2M).length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground">Temperature (2m)</p>
                  <p className="text-xl font-semibold">
                    {(() => {
                      const validTemps = Object.values(environmentalData.nasa.T2M).filter(v => v > -100);
                      const latestTemp = validTemps[validTemps.length - 1];
                      return latestTemp !== undefined ? `${latestTemp.toFixed(1)}°C` : 'N/A';
                    })()}
                  </p>
                </div>
              )}
              {environmentalData.nasa?.RH2M && Object.keys(environmentalData.nasa.RH2M).length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground">Relative Humidity (2m)</p>
                  <p className="text-xl font-semibold">
                    {(() => {
                      const validHumidity = Object.values(environmentalData.nasa.RH2M).filter(v => v > -100);
                      const latestHumidity = validHumidity[validHumidity.length - 1];
                      return latestHumidity !== undefined ? `${latestHumidity.toFixed(1)}%` : 'N/A';
                    })()}
                  </p>
                </div>
              )}
              {environmentalData.nasa?.PRECTOTCORR && Object.keys(environmentalData.nasa.PRECTOTCORR).length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground">Precipitation</p>
                  <p className="text-xl font-semibold">
                    {(() => {
                      const validPrecip = Object.values(environmentalData.nasa.PRECTOTCORR).filter(v => v > -100);
                      const latestPrecip = validPrecip[validPrecip.length - 1];
                      return latestPrecip !== undefined ? `${latestPrecip.toFixed(2)} mm` : 'N/A';
                    })()}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* CO2 Data Link */}
      {environmentalData.co2Url && (
        <Card key="co2-url">
          <CardHeader>
            <CardTitle>CO₂ & GHG Data</CardTitle>
            <CardDescription>Global environmental statistics from OWID</CardDescription>
          </CardHeader>
          <CardContent>
            <a
              href={environmentalData.co2Url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              View CO₂ Dataset →
            </a>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AirQualityMetrics;
