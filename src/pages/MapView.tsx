import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, Wind } from "lucide-react";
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
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [loading, setLoading] = useState(true);
  const [citiesData, setCitiesData] = useState<CityData[]>([]);
  const { toast } = useToast();

  const getAQIColor = (aqi: number) => {
    if (aqi <= 50) return "#4ade80"; // Good - green
    if (aqi <= 100) return "#fbbf24"; // Moderate - yellow
    if (aqi <= 150) return "#fb923c"; // Unhealthy for sensitive - orange
    if (aqi <= 200) return "#ef4444"; // Unhealthy - red
    if (aqi <= 300) return "#9333ea"; // Very unhealthy - purple
    return "#7f1d1d"; // Hazardous - maroon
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

  useEffect(() => {
    const initMap = async () => {
      if (!mapContainer.current) return;

      const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
      if (!mapboxToken) {
        toast({
          title: "Error",
          description: "Mapbox token not configured",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      mapboxgl.accessToken = mapboxToken;

      // Initialize map
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: "mapbox://styles/mapbox/dark-v11",
        center: [0, 20],
        zoom: 2,
        projection: "globe" as any,
      });

      // Add navigation controls
      map.current.addControl(
        new mapboxgl.NavigationControl({
          visualizePitch: true,
        }),
        "top-right"
      );

      // Add atmosphere
      map.current.on("style.load", () => {
        map.current?.setFog({
          color: "rgb(25, 25, 35)",
          "high-color": "rgb(15, 15, 25)",
          "horizon-blend": 0.1,
        });
      });

      // Fetch data for all cities
      setLoading(true);
      const majorCities = worldCities.slice(0, 50).map(c => ({ name: c.city, lat: c.lat, lon: c.lon })); // Get top 50 cities
      const citiesWithData = await Promise.all(
        majorCities.map((city) => fetchCityData(city))
      );

      setCitiesData(citiesWithData);

      // Add markers
      citiesWithData.forEach((city) => {
        if (!map.current || !city.aqi) return;

        const el = document.createElement("div");
        el.className = "marker";
        el.style.width = "30px";
        el.style.height = "30px";
        el.style.borderRadius = "50%";
        el.style.backgroundColor = getAQIColor(city.aqi);
        el.style.border = "3px solid white";
        el.style.cursor = "pointer";
        el.style.boxShadow = `0 0 10px ${getAQIColor(city.aqi)}`;
        el.style.transition = "transform 0.2s";

        el.addEventListener("mouseenter", () => {
          el.style.transform = "scale(1.2)";
        });

        el.addEventListener("mouseleave", () => {
          el.style.transform = "scale(1)";
        });

        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div style="padding: 8px; min-width: 200px;">
            <h3 style="font-weight: bold; font-size: 16px; margin-bottom: 8px; color: #fff;">${city.name}</h3>
            <div style="font-size: 14px; line-height: 1.6; color: #e5e7eb;">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                <span style="font-weight: 600;">AQI:</span>
                <span style="color: ${getAQIColor(city.aqi)}; font-weight: bold;">${city.aqi} - ${getAQILabel(city.aqi)}</span>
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

        const marker = new mapboxgl.Marker(el)
          .setLngLat([city.lon, city.lat])
          .setPopup(popup)
          .addTo(map.current);

        markersRef.current.push(marker);
      });

      setLoading(false);
    };

    initMap();

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.current?.remove();
    };
  }, [toast]);

  const flyToCity = (city: CityData) => {
    if (!map.current) return;
    map.current.flyTo({
      center: [city.lon, city.lat],
      zoom: 10,
      duration: 2000,
    });
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="container mx-auto max-w-7xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-2">
            <MapPin className="h-8 w-8 text-primary" />
            Global Weather & AQI Map
          </h1>
          <p className="text-muted-foreground">
            Explore real-time air quality and weather conditions worldwide
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Sidebar with city list */}
          <div className="lg:col-span-1">
            <Card className="p-4 h-[calc(100vh-200px)] overflow-y-auto">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Wind className="h-5 w-5 text-primary" />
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
            <Card className="p-0 overflow-hidden h-[calc(100vh-200px)] relative">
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
        <Card className="mt-4 p-4">
          <h3 className="font-semibold mb-3">Air Quality Index (AQI) Legend</h3>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
            {[
              { label: "Good", range: "0-50", color: "#4ade80" },
              { label: "Moderate", range: "51-100", color: "#fbbf24" },
              { label: "Unhealthy for Sensitive", range: "101-150", color: "#fb923c" },
              { label: "Unhealthy", range: "151-200", color: "#ef4444" },
              { label: "Very Unhealthy", range: "201-300", color: "#9333ea" },
              { label: "Hazardous", range: "300+", color: "#7f1d1d" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <div className="text-xs">
                  <div className="font-medium">{item.label}</div>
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
