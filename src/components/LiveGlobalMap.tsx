import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { RefreshCw, Globe, TrendingUp, MapPin, Search, Plus, Minus, Upload } from "lucide-react";
import L from 'leaflet';
import { useAQIData } from '@/hooks/useAQIData';

// AQI Color Scale matching the reference
const aqiToColor = (aqi: number) => {
  const x = Math.max(0, Math.min(500, aqi));
  if (x <= 50) return interpolateColor([0,228,0], [255,255,0], x/50);        // green -> yellow
  if (x <= 100) return interpolateColor([255,255,0], [255,126,0], (x-50)/50); // yellow -> orange
  if (x <= 150) return interpolateColor([255,126,0], [255,0,0], (x-100)/50);   // orange -> red
  if (x <= 200) return interpolateColor([255,0,0], [143,63,151], (x-150)/50);  // red -> purple
  if (x <= 300) return interpolateColor([143,63,151], [126,0,35], (x-200)/100); // purple -> maroon
  return 'rgb(126,0,35)';
};

const interpolateColor = (a: number[], b: number[], t: number) => {
  const r = Math.round(a[0] + (b[0]-a[0])*t);
  const g = Math.round(a[1] + (b[1]-a[1])*t);
  const bl = Math.round(a[2] + (b[2]-a[2])*t);
  return `rgb(${r},${g},${bl})`;
};

// Sample data points (US cities)
const samplePoints = [
  {lat: 37.7749, lon: -122.4194, aqi: 42, name: "San Francisco"},
  {lat: 34.0522, lon: -118.2437, aqi: 77, name: "Los Angeles"},
  {lat: 36.1627, lon: -86.7816, aqi: 30, name: "Nashville"},
  {lat: 40.7128, lon: -74.0060, aqi: 88, name: "New York City"},
  {lat: 41.8781, lon: -87.6298, aqi: 60, name: "Chicago"},
  {lat: 29.7604, lon: -95.3698, aqi: 120, name: "Houston"},
  {lat: 39.7392, lon: -104.9903, aqi: 55, name: "Denver"},
  {lat: 47.6062, lon: -122.3321, aqi: 28, name: "Seattle"},
  {lat: 33.4484, lon: -112.0740, aqi: 95, name: "Phoenix"},
  {lat: 25.7617, lon: -80.1918, aqi: 40, name: "Miami"}
];

