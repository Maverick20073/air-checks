import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "leaflet.markercluster";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "next-themes";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Loader2, MapPin, Wind, Cloud, CloudRain, Thermometer, Layers, Search, Moon, Sun, Monitor, Navigation, LocateFixed } from "lucide-react";
import { worldCities } from "@/data/worldCities";

interface CityData {
  name: string;
  lat: number;
  lon: number;
  aqi?: number;
  temp?: number;
  weather?: string;
  humidity?: number;
}

const MapView = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const markerClusterGroup = useRef<L.MarkerClusterGroup | null>(null);
  const layersRef = useRef<{
    clouds?: L.TileLayer;
    precipitation?: L.TileLayer;
    temperature?: L.TileLayer;
    wind?: L.TileLayer;
    pm25?: L.TileLayer;
    no2?: L.TileLayer;
    so2?: L.TileLayer;
    ozone?: L.TileLayer;
    aqi?: L.TileLayer;
  }>({});
  const [loading, setLoading] = useState(true);
  const [citiesData, setCitiesData] = useState<CityData[]>([]);
  const [activeView, setActiveView] = useState<'heatmap' | 'cities'>('heatmap');
  const [activeLayers, setActiveLayers] = useState<string[]>(['aqi']);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredCities, setFilteredCities] = useState<typeof worldCities>([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [locatingUser, setLocatingUser] = useState(false);
  const userLocationMarkerRef = useRef<L.Marker | null>(null);
  const userLocationCircleRef = useRef<L.Circle | null>(null);
  const [clickedLocationData, setClickedLocationData] = useState<{
    aqi?: number;
    aqiComponents?: any;
    temp?: number;
    weather?: string;
    humidity?: number;
    lat?: number;
    lon?: number;
  } | null>(null);
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const getThemeIcon = () => {
    switch (theme) {
      case 'light':
        return <Sun className="h-4 w-4" />;
      case 'dark':
        return <Moon className="h-4 w-4" />;
      default:
        return <Monitor className="h-4 w-4" />;
    }
  };

  const getAQIColor = (aqi: number) => {
    if (aqi <= 50) return "#22c55e";   // Good - emerald green
    if (aqi <= 100) return "#eab308";  // Moderate - amber
    if (aqi <= 150) return "#f97316";  // Unhealthy for sensitive - orange
    if (aqi <= 200) return "#ef4444";  // Unhealthy - red
    if (aqi <= 300) return "#a855f7";  // Very unhealthy - violet
    return "#991b1b";                  // Hazardous - deep crimson
  };

  const getAQILabel = (aqi: number) => {
    if (aqi <= 50) return "Good";
    if (aqi <= 100) return "Moderate";
    if (aqi <= 150) return "Unhealthy for Sensitive";
    if (aqi <= 200) return "Unhealthy";
    if (aqi <= 300) return "Very Unhealthy";
    return "Hazardous";
  };

  const fetchCityData = async (city: { name: string; lat: number; lon: number }) => {
    try {
      const { data, error } = await supabase.functions.invoke("get-aqi", {
        body: { city: city.name, lat: city.lat, lon: city.lon },
      });

      if (error) throw error;

      return {
        name: city.name,
        lat: city.lat,
        lon: city.lon,
        aqi: typeof data.aqi === 'number' ? data.aqi : 0,
        temp: data.weather?.temp || 0,
        weather: data.weather?.description || "N/A",
        humidity: data.weather?.humidity || 0,
      };
    } catch (error) {
      console.error(`Error fetching data for ${city.name}:`, error);
      return {
        name: city.name,
        lat: city.lat,
        lon: city.lon,
      };
    }
  };

  const toggleLayer = (layerType: string) => {
    setActiveLayers(prev => {
      if (prev.includes(layerType)) {
        // Remove layer
        if (layersRef.current[layerType as keyof typeof layersRef.current]) {
          map.current?.removeLayer(layersRef.current[layerType as keyof typeof layersRef.current]!);
        }
        return prev.filter(l => l !== layerType);
      } else {
        // Add layer
        if (layersRef.current[layerType as keyof typeof layersRef.current]) {
          layersRef.current[layerType as keyof typeof layersRef.current]?.addTo(map.current!);
        }
        return [...prev, layerType];
      }
    });
  };

  const toggleView = (view: 'heatmap' | 'cities') => {
    setActiveView(view);
    if (view === 'cities') {
      map.current?.setView([20, 0], 4);
    } else {
      map.current?.setView([20, 0], 2);
    }
  };

  useEffect(() => {
    const initMap = async () => {
      if (!mapContainer.current) return;

      const openWeatherKey = import.meta.env.VITE_OPENWEATHER_API_KEY;
      if (!openWeatherKey) {
        toast({
          title: "Error",
          description: "OpenWeather API key not configured",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Initialize map
      map.current = L.map(mapContainer.current).setView([20, 0], 2);

      // Base layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map.current);

      // Weather layers from OpenWeatherMap
      layersRef.current.clouds = L.tileLayer(
        `https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.6 }
      );

      layersRef.current.precipitation = L.tileLayer(
        `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.6 }
      );

      layersRef.current.temperature = L.tileLayer(
        `https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.6 }
      );

      layersRef.current.wind = L.tileLayer(
        `https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.5 }
      );

      layersRef.current.pm25 = L.tileLayer(
        `https://tile.openweathermap.org/map/pm2_5/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.7 }
      );

      layersRef.current.no2 = L.tileLayer(
        `https://tile.openweathermap.org/map/no2/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.7 }
      );

      layersRef.current.so2 = L.tileLayer(
        `https://tile.openweathermap.org/map/so2/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.7 }
      );

      layersRef.current.ozone = L.tileLayer(
        `https://tile.openweathermap.org/map/o3/{z}/{x}/{y}.png?appid=${openWeatherKey}`,
        { opacity: 0.7 }
      );

      // AQI heatmap from AQICN
      layersRef.current.aqi = L.tileLayer(
        'https://tiles.aqicn.org/tiles/usepa-aqi/{z}/{x}/{y}.png',
        {
          attribution: '© <a href="https://aqicn.org">AQICN</a>',
          opacity: 0.7
        }
      );

      // Add initial AQI layer
      layersRef.current.aqi.addTo(map.current);

      // Add map click handler
      map.current.on('click', async (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        try {
          const { data, error } = await supabase.functions.invoke("get-aqi", {
            body: { lat, lon: lng },
          });

          if (!error && data) {
            setClickedLocationData({
              aqi: typeof data.aqi === 'number' ? data.aqi : 0,
              aqiComponents: data.aqiComponents,
              temp: data.weather?.temp || 0,
              weather: data.weather?.description || "N/A",
              humidity: data.weather?.humidity || 0,
              lat,
              lon: lng,
            });
          }
        } catch (error) {
          console.error('Error fetching location data:', error);
        }
      });

      // Initialize marker cluster group
      markerClusterGroup.current = L.markerClusterGroup({
        maxClusterRadius: 80,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
        iconCreateFunction: function(cluster) {
          const count = cluster.getChildCount();
          let size = 'small';
          if (count > 20) size = 'large';
          else if (count > 10) size = 'medium';
          
          return L.divIcon({
            html: `<div style="
              width: 40px;
              height: 40px;
              border-radius: 50%;
              background-color: rgba(59, 130, 246, 0.8);
              border: 3px solid white;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: bold;
              font-size: 14px;
              color: white;
              box-shadow: 0 0 15px rgba(59, 130, 246, 0.5);
            ">${count}</div>`,
            className: 'marker-cluster',
            iconSize: L.point(40, 40)
          });
        }
      });

      // Fetch data for cities
      setLoading(true);
      const majorCities = worldCities.slice(0, 50).map(c => ({ name: c.city, lat: c.lat, lon: c.lon }));
      const citiesWithData = await Promise.all(
        majorCities.map((city) => fetchCityData(city))
      );

      setCitiesData(citiesWithData);

      // Add markers for cities
      citiesWithData.forEach((city) => {
        if (!map.current || !city.aqi) return;

        const icon = L.divIcon({
          className: 'custom-marker',
          html: `<div style="
            width: 30px;
            height: 30px;
            border-radius: 50%;
            background-color: ${getAQIColor(city.aqi)};
            border: 3px solid white;
            box-shadow: 0 0 10px ${getAQIColor(city.aqi)};
            transition: transform 0.2s;
          "></div>`,
          iconSize: [30, 30],
        });

        const marker = L.marker([city.lat, city.lon], { icon })
          .bindPopup(`
            <div style="padding: 8px; min-width: 200px; color: #000;">
              <h3 style="font-weight: bold; font-size: 16px; margin-bottom: 8px;">${city.name}</h3>
              <div style="font-size: 14px; line-height: 1.6;">
                <div style="margin-bottom: 4px;">
                  <span style="font-weight: 600;">AQI:</span>
                  <span style="color: ${getAQIColor(city.aqi)}; font-weight: bold;"> ${city.aqi} - ${getAQILabel(city.aqi)}</span>
                </div>
                <div style="margin-bottom: 4px;">
                  <span style="font-weight: 600;">Temperature:</span> ${Math.round(city.temp!)}°C
                </div>
                <div style="margin-bottom: 4px;">
                  <span style="font-weight: 600;">Weather:</span> ${city.weather}
                </div>
                <div>
                  <span style="font-weight: 600;">Humidity:</span> ${city.humidity}%
                </div>
              </div>
            </div>
          `);

        markerClusterGroup.current?.addLayer(marker);
        markersRef.current.push(marker);
      });

      // Add cluster group to map
      if (markerClusterGroup.current) {
        map.current.addLayer(markerClusterGroup.current);
      }

      setLoading(false);
    };

    initMap();

    return () => {
      if (markerClusterGroup.current) {
        markerClusterGroup.current.clearLayers();
      }
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.current?.remove();
    };
  }, [toast]);

  const flyToCity = (city: CityData | { lat: number; lon: number; city?: string; name?: string }) => {
    if (!map.current) return;
    map.current.flyTo([city.lat, city.lon], 10, {
      duration: 1.5,
      easeLinearity: 0.25
    });
    setShowAutocomplete(false);
    setSearchQuery("");
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.length > 1) {
      const filtered = worldCities
        .filter(city => 
          city.city.toLowerCase().includes(query.toLowerCase()) ||
          city.country.toLowerCase().includes(query.toLowerCase())
        )
        .slice(0, 10);
      setFilteredCities(filtered);
      setShowAutocomplete(true);
    } else {
      setFilteredCities([]);
      setShowAutocomplete(false);
    }
  };

  const goToMyLocation = () => {
    if (!navigator.geolocation) {
      toast({ title: "Error", description: "Geolocation is not supported by your browser", variant: "destructive" });
      return;
    }

    setLocatingUser(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;

        if (!map.current) { setLocatingUser(false); return; }

        // Remove previous user location markers
        if (userLocationMarkerRef.current) {
          map.current.removeLayer(userLocationMarkerRef.current);
        }
        if (userLocationCircleRef.current) {
          map.current.removeLayer(userLocationCircleRef.current);
        }

        // Fly to user location like Google Maps
        map.current.flyTo([latitude, longitude], 15, {
          duration: 2,
          easeLinearity: 0.25,
        });

        // Add accuracy circle
        userLocationCircleRef.current = L.circle([latitude, longitude], {
          radius: accuracy,
          color: 'hsl(220, 90%, 56%)',
          fillColor: 'hsl(220, 90%, 56%)',
          fillOpacity: 0.1,
          weight: 1,
        }).addTo(map.current);

        // Add pulsing blue dot marker
        const pulsingIcon = L.divIcon({
          className: 'user-location-marker',
          html: `<div style="
            position: relative;
            width: 20px;
            height: 20px;
          ">
            <div style="
              position: absolute;
              inset: 0;
              border-radius: 50%;
              background: hsl(220, 90%, 56%);
              opacity: 0.3;
              animation: location-pulse 2s ease-out infinite;
            "></div>
            <div style="
              position: absolute;
              top: 4px; left: 4px;
              width: 12px;
              height: 12px;
              border-radius: 50%;
              background: hsl(220, 90%, 56%);
              border: 2.5px solid white;
              box-shadow: 0 0 8px hsl(220, 90%, 56%, 0.6);
            "></div>
          </div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        userLocationMarkerRef.current = L.marker([latitude, longitude], { icon: pulsingIcon })
          .addTo(map.current)
          .bindPopup(`<div style="text-align:center; padding:4px; color:#000;">
            <div style="font-weight:600; font-size:14px; margin-bottom:2px;">📍 Your Location</div>
            <div style="font-size:12px; color:#666;">${latitude.toFixed(5)}, ${longitude.toFixed(5)}</div>
          </div>`);

        // Fetch AQI data for user location
        try {
          const { data, error } = await supabase.functions.invoke("get-aqi", {
            body: { lat: latitude, lon: longitude },
          });
          if (!error && data) {
            setClickedLocationData({
              aqi: typeof data.aqi === 'number' ? data.aqi : 0,
              aqiComponents: data.aqiComponents,
              temp: data.weather?.temp || 0,
              weather: data.weather?.description || "N/A",
              humidity: data.weather?.humidity || 0,
              lat: latitude,
              lon: longitude,
            });
          }
        } catch (err) {
          console.error('Error fetching location AQI:', err);
        }

        setLocatingUser(false);
        toast({ title: "Location found", description: "Zoomed to your current location" });
      },
      (error) => {
        setLocatingUser(false);
        toast({ title: "Location error", description: error.message, variant: "destructive" });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30 p-4 md:p-6">
      <div className="container mx-auto max-w-7xl">
        <div className="mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1 flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary/10">
                  <MapPin className="h-6 w-6 text-primary" />
                </div>
                Global Weather & AQI Map
              </h1>
              <p className="text-sm text-muted-foreground ml-[52px]">
                Real-time air quality and weather conditions worldwide
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              {/* My Location Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={goToMyLocation}
                disabled={locatingUser}
                className="flex items-center gap-2 rounded-full"
              >
                {locatingUser ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LocateFixed className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">My Location</span>
              </Button>
              {/* Theme Toggle */}
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger className="w-[140px]">
                  <div className="flex items-center gap-2">
                    {getThemeIcon()}
                    <SelectValue placeholder="Theme" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">
                    <div className="flex items-center gap-2">
                      <Sun className="h-4 w-4" />
                      Light
                    </div>
                  </SelectItem>
                  <SelectItem value="dark">
                    <div className="flex items-center gap-2">
                      <Moon className="h-4 w-4" />
                      Dark
                    </div>
                  </SelectItem>
                  <SelectItem value="system">
                    <div className="flex items-center gap-2">
                      <Monitor className="h-4 w-4" />
                      System
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              
              {/* Location Picker */}
              <div className="relative w-full md:w-96">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="text"
                        placeholder="Search for a city..."
                        value={searchQuery}
                        onChange={(e) => handleSearch(e.target.value)}
                        onFocus={() => searchQuery.length > 1 && setShowAutocomplete(true)}
                        className="pl-10"
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Pick any place worldwide—dashboard updates in real-time.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              {/* Autocomplete Dropdown */}
              {showAutocomplete && filteredCities.length > 0 && (
                <Card className="absolute top-full mt-2 w-full max-h-96 overflow-y-auto z-50 shadow-lg">
                  <div className="p-2">
                    {filteredCities.map((city, index) => (
                      <button
                        key={`${city.city}-${city.country}-${index}`}
                        onClick={() => flyToCity(city)}
                        className="w-full text-left px-3 py-2 hover:bg-accent rounded-md transition-colors flex items-center gap-2"
                      >
                        <MapPin className="h-4 w-4 text-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{city.city}</div>
                          <div className="text-xs text-muted-foreground truncate">{city.country}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </Card>
              )}
              </div>
            </div>
          </div>
        </div>

        {/* View Toggle */}
        <Card className="mb-4 p-3 border-border/60 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <Button
              variant={activeView === 'heatmap' ? 'default' : 'ghost'}
              onClick={() => toggleView('heatmap')}
              className={`flex items-center gap-2 ${activeView === 'heatmap' ? '' : 'text-muted-foreground hover:text-foreground'}`}
              size="sm"
            >
              <Layers className="h-4 w-4" />
              Heatmap View
            </Button>
            <Button
              variant={activeView === 'cities' ? 'default' : 'ghost'}
              onClick={() => toggleView('cities')}
              className={`flex items-center gap-2 ${activeView === 'cities' ? '' : 'text-muted-foreground hover:text-foreground'}`}
              size="sm"
            >
              <MapPin className="h-4 w-4" />
              Cities View
            </Button>
          </div>
        </Card>

        {/* Weather Layer Controls */}
        <Card className="mb-4 p-4 border-border/60 shadow-sm">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2 text-foreground/80 uppercase tracking-wide">
            <Layers className="h-4 w-4 text-primary" />
            Layers
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'clouds', label: 'Clouds', icon: <Cloud className="h-3.5 w-3.5" /> },
              { key: 'precipitation', label: 'Rain', icon: <CloudRain className="h-3.5 w-3.5" /> },
              { key: 'temperature', label: 'Temp', icon: <Thermometer className="h-3.5 w-3.5" /> },
              { key: 'wind', label: 'Wind', icon: <Wind className="h-3.5 w-3.5" /> },
              { key: 'pm25', label: 'PM2.5', icon: null },
              { key: 'no2', label: 'NO₂', icon: null },
              { key: 'so2', label: 'SO₂', icon: null },
              { key: 'ozone', label: 'O₃', icon: null },
              { key: 'aqi', label: 'AQI', icon: null },
            ].map(layer => (
              <Button
                key={layer.key}
                variant={activeLayers.includes(layer.key) ? 'default' : 'outline'}
                onClick={() => toggleLayer(layer.key)}
                size="sm"
                className={`text-xs h-8 px-3 rounded-full transition-all ${
                  activeLayers.includes(layer.key) 
                    ? 'shadow-sm' 
                    : 'border-border/50 text-muted-foreground hover:text-foreground hover:border-border'
                }`}
              >
                {layer.icon && <span className="mr-1">{layer.icon}</span>}
                {layer.label}
              </Button>
            ))}
          </div>
        </Card>

        {/* Clicked Location Info */}
        {clickedLocationData && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Card className="mb-4 p-4 bg-accent/5 cursor-help">
                  <h3 className="font-semibold mb-3">Location Data</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="font-medium">Coordinates:</span>{' '}
                {clickedLocationData.lat?.toFixed(4)}, {clickedLocationData.lon?.toFixed(4)}
              </div>
              <div>
                <span className="font-medium">AQI:</span>{' '}
                <span style={{ color: getAQIColor(clickedLocationData.aqi || 0), fontWeight: 'bold' }}>
                  {clickedLocationData.aqi} - {getAQILabel(clickedLocationData.aqi || 0)}
                </span>
              </div>
              {clickedLocationData.aqiComponents && (
                <div className="text-xs space-y-1 mt-2">
                  <div className="font-medium">Air Pollutants:</div>
                  {clickedLocationData.aqiComponents.pm2_5 && (
                    <div>PM2.5: {clickedLocationData.aqiComponents.pm2_5.toFixed(2)} μg/m³</div>
                  )}
                  {clickedLocationData.aqiComponents.pm10 && (
                    <div>PM10: {clickedLocationData.aqiComponents.pm10.toFixed(2)} μg/m³</div>
                  )}
                  {clickedLocationData.aqiComponents.no2 && (
                    <div>NO₂: {clickedLocationData.aqiComponents.no2.toFixed(2)} μg/m³</div>
                  )}
                  {clickedLocationData.aqiComponents.o3 && (
                    <div>O₃: {clickedLocationData.aqiComponents.o3.toFixed(2)} μg/m³</div>
                  )}
                  {clickedLocationData.aqiComponents.so2 && (
                    <div>SO₂: {clickedLocationData.aqiComponents.so2.toFixed(2)} μg/m³</div>
                  )}
                </div>
              )}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="cursor-help">
                      <div>
                        <span className="font-medium">Temperature:</span> {clickedLocationData.temp?.toFixed(1)}°C
                      </div>
                      <div>
                        <span className="font-medium">Weather:</span> {clickedLocationData.weather}
                      </div>
                      <div>
                        <span className="font-medium">Humidity:</span> {clickedLocationData.humidity}%
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Includes temperature, humidity, wind, and visibility—perfect for daily planning.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <div className="mt-3 pt-3 border-t text-muted-foreground">
                {clickedLocationData.aqi && clickedLocationData.aqi <= 50 && "✓ Good air quality. Outdoor activity is safe."}
                {clickedLocationData.aqi && clickedLocationData.aqi > 50 && clickedLocationData.aqi <= 100 && "⚠ Moderate. Sensitive groups should limit prolonged outdoor activity."}
                {clickedLocationData.aqi && clickedLocationData.aqi > 100 && "⚠ Unhealthy. Limit outdoor exertion."}
              </div>
            </div>
          </Card>
              </TooltipTrigger>
              <TooltipContent>
                <p>AQI values update automatically. Tap for detailed pollutant breakdowns.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Sidebar with city list */}
          <div className="lg:col-span-1">
            <Card className="p-4 h-[calc(100vh-200px)] overflow-y-auto border-border/60 shadow-sm">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2 text-foreground/80 uppercase tracking-wide">
                <Wind className="h-4 w-4 text-primary" />
                Cities
              </h2>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="space-y-2">
                  {citiesData.map((city) => (
                    <Button
                      key={city.name}
                      variant="ghost"
                      className="w-full justify-start text-left"
                      onClick={() => flyToCity(city)}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor: city.aqi ? getAQIColor(city.aqi) : "#666",
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{city.name}</div>
                          {city.aqi && (
                            <div className="text-xs text-muted-foreground">
                              AQI: {city.aqi}
                            </div>
                          )}
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Map */}
          <div className="lg:col-span-3">
            <Card className="p-0 overflow-hidden h-[calc(100vh-200px)] relative border-border/60 shadow-md rounded-xl">
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
                  <div className="text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
                    <p className="text-muted-foreground">Loading global data...</p>
                  </div>
                </div>
              )}
              <div ref={mapContainer} className="w-full h-full" />
            </Card>
          </div>
        </div>

        {/* Legend */}
        <Card className="mt-4 p-4 border-border/60 shadow-sm">
          <h3 className="text-sm font-semibold mb-3 text-foreground/80 uppercase tracking-wide">AQI Legend</h3>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {[
              { label: "Good", range: "0-50", color: "#22c55e", bg: "bg-emerald-500/10" },
              { label: "Moderate", range: "51-100", color: "#eab308", bg: "bg-amber-500/10" },
              { label: "Sensitive", range: "101-150", color: "#f97316", bg: "bg-orange-500/10" },
              { label: "Unhealthy", range: "151-200", color: "#ef4444", bg: "bg-red-500/10" },
              { label: "Very Unhealthy", range: "201-300", color: "#a855f7", bg: "bg-violet-500/10" },
              { label: "Hazardous", range: "300+", color: "#991b1b", bg: "bg-red-900/10" },
            ].map((item) => (
              <div key={item.label} className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 ${item.bg}`}>
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0 ring-2 ring-white/50"
                  style={{ backgroundColor: item.color }}
                />
                <div className="text-xs">
                  <div className="font-medium text-foreground">{item.label}</div>
                  <div className="text-muted-foreground">{item.range}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default MapView;
