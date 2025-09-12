import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Globe, TrendingUp, MapPin } from "lucide-react";
import L from 'leaflet';
import { useAQIData } from '@/hooks/useAQIData';

const LiveGlobalMap = () => {
  const { locations, isLoading, error, getAQIColor, refetch } = useAQIData();
  const [liveUpdates, setLiveUpdates] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.Marker[]>([]);

  const getStatusColor = (status: string) => {
    const normalizedStatus = status.toLowerCase().replace(/\s+/g, "-");
    switch (normalizedStatus) {
      case "good": return "border-l-aqi-good";
      case "moderate": return "border-l-aqi-moderate";
      case "unhealthy-for-sensitive-groups": return "border-l-aqi-unhealthy";
      case "unhealthy": return "border-l-aqi-very-unhealthy";
      case "very-unhealthy": return "border-l-aqi-very-unhealthy";
      case "hazardous": return "border-l-aqi-hazardous";
      default: return "border-l-muted";
    }
  };

  const getStatusBgColor = (status: string) => {
    const normalizedStatus = status.toLowerCase().replace(/\s+/g, "-");
    switch (normalizedStatus) {
      case "good": return "bg-aqi-good";
      case "moderate": return "bg-aqi-moderate";
      case "unhealthy-for-sensitive-groups": return "bg-aqi-unhealthy";
      case "unhealthy": return "bg-aqi-very-unhealthy";
      case "very-unhealthy": return "bg-aqi-very-unhealthy";
      case "hazardous": return "bg-aqi-hazardous";
      default: return "bg-muted";
    }
  };

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Create map instance with disabled scroll wheel zoom
    const map = L.map(mapContainerRef.current, {
      scrollWheelZoom: false, // Disable scroll wheel zoom
      doubleClickZoom: true,  // Keep double-click zoom
      touchZoom: true,        // Keep pinch-to-zoom on mobile
      boxZoom: true,         // Keep box zoom
      keyboard: true         // Keep keyboard zoom
    }).setView([20, 0], 2);
    mapRef.current = map;

    // Add custom zoom control
    const zoomControl = L.control.zoom({
      position: 'topright'
    });
    zoomControl.addTo(map);

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Custom marker function
    const createCustomMarker = (location: any) => {
      const color = getAQIColor(location.aqi);
      const size = Math.max(8, Math.min(20, location.aqi / 15));
      
      const customIcon = L.divIcon({
        html: `
          <div style="
            background-color: ${color};
            width: ${size}px;
            height: ${size}px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 10px;
            font-weight: bold;
          ">
            ${location.aqi}
          </div>
        `,
        className: 'aqi-marker',
        iconSize: [size + 4, size + 4],
        iconAnchor: [(size + 4) / 2, (size + 4) / 2]
      });

      return L.marker([location.lat, location.lng], { icon: customIcon });
    };

    // Add markers when locations are loaded
    if (locations.length > 0) {
      markersRef.current.forEach(marker => marker.remove());
      markersRef.current = [];

      locations.forEach(location => {
        const marker = createCustomMarker(location);
        
        // Create tooltip content
        const tooltipContent = `
          <div class="p-2 min-w-48">
            <div class="flex items-center gap-2 mb-2">
              <div class="w-3 h-3 rounded-full" style="background-color: ${getAQIColor(location.aqi)}"></div>
              <h3 class="font-semibold text-sm">${location.name}</h3>
            </div>
            <div class="space-y-1 text-xs">
              <div class="flex justify-between">
                <span>AQI:</span>
                <span class="font-bold">${location.aqi}</span>
              </div>
              <div class="flex justify-between">
                <span>Status:</span>
                <span class="capitalize">${location.status}</span>
              </div>
              <div class="flex justify-between">
                <span>Main Pollutant:</span>
                <span>${location.mainPollutant}</span>
              </div>
              <div class="mt-2 p-2 bg-gray-50 rounded text-xs">
                <strong>Health Advice:</strong><br>
                ${location.healthAdvice}
              </div>
              <div class="text-xs text-gray-500 mt-1">
                Updated: ${location.lastUpdated}
              </div>
            </div>
          </div>
        `;

        marker
          .bindTooltip(tooltipContent, {
            permanent: false,
            direction: 'top',
            offset: [0, -10],
            className: 'custom-tooltip'
          })
          .on('click', () => {
            setSelectedLocation(location);
            map.setView([location.lat, location.lng], 8);
          })
          .addTo(map);

        markersRef.current.push(marker);
      });
    }

    // Cleanup function
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [locations, getAQIColor]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      setLiveUpdates(prev => prev + 1);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveUpdates(prev => prev + 1);
    }, 45 * 60 * 1000); // Update every 45 minutes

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
            <span>{locations.length} locations monitored</span>
          </div>
        </div>

        {/* Interactive Map */}
        <div className="relative">
          <div className="bg-gradient-air-quality rounded-lg border border-border/30 overflow-hidden">
            <div className="h-96 md:h-[500px] relative">
              {isLoading ? (
                <div className="absolute inset-0 flex items-center justify-center bg-card/50">
                  <div className="text-center">
                    <RefreshCw className="w-8 h-8 animate-spin text-primary mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Loading AQI data...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="absolute inset-0 flex items-center justify-center bg-card/50">
                  <div className="text-center">
                    <Globe className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-destructive">{error}</p>
                    <Button variant="outline" size="sm" onClick={handleRefresh} className="mt-2">
                      Try Again
                    </Button>
                  </div>
                </div>
              ) : (
                <div ref={mapContainerRef} className="w-full h-full" />
              )}
            </div>
          </div>

          {/* Selected Location Details */}
          {selectedLocation && (
            <div className="absolute top-4 right-4 bg-card/95 backdrop-blur-sm p-4 rounded-lg border border-border/50 max-w-xs">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-4 h-4 text-primary" />
                <h4 className="font-semibold text-sm">{selectedLocation.name}</h4>
                <button
                  onClick={() => setSelectedLocation(null)}
                  className="ml-auto text-muted-foreground hover:text-foreground"
                >
                  ×
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>AQI:</span>
                  <span className="font-bold" style={{color: getAQIColor(selectedLocation.aqi)}}>{selectedLocation.aqi}</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className="capitalize">{selectedLocation.status}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pollutant:</span>
                  <span>{selectedLocation.mainPollutant}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Location Data Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {locations.map((location) => (
            <Card 
              key={location.id}
              className={`p-3 bg-card/50 border-l-4 ${getStatusColor(location.status)} hover:bg-card/80 transition-smooth cursor-pointer group`}
              onClick={() => {
                setSelectedLocation(location);
                if (mapRef.current) {
                  mapRef.current.setView([location.lat, location.lng], 8);
                }
              }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-sm text-foreground">{location.name}</h4>
                  <div className="w-2 h-2 bg-live rounded-full animate-live-pulse"></div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-bold text-foreground">AQI: {location.aqi}</div>
                    <Badge className={`${getStatusBgColor(location.status)} text-background text-xs`}>
                      {location.status}
                    </Badge>
                  </div>
                </div>
                
                <div className="text-xs text-muted-foreground">
                  <div>Pollutant: {location.mainPollutant}</div>
                  <div>Updated: {location.lastUpdated}</div>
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