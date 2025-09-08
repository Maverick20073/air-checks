import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, Wind, Eye, Zap, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react";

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

const AirQualityMetrics = () => {
  const currentLocation = "Mumbai, Maharashtra, India";
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="space-y-6">
      {/* Location Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">{currentLocation}</h2>
        <p className="text-sm text-muted-foreground">
          Last updated: {lastUpdated}
        </p>
      </div>

      {/* Main AQI Display */}
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50 text-center">
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Activity className="w-5 h-5" />
            <span className="font-medium">Air Quality Index</span>
          </div>
          
          <div className="space-y-2">
            <div className="text-5xl font-bold text-foreground">113</div>
            <div className="text-sm text-muted-foreground">AQI</div>
            <Badge className="bg-aqi-unhealthy text-background text-sm px-3 py-1">
              Unhealthy
            </Badge>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <AlertTriangle className="w-4 h-4" />
            <span>Sensitive people should limit outdoor activities</span>
          </div>
        </div>
      </Card>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={<Wind className="w-4 h-4" />}
          title="PM2.5"
          value={68}
          unit="μg/m³"
          trend="up"
          trendValue="+12%"
          description="Fine particles that can penetrate deep into lungs"
        />
        
        <MetricCard
          icon={<Eye className="w-4 h-4" />}
          title="PM10"
          value={99}
          unit="μg/m³"
          trend="down"
          trendValue="-5%"
          description="Larger particles affecting respiratory system"
        />
        
        <MetricCard
          icon={<Zap className="w-4 h-4" />}
          title="CO₂"
          value={468}
          unit="ppm"
          trend="up"
          trendValue="+8%"
          description="Carbon dioxide concentration levels"
        />
        
        <MetricCard
          icon={<Activity className="w-4 h-4" />}
          title="Ozone"
          value={100}
          unit="μg/m³"
          trend="stable"
          description="Ground-level ozone concentration"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3 justify-center">
        <Button variant="outline" size="sm">
          View Historical Data
        </Button>
        <Button variant="outline" size="sm">
          Set Alert
        </Button>
        <Button variant="outline" size="sm">
          Share Location
        </Button>
        <Button variant="default" size="sm" className="bg-gradient-primary">
          Get Health Recommendations
        </Button>
      </div>
    </div>
  );
};

export default AirQualityMetrics;