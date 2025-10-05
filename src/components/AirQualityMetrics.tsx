import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, TrendingDown, Wind, CloudRain, Sun, ThermometerSun } from "lucide-react";
import { LocationData } from "@/data/locations";
import { EnvironmentalData } from "@/hooks/useEnvironmentalData";

interface MetricCardProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  unit: string;
  status?: string;
  trend?: "up" | "down" | "stable";
  trendValue?: string;
  description?: string;
}

const MetricCard = ({ icon, title, value, unit, status, trend, trendValue, description }: MetricCardProps) => {
  const getStatusBadge = () => {
    if (!status) return null;
    
    const statusColors: Record<string, string> = {
      "good": "bg-aqi-good text-background",
      "moderate": "bg-aqi-moderate text-background", 
      "poor": "bg-aqi-unhealthy text-background",
      "unhealthy": "bg-aqi-unhealthy text-background",
      "very-unhealthy": "bg-aqi-very-unhealthy text-background",
      "hazardous": "bg-aqi-hazardous text-background",
    };

    return (
      <Badge className={statusColors[status.toLowerCase()] || "bg-muted"}>
        {status}
      </Badge>
    );
  };

  const getTrendIcon = () => {
    if (trend === "up") return <TrendingUp className="w-3 h-3 text-destructive" />;
    if (trend === "down") return <TrendingDown className="w-3 h-3 text-aqi-good" />;
    return null;
  };

  return (
    <Card className="p-4 bg-gradient-card shadow-air-card border-border/50 hover:shadow-glow transition-smooth group">
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 text-muted-foreground">
            {icon}
            <span className="text-sm font-medium">{title}</span>
          </div>
          {getStatusBadge()}
        </div>
        
        <div className="space-y-1">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-foreground">{value}</span>
            <span className="text-sm text-muted-foreground">{unit}</span>
          </div>
          
          {trend && trendValue && (
            <div className="flex items-center gap-1 text-xs">
              {getTrendIcon()}
              <span className={trend === "up" ? "text-destructive" : "text-aqi-good"}>
                {trendValue} from yesterday
              </span>
            </div>
          )}
        </div>

        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
    </Card>
  );
};

interface AirQualityMetricsProps {
  locationData: LocationData | null;
  environmentalData: EnvironmentalData | null;
  isLoading: boolean;
  error: string | null;
}

