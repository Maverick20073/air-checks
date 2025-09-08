import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Globe, TrendingUp } from "lucide-react";

interface CountryData {
  name: string;
  aqi: number;
  status: string;
  lastUpdated: string;
}

const LiveGlobalMap = () => {
  const [liveUpdates, setLiveUpdates] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [monitoredLocations] = useState(32);

  const countryData: CountryData[] = [
    { name: "United States", aqi: 187, status: "very unhealthy", lastUpdated: "6:54:20 AM" },
    { name: "China", aqi: 227, status: "hazardous", lastUpdated: "6:54:20 AM" },
    { name: "India", aqi: 272, status: "hazardous", lastUpdated: "6:54:20 AM" },
    { name: "Russia", aqi: 192, status: "very unhealthy", lastUpdated: "6:54:20 AM" },
    { name: "Brazil", aqi: 214, status: "hazardous", lastUpdated: "6:54:20 AM" },
    { name: "Canada", aqi: 50, status: "good", lastUpdated: "6:54:20 AM" },
    { name: "Australia", aqi: 244, status: "hazardous", lastUpdated: "6:54:20 AM" },
    { name: "Germany", aqi: 86, status: "moderate", lastUpdated: "6:54:20 AM" },
    { name: "France", aqi: 73, status: "moderate", lastUpdated: "6:54:20 AM" },
  ];

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase().replace(" ", "-")) {
      case "good": return "border-l-aqi-good";
      case "moderate": return "border-l-aqi-moderate";
      case "unhealthy": return "border-l-aqi-unhealthy";
      case "very-unhealthy": return "border-l-aqi-very-unhealthy";
      case "hazardous": return "border-l-aqi-hazardous";
      default: return "border-l-muted";
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status.toLowerCase().replace(" ", "-")) {
      case "good": return "bg-aqi-good";
      case "moderate": return "bg-aqi-moderate";
      case "unhealthy": return "bg-aqi-unhealthy";
      case "very-unhealthy": return "bg-aqi-very-unhealthy";
      case "hazardous": return "bg-aqi-hazardous";
      default: return "bg-muted";
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLiveUpdates(prev => prev + 1);
    setIsRefreshing(false);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveUpdates(prev => prev + 1);
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Live Global Air Quality Map</h3>
            <Badge variant="outline" className="bg-live/10 text-live border-live/20">
              <div className="w-2 h-2 bg-live rounded-full mr-1 animate-live-pulse"></div>
              Live Updates: {liveUpdates}
            </Badge>
          </div>
          
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh Data
          </Button>
        </div>

        {/* Live Status */}
        <div className="flex items-center justify-between p-3 bg-card/30 rounded-lg border border-border/30">
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 bg-live rounded-full animate-live-pulse"></div>
            <span className="text-muted-foreground">🌍 Real-time air quality monitoring • Click on any region to view detailed data</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <TrendingUp className="w-3 h-3" />
            <span>{monitoredLocations} locations monitored</span>
          </div>
        </div>

        {/* Interactive Map Placeholder */}
        <div className="relative">
          <div className="bg-gradient-air-quality rounded-lg p-6 text-center border border-border/30">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2">
                <div className="w-3 h-3 bg-live rounded-full animate-live-pulse"></div>
                <span className="text-sm font-medium text-muted-foreground">
                  Live Interactive World Map
                </span>
              </div>
              
              <div className="bg-card/20 p-8 rounded-lg border-2 border-dashed border-border/50">
                <Globe className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-sm">
                  Interactive world map with real-time AQI data would be displayed here
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Integration with mapping services like Mapbox or Google Maps
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Country Data Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {countryData.map((country, index) => (
            <Card 
              key={index}
              className={`p-3 bg-card/50 border-l-4 ${getStatusColor(country.status)} hover:bg-card/80 transition-smooth cursor-pointer group`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-sm text-foreground">{country.name}</h4>
                  <div className="w-2 h-2 bg-live rounded-full animate-live-pulse"></div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-bold text-foreground">AQI: {country.aqi}</div>
                    <Badge className={`${getStatusBgColor(country.status)} text-background text-xs`}>
                      {country.status}
                    </Badge>
                  </div>
                </div>
                
                <div className="text-xs text-muted-foreground">
                  Updated: {country.lastUpdated}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Map Legend */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-aqi-good rounded"></div>
            <span>Good (0-50)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-aqi-moderate rounded"></div>
            <span>Moderate (51-100)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-aqi-unhealthy rounded"></div>
            <span>Unhealthy (101-150)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-aqi-very-unhealthy rounded"></div>
            <span>Very Unhealthy (151-200)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-aqi-hazardous rounded"></div>
            <span>Hazardous (201+)</span>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default LiveGlobalMap;