const LiveGlobalMap = () => {
  const { locations, isLoading, error, refetch } = useAQIData();
  const [liveUpdates, setLiveUpdates] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // IDW Controls
  const [mapMode, setMapMode] = useState<'idw' | 'heat'>('idw');
  const [radius, setRadius] = useState([10]);
  const [gridResolution, setGridResolution] = useState([6]);
  const [layerOpacity, setLayerOpacity] = useState([0.8]);
  const [currentPoints, setCurrentPoints] = useState(samplePoints);
  
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayPaneRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current, {
      preferCanvas: true,
      scrollWheelZoom: false,
      doubleClickZoom: true,
      touchZoom: true,
      boxZoom: true,
      keyboard: true,
      zoomControl: false
    }).setView([39.5, -98.35], 4);
    
    mapRef.current = map;

    // Add base tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Create custom pane for overlay
    const overlayPane = map.createPane('aqiPane') as HTMLDivElement;
    overlayPane.style.zIndex = '450';
    overlayPane.style.pointerEvents = 'none';
    overlayPaneRef.current = overlayPane;

    // Create canvas element
    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.width = map.getSize().x;
    canvas.height = map.getSize().y;
    canvas.style.opacity = layerOpacity[0].toString();
    overlayPane.appendChild(canvas);
    overlayCanvasRef.current = canvas;

    // Initialize marker layer
    const markerLayer = L.layerGroup().addTo(map);
    markerLayerRef.current = markerLayer;

    // Canvas positioning functions
    const syncCanvasPosition = () => {
      if (!canvas || !map) return;
      const topLeft = map.containerPointToLayerPoint([0, 0]);
      canvas.style.transform = `translate(${topLeft.x}px, ${topLeft.y}px)`;
    };

    const resizeCanvas = () => {
      if (!canvas || !map) return;
      canvas.width = map.getSize().x;
      canvas.height = map.getSize().y;
    };

    // Map event handlers
    const debounce = (fn: Function, wait: number = 150) => {
      let timeout: NodeJS.Timeout;
      return (...args: any[]) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => fn.apply(null, args), wait);
      };
    };

    map.on('move', debounce(syncCanvasPosition, 10));
    map.on('zoom', debounce(syncCanvasPosition, 10));
    map.on('moveend', debounce(() => renderOverlay(), 200));
    map.on('zoomend', debounce(() => renderOverlay(), 200));

    syncCanvasPosition();
    
    // Initial render
    setTimeout(() => {
      resizeCanvas();
      renderMarkers(currentPoints);
      renderOverlay();
    }, 100);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Convert lat/lon to canvas coordinates
  const latLonToCanvasPoint = (lat: number, lon: number) => {
    if (!mapRef.current) return { x: 0, y: 0 };
    const point = mapRef.current.latLngToContainerPoint([lat, lon]);
    return { x: Math.round(point.x), y: Math.round(point.y) };
  };

  // Convert km to pixels
  const kmToPx = (km: number, lat: number) => {
    if (!mapRef.current) return 0;
    const z = mapRef.current.getZoom();
    const metersPerPx = 156543.03392 * Math.cos(lat * Math.PI/180) / Math.pow(2, z);
    return (km * 1000) / metersPerPx;
  };

  // IDW Interpolation
  const drawIDW = (points: any[], gridPx: number, radiusKm: number, opacity: number) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas || !mapRef.current || points.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = mapRef.current.getSize().x;
    canvas.height = mapRef.current.getSize().y;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pts = points.map(p => {
      const pt = latLonToCanvasPoint(p.lat, p.lon);
      return { ...p, x: pt.x, y: pt.y };
    });

    const radiusPx = kmToPx(radiusKm, (pts[0] && pts[0].lat) || mapRef.current.getCenter().lat);
    const img = ctx.createImageData(canvas.width, canvas.height);
    const w = canvas.width;
    const h = canvas.height;

    for (let gy = 0; gy < h; gy += gridPx) {
      for (let gx = 0; gx < w; gx += gridPx) {
        let numerator = 0;
        let denom = 0;
        
        for (const p of pts) {
          const dx = p.x - gx;
          const dy = p.y - gy;
          const d = Math.sqrt(dx * dx + dy * dy);
          
          if (d === 0) {
            numerator = p.aqi;
            denom = 1;
            break;
          }
          if (d > radiusPx) continue;
          
          const wgt = 1 / Math.pow(d + 0.0001, 2);
          numerator += p.aqi * wgt;
          denom += wgt;
        }
        
        if (denom === 0) continue;
        
        const aqi = numerator / denom;
        const col = aqiToColor(aqi);
        const rgb = col.match(/\d+/g)?.map(Number) || [0, 0, 0];

        for (let yy = 0; yy < gridPx; yy++) {
          for (let xx = 0; xx < gridPx; xx++) {
            const x = gx + xx;
            const y = gy + yy;
            if (x < 0 || x >= w || y < 0 || y >= h) continue;
            
            const idx = (y * w + x) * 4;
            img.data[idx] = rgb[0];
            img.data[idx + 1] = rgb[1];
            img.data[idx + 2] = rgb[2];
            img.data[idx + 3] = Math.round(255 * opacity);
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);

    // Apply blur for smoothing
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(8px)';
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
  };

  // Heatmap rendering
  const drawHeatmap = (points: any[], gridPx: number, radiusKm: number, opacity: number) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas || !mapRef.current || points.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = mapRef.current.getSize().x;
    canvas.height = mapRef.current.getSize().y;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const radiusPx = kmToPx(radiusKm, (points[0] && points[0].lat) || mapRef.current.getCenter().lat);

    // Create offscreen canvas for intensity
    const off = document.createElement('canvas');
    off.width = canvas.width;
    off.height = canvas.height;
    const oc = off.getContext('2d');
    if (!oc) return;

    // Draw radial gradients
    for (const p of points) {
      const pt = latLonToCanvasPoint(p.lat, p.lon);
      const intensity = Math.max(0.05, Math.min(1, p.aqi / 300));
      const g = oc.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radiusPx);
      g.addColorStop(0, `rgba(0,0,0,${0.35 * intensity})`);
      g.addColorStop(1, `rgba(0,0,0,0)`);
      oc.fillStyle = g;
      oc.fillRect(pt.x - radiusPx, pt.y - radiusPx, radiusPx * 2, radiusPx * 2);
    }

    // Colorize intensity map
    const img = oc.getImageData(0, 0, off.width, off.height);
    const out = ctx.createImageData(off.width, off.height);
    
    for (let i = 0; i < img.data.length; i += 4) {
      const alpha = img.data[i + 3] / 255;
      if (alpha <= 0) continue;
      
      const virtualAQI = alpha * 300;
      const col = aqiToColor(virtualAQI);
      const rgb = col.match(/\d+/g)?.map(Number) || [0, 0, 0];
      
      out.data[i] = rgb[0];
      out.data[i + 1] = rgb[1];
      out.data[i + 2] = rgb[2];
      out.data[i + 3] = Math.round(255 * opacity * alpha);
    }

    ctx.putImageData(out, 0, 0);
  };

  // Render overlay based on current mode
  const renderOverlay = () => {
    if (!overlayCanvasRef.current || !mapRef.current) return;

    const canvas = overlayCanvasRef.current;
    canvas.width = mapRef.current.getSize().x;
    canvas.height = mapRef.current.getSize().y;
    canvas.style.opacity = layerOpacity[0].toString();

    if (mapMode === 'idw') {
      drawIDW(currentPoints, gridResolution[0], radius[0], layerOpacity[0]);
    } else {
      drawHeatmap(currentPoints, gridResolution[0], radius[0], layerOpacity[0]);
    }
  };

  // Render markers
  const renderMarkers = (points: any[]) => {
    if (!markerLayerRef.current) return;

    markerLayerRef.current.clearLayers();
    
    for (const p of points) {
      const circle = L.circleMarker([p.lat, p.lon], {
        radius: 7,
        weight: 1,
        color: '#222',
        fillColor: aqiToColor(p.aqi),
        fillOpacity: 1
      }).addTo(markerLayerRef.current);
      
      circle.bindPopup(`<strong>AQI:</strong> ${p.aqi}<br><strong>${p.name || 'Location'}</strong><br><small>${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}</small>`);
    }
  };

  // Load data points
  const loadPoints = (points: any[]) => {
    const formattedPoints = points.map(p => ({
      lat: +p.lat,
      lon: +p.lon,
      aqi: +p.aqi,
      name: p.name || `Location (${(+p.lat).toFixed(2)}, ${(+p.lon).toFixed(2)})`
    }));
    setCurrentPoints(formattedPoints);
    renderMarkers(formattedPoints);
    renderOverlay();
    
    // Fit bounds
    if (mapRef.current && formattedPoints.length > 0) {
      const bounds = formattedPoints.map(p => [p.lat, p.lon] as [number, number]);
      mapRef.current.fitBounds(bounds);
    }
  };

  // File upload handler
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      
      try {
        // Try JSON first
        const obj = JSON.parse(text);
        if (Array.isArray(obj)) {
          loadPoints(obj.map(x => ({
            lat: parseFloat(x.lat),
            lon: parseFloat(x.lon),
            aqi: parseFloat(x.aqi),
            name: x.name
          })));
          return;
        }
      } catch (err) {
        // Try CSV parsing
        const rows = text.trim().split(/\r?\n/).map(r => r.trim()).filter(Boolean);
        const parsed = [];
        
        for (const r of rows) {
          const parts = r.split(',');
          if (parts.length < 3) continue;
          
          const lat = parseFloat(parts[0]);
          const lon = parseFloat(parts[1]);
          const aqi = parseFloat(parts[2]);
          const name = parts[3] || '';
          
          if (isFinite(lat) && isFinite(lon) && isFinite(aqi)) {
            parsed.push({ lat, lon, aqi, name });
          }
        }
        
        if (parsed.length > 0) {
          loadPoints(parsed);
        } else {
          alert('Could not parse file. Expected JSON array or CSV with lat,lon,aqi per line.');
        }
      }
    };
    
    reader.readAsText(file);
  };

  // Effect to re-render when controls change
  useEffect(() => {
    renderOverlay();
  }, [mapMode, radius, gridResolution, layerOpacity]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      setLiveUpdates(prev => prev + 1);
    } finally {
      setIsRefreshing(false);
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

  return (
    <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">2D AQI Map — IDW + Heatmap</h3>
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

        {/* Controls Panel */}
        <Card className="p-4 bg-card/30 border-border/30">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Mode Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Mode</label>
              <div className="flex gap-2">
                <Button
                  variant={mapMode === 'idw' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMapMode('idw')}
                >
                  IDW (interpolated)
                </Button>
                <Button
                  variant={mapMode === 'heat' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMapMode('heat')}
                >
                  Heatmap
                </Button>
              </div>
            </div>

            {/* Radius Control */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Radius (km): {radius[0]}</label>
              <Slider
                value={radius}
                onValueChange={setRadius}
                min={1}
                max={100}
                step={1}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">Affects both IDW kernel & heat blur</p>
            </div>

            {/* Grid Resolution */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Grid resolution (px): {gridResolution[0]}</label>
              <Slider
                value={gridResolution}
                onValueChange={setGridResolution}
                min={2}
                max={20}
                step={1}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">Lower = faster, coarser</p>
            </div>

            {/* Opacity Control */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Layer opacity: {layerOpacity[0]}</label>
              <Slider
                value={layerOpacity}
                onValueChange={setLayerOpacity}
                min={0}
                max={1}
                step={0.05}
                className="w-full"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 mt-4">
            <Button onClick={renderOverlay} variant="outline" size="sm">
              Recompute Overlay
            </Button>
            <Button 
              onClick={() => loadPoints(samplePoints)} 
              variant="outline" 
              size="sm"
            >
              Use Sample Data
            </Button>
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              size="sm"
            >
              <Upload className="w-4 h-4 mr-2" />
              Load Data File
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
          </div>
        </Card>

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

          {/* Legend */}
          <div className="absolute bottom-4 left-4 bg-card/95 backdrop-blur-sm p-4 rounded-lg border border-border/50">
            <div className="font-semibold text-sm mb-3">AQI Scale</div>
            <div className="h-3 w-56 rounded overflow-hidden mb-2" style={{
              background: 'linear-gradient(to right, #00e400, #ffff00, #ff7e00, #ff0000, #8f3f97, #7e0023)'
            }}></div>
            <div className="flex justify-between text-xs">
              <span>0</span><span>50</span><span>100</span><span>150</span><span>200</span><span>300+</span>
            </div>
          </div>

          {/* Instructions */}
          <Card className="absolute bottom-4 right-4 p-3 bg-background/95 backdrop-blur-sm border-border/50 max-w-xs">
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>Tip:</strong> Click markers to see AQI values</p>
              <p>• Drag map to change interpolation region</p>
              <p>• Upload CSV (lat,lon,aqi) or JSON data</p>
              <p>• Switch between IDW and Heatmap modes</p>
            </div>
          </Card>
        </div>
      </div>
    </Card>
  );
};

export default LiveGlobalMap;