const AirQualityMetrics = ({ locationData, environmentalData, isLoading, error }: AirQualityMetricsProps) => {
  if (!locationData) {
    return (
      <Card className="p-6 bg-card/50 border-border/30">
        <p className="text-muted-foreground">Please select a location to view air quality data.</p>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="p-6 bg-card/50 border-border/30">
        <p className="text-muted-foreground">Loading environmental data...</p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6 bg-card/50 border-border/30">
        <p className="text-destructive">Error: {error}</p>
      </Card>
    );
  }

  // Extract data from environmental response
  const aqiValue = environmentalData?.aqi?.list?.[0]?.main?.aqi || 0;
  const aqiComponents = environmentalData?.aqi?.list?.[0]?.components;
  const weather = environmentalData?.weather;
  const nasaData = environmentalData?.nasa;

  const lastUpdated = new Date(environmentalData?.timestamp || new Date());
  const formattedTime = lastUpdated.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });
  const formattedDate = lastUpdated.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  });

  // AQI status mapping (OpenWeatherMap uses 1-5 scale)
  const getAQIStatus = (aqi: number): string => {
    if (aqi === 1) return 'Good';
    if (aqi === 2) return 'Fair';
    if (aqi === 3) return 'Moderate';
    if (aqi === 4) return 'Poor';
    return 'Very Poor';
  };

  // Convert AQI scale to US EPA scale for display
  const convertAQIToUSScale = (aqi: number): number => {
    const mapping: Record<number, number> = {
      1: 50,   // Good
      2: 100,  // Fair
      3: 150,  // Moderate
      4: 200,  // Poor
      5: 300,  // Very Poor
    };
    return mapping[aqi] || 0;
  };

  const currentLocation = locationData.state 
    ? `${locationData.name}, ${locationData.state}, ${locationData.country}`
    : `${locationData.name}, ${locationData.country}`;

  return (
    <div className="space-y-6">
      {/* Location Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">{currentLocation}</h1>
        <p className="text-sm text-muted-foreground">
          Last updated: {formattedTime} • {formattedDate}
        </p>
      </div>

      {/* Main AQI Display */}
      <Card className="p-6 md:p-8 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg md:text-xl font-semibold">Air Quality Index</h2>
              <Badge variant="secondary" className="bg-primary/20">
                {getAQIStatus(aqiValue)}
              </Badge>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl md:text-6xl font-bold text-primary">{convertAQIToUSScale(aqiValue)}</span>
              <span className="text-muted-foreground">/ 500</span>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <div>
              <div className="text-sm text-muted-foreground">Temperature</div>
              <div className="text-xl font-semibold">{weather?.main?.temp?.toFixed(1) || 'N/A'}°C</div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Humidity</div>
              <div className="text-xl font-semibold">{weather?.main?.humidity || 'N/A'}%</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Detailed Metrics Grid */}
      <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={<Wind className="w-5 h-5" />}
          title="PM2.5"
          value={aqiComponents?.pm2_5?.toFixed(1) || 'N/A'}
          unit="μg/m³"
          status={aqiValue <= 2 ? "good" : aqiValue <= 3 ? "moderate" : "poor"}
          trend="stable"
          trendValue="0%"
          description="Fine particulate matter"
        />
        <MetricCard
          icon={<Wind className="w-5 h-5" />}
          title="PM10"
          value={aqiComponents?.pm10?.toFixed(1) || 'N/A'}
          unit="μg/m³"
          status={aqiValue <= 2 ? "good" : aqiValue <= 3 ? "moderate" : "poor"}
          trend="stable"
          trendValue="0%"
          description="Inhalable particulate matter"
        />
        <MetricCard
          icon={<CloudRain className="w-5 h-5" />}
          title="CO"
          value={aqiComponents?.co ? (aqiComponents.co / 1000).toFixed(2) : 'N/A'}
          unit="mg/m³"
          status="good"
          trend="stable"
          trendValue="0%"
          description="Carbon monoxide levels"
        />
        <MetricCard
          icon={<Sun className="w-5 h-5" />}
          title="Ozone (O₃)"
          value={aqiComponents?.o3?.toFixed(1) || 'N/A'}
          unit="μg/m³"
          status={aqiValue <= 2 ? "good" : "moderate"}
          trend="stable"
          trendValue="0%"
          description="Ground-level ozone"
        />
      </div>

      {/* NASA POWER Climate Data */}
      {nasaData && Object.keys(nasaData).length > 0 && (
        <Card className="p-6 bg-card/50 border-border/30">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <ThermometerSun className="w-5 h-5" />
            NASA POWER Climate Data
          </h3>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <div className="text-sm text-muted-foreground">Avg Temperature (2m)</div>
              <div className="text-2xl font-bold">
                {nasaData.T2M 
                  ? `${(Object.values(nasaData.T2M).reduce((a: number, b: number) => a + b, 0) / Object.values(nasaData.T2M).length).toFixed(1)}°C` 
                  : 'N/A'}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Avg Precipitation</div>
              <div className="text-2xl font-bold">
                {nasaData.PRECTOTCORR 
                  ? `${(Object.values(nasaData.PRECTOTCORR).reduce((a: number, b: number) => a + b, 0) / Object.values(nasaData.PRECTOTCORR).length).toFixed(2)} mm` 
                  : 'N/A'}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Avg Humidity (2m)</div>
              <div className="text-2xl font-bold">
                {nasaData.RH2M 
                  ? `${(Object.values(nasaData.RH2M).reduce((a: number, b: number) => a + b, 0) / Object.values(nasaData.RH2M).length).toFixed(1)}%` 
                  : 'N/A'}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* CO2 Data Reference */}
      <Card className="p-6 bg-card/50 border-border/30">
        <h3 className="text-lg font-semibold mb-2">Global CO₂ Data</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Access comprehensive global CO₂ and greenhouse gas emissions data from Our World in Data
        </p>
        <a 
          href={environmentalData?.co2Url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-primary hover:underline text-sm font-medium"
        >
          View OWID CO₂ Dataset →
        </a>
      </Card>
    </div>
  );
};

export default AirQualityMetrics;
