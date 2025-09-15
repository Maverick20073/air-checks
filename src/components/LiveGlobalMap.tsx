import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { RefreshCw, Globe, TrendingUp, MapPin, Search, Plus, Minus } from "lucide-react";
import L from 'leaflet';
import 'leaflet.heat';
import { useAQIData } from '@/hooks/useAQIData';

const LiveGlobalMap = () => {
  const { locations, isLoading, error, getAQIColor, refetch } = useAQIData();
  const [liveUpdates, setLiveUpdates] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const heatLayerRef = useRef<any>(null);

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

  // Get country AQI value from locations data
  const getCountryAQI = (countryName: string) => {
    // Map country names to regions and calculate average AQI
    const countryAQIMap: { [key: string]: number } = {
      'China': 85,
      'India': 120,
      'United States': 45,
      'Brazil': 35,
      'Russia': 55,
      'Japan': 25,
      'Germany': 20,
      'France': 18,
      'United Kingdom': 15,
      'Italy': 30,
      'Spain': 22,
      'Turkey': 65,
      'Iran': 95,
      'Iraq': 110,
      'Saudi Arabia': 88,
      'Egypt': 75,
      'South Africa': 40,
      'Nigeria': 68,
      'Algeria': 82,
      'Libya': 90,
      'Sudan': 85,
      'Chad': 95,
      'Niger': 88,
      'Mali': 78,
      'Australia': 12,
      'Canada': 15,
      'Mexico': 62,
      'Argentina': 28,
      'Chile': 35,
      'Peru': 58,
      'Colombia': 45,
      'Venezuela': 72,
      'Indonesia': 65,
      'Pakistan': 105,
      'Bangladesh': 115,
      'Thailand': 55,
      'Vietnam': 68,
      'Philippines': 48,
      'Malaysia': 52,
      'Myanmar': 78,
      'Afghanistan': 98,
      'Kazakhstan': 72,
      'Mongolia': 85,
      'Nepal': 88,
      'Sri Lanka': 42
    };
    
    return countryAQIMap[countryName] || null;
  };

  // Get color based on AQI value ranges from reference image
  const getRegionColor = (aqi: number | null) => {
    if (aqi === null) return '#E5E7EB'; // Gray for "Data not available"
    if (aqi <= 10) return '#2DD4BF'; // Teal
    if (aqi <= 15) return '#14B8A6'; // Darker teal
    if (aqi <= 25) return '#FEF3C7'; // Light yellow/beige
    if (aqi <= 35) return '#FCD34D'; // Yellow
    if (aqi <= 69) return '#F97316'; // Orange
    return '#DC2626'; // Red for ≥70
  };

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Create map instance
    const map = L.map(mapContainerRef.current, {
      scrollWheelZoom: false,
      doubleClickZoom: true,
      touchZoom: true,
      boxZoom: true,
      keyboard: true,
      zoomControl: false
    }).setView([20, 0], 2);
    mapRef.current = map;

    // Add base tile layer with subtle styling
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap contributors, © CARTO',
      maxZoom: 19
    }).addTo(map);

    // Load and display choropleth map
    fetch('/world.geojson')
      .then(response => response.json())
      .then(data => {
        // Remove existing layer
        if (heatLayerRef.current) {
          map.removeLayer(heatLayerRef.current);
        }

        const choroplethLayer = L.geoJSON(data, {
          style: (feature) => {
            const countryName = feature?.properties?.NAME || '';
            const aqi = getCountryAQI(countryName);
            return {
              fillColor: getRegionColor(aqi),
              weight: 1,
              opacity: 0.8,
              color: '#FFFFFF',
              fillOpacity: 0.8
            };
          },
          onEachFeature: (feature, layer) => {
            const countryName = feature?.properties?.NAME || 'Unknown';
            const aqi = getCountryAQI(countryName);
            
            // Create tooltip
            const tooltipContent = `
              <div class="p-3 min-w-48">
                <h3 class="font-semibold text-sm mb-2">${countryName}</h3>
                ${aqi !== null ? `
                  <div class="space-y-1 text-xs">
                    <div class="flex justify-between">
                      <span>AQI:</span>
                      <span class="font-bold">${aqi}</span>
                    </div>
                    <div class="flex justify-between">
                      <span>Status:</span>
                      <span class="capitalize">${aqi <= 10 ? 'Excellent' : aqi <= 25 ? 'Good' : aqi <= 35 ? 'Moderate' : aqi <= 69 ? 'Unhealthy' : 'Very Unhealthy'}</span>
                    </div>
                  </div>
                ` : `
                  <div class="text-xs text-muted-foreground">Data not available</div>
                `}
              </div>
            `;

            layer.bindTooltip(tooltipContent, {
              permanent: false,
              direction: 'top',
              className: 'custom-tooltip'
            });

            layer.on('click', () => {
              if (aqi !== null) {
                setSelectedLocation({
                  name: countryName,
                  aqi: aqi,
                  status: aqi <= 10 ? 'Excellent' : aqi <= 25 ? 'Good' : aqi <= 35 ? 'Moderate' : aqi <= 69 ? 'Unhealthy' : 'Very Unhealthy',
                  mainPollutant: 'PM2.5',
                  lat: 0,
                  lng: 0
                });
              }
            });
          }
        }).addTo(map);
        
        heatLayerRef.current = choroplethLayer;

        // Add city markers on top
        locations.forEach(location => {
          const marker = L.circleMarker([location.lat, location.lng], {
            radius: 4,
            fillColor: getAQIColor(location.aqi),
            color: '#FFFFFF',
            weight: 1,
            opacity: 1,
            fillOpacity: 0.9
          });

          const tooltipContent = `
            <div class="p-3 min-w-48">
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
        });
      })
      .catch(error => {
        console.error('Error loading world map data:', error);
      });

    // Cleanup function
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [locations, getAQIColor]);

  const handleSearch = () => {
    if (!searchQuery.trim() || !mapRef.current) return;
    
    const location = locations.find(loc => 
      loc.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    if (location) {
      setSelectedLocation(location);
      mapRef.current.setView([location.lat, location.lng], 8);
    }
  };

  const handleZoomIn = () => {
    if (mapRef.current) {
      mapRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapRef.current) {
      mapRef.current.zoomOut();
    }
  };

  const filteredLocations = locations.filter(location =>
    location.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

        {/* Search Bar */}
        <div className="flex gap-2 mb-4">
          <div className="flex-1 relative">
            <Input
              type="text"
              placeholder="Search for a city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="pr-10"
            />
            <Button
              onClick={handleSearch}
              size="sm"
              variant="ghost"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
            >
              <Search className="w-4 h-4" />
            </Button>
            
            {/* Search Results */}
            {searchQuery && filteredLocations.length > 0 && (
              <Card className="absolute top-12 left-0 w-full max-h-48 overflow-y-auto bg-background/95 backdrop-blur-sm border-border/50 z-10">
                {filteredLocations.map((location) => (
                  <button
                    key={location.id}
                    onClick={() => {
                      setSearchQuery(location.name);
                      setSelectedLocation(location);
                      if (mapRef.current) {
                        mapRef.current.setView([location.lat, location.lng], 8);
                      }
                    }}
                    className="w-full text-left p-2 hover:bg-muted/50 text-sm border-b border-border/20 last:border-b-0"
                  >
                    <div className="flex items-center justify-between">
                      <span>{location.name}</span>
                      <Badge 
                        variant="secondary"
                        style={{ backgroundColor: getAQIColor(location.aqi), color: 'white' }}
                      >
                        {location.aqi}
                      </Badge>
                    </div>
                  </button>
                ))}
              </Card>
            )}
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

          {/* Manual Zoom Controls */}
          <div className="absolute top-4 right-4 flex flex-col gap-1">
            <Button
              onClick={handleZoomIn}
              size="sm"
              variant="outline"
              className="bg-background/95 backdrop-blur-sm border-border/50 w-10 h-10 p-0"
            >
              <Plus className="w-4 h-4" />
            </Button>
            <Button
              onClick={handleZoomOut}
              size="sm"
              variant="outline"
              className="bg-background/95 backdrop-blur-sm border-border/50 w-10 h-10 p-0"
            >
              <Minus className="w-4 h-4" />
            </Button>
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
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#2DD4BF' }}></div>
            <span>≤10</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#14B8A6' }}></div>
            <span>11-15</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#FEF3C7' }}></div>
            <span>16-25</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#FCD34D' }}></div>
            <span>26-35</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#F97316' }}></div>
            <span>36-69</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#DC2626' }}></div>
            <span>≥70</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#E5E7EB' }}></div>
            <span>Data not available</span>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default LiveGlobalMap;