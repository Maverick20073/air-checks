import React, { useRef, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sphere, useTexture } from '@react-three/drei';
import { useAQIData } from '@/hooks/useAQIData';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { RotateCcw, Search, Eye, EyeOff, Plus, Minus } from 'lucide-react';
import * as THREE from 'three';

interface GlobeProps {
  autoRotate: boolean;
  selectedLocation: string | null;
  onLocationHover: (location: any) => void;
  hoveredLocation: any;
}

const Globe: React.FC<GlobeProps> = ({ autoRotate, selectedLocation, onLocationHover, hoveredLocation }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const overlayRef = useRef<THREE.Mesh>(null);
  const { locations, getAQIColor } = useAQIData();
  const { camera } = useThree();
  
  // Load Earth texture
  const earthTexture = useTexture('/earth.jpg', (texture) => {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  });

  useFrame((state, delta) => {
    if (meshRef.current && autoRotate) {
      meshRef.current.rotation.y += delta * 0.05;
    }
    if (overlayRef.current && autoRotate) {
      overlayRef.current.rotation.y += delta * 0.05;
    }
  });

  // Convert lat/lng to 3D coordinates on sphere
  const latLngToVector3 = (lat: number, lng: number, radius: number = 5.1) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);
    
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  };

  // Create AQI overlay texture
  useEffect(() => {
    if (!overlayRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;

    // Clear canvas with transparent background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Create gradient overlays for regions based on AQI data
    locations.forEach((location) => {
      const x = ((location.lng + 180) / 360) * canvas.width;
      const y = ((90 - location.lat) / 180) * canvas.height;
      
      // Create radial gradient for each location
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, 80);
      const color = getAQIColor(location.aqi);
      
      // Convert hex to rgba
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.8)`);
      gradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.4)`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      
      ctx.fillStyle = gradient;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillRect(x - 80, y - 80, 160, 160);
    });

    // Apply additional regional color zones
    const regions = [
      // North America
      { center: [40, -100], size: 200, color: getAQIColor(85) },
      // Europe
      { center: [50, 10], size: 150, color: getAQIColor(65) },
      // Asia
      { center: [35, 105], size: 250, color: getAQIColor(180) },
      // Africa
      { center: [0, 20], size: 200, color: getAQIColor(120) },
      // South America
      { center: [-15, -60], size: 180, color: getAQIColor(75) },
      // Australia
      { center: [-25, 135], size: 120, color: getAQIColor(45) },
    ];

    regions.forEach((region) => {
      const x = ((region.center[1] + 180) / 360) * canvas.width;
      const y = ((90 - region.center[0]) / 180) * canvas.height;
      
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, region.size);
      const color = region.color;
      
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      
      gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.3)`);
      gradient.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.15)`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      
      ctx.fillStyle = gradient;
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(x - region.size, y - region.size, region.size * 2, region.size * 2);
    });

    // Create texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    
    if (overlayRef.current.material instanceof THREE.Material) {
      (overlayRef.current.material as any).map = texture;
      (overlayRef.current.material as any).needsUpdate = true;
    }
  }, [locations, getAQIColor]);

  // Focus camera on selected location
  useEffect(() => {
    if (selectedLocation && camera) {
      const location = locations.find(loc => 
        loc.name.toLowerCase().includes(selectedLocation.toLowerCase())
      );
      if (location) {
        const position = latLngToVector3(location.lat, location.lng, 15);
        camera.position.copy(position);
        camera.lookAt(0, 0, 0);
      }
    }
  }, [selectedLocation, locations, camera]);

  return (
    <group>
      {/* Base Earth Globe */}
      <Sphere ref={meshRef} args={[5, 64, 64]}>
        <meshPhongMaterial 
          map={earthTexture} 
          shininess={30}
          specular={new THREE.Color(0x111111)}
        />
      </Sphere>

      {/* AQI Color Overlay */}
      <Sphere ref={overlayRef} args={[5.01, 64, 64]}>
        <meshBasicMaterial 
          transparent
          opacity={0.7}
          blending={THREE.MultiplyBlending}
        />
      </Sphere>

      {/* Interactive AQI Points for hover */}
      {locations.map((location) => {
        const position = latLngToVector3(location.lat, location.lng, 5.05);
        
        return (
          <group key={location.id} position={position}>
            <Sphere 
              args={[0.05, 16, 16]}
              onPointerEnter={() => onLocationHover(location)}
              onPointerLeave={() => onLocationHover(null)}
            >
              <meshBasicMaterial 
                color={getAQIColor(location.aqi)} 
                transparent 
                opacity={hoveredLocation?.id === location.id ? 1 : 0.8}
              />
            </Sphere>
            
            {/* Pulse effect on hover */}
            {hoveredLocation?.id === location.id && (
              <Sphere args={[0.1, 16, 16]}>
                <meshBasicMaterial 
                  color={getAQIColor(location.aqi)} 
                  transparent 
                  opacity={0.3}
                />
              </Sphere>
            )}
          </group>
        );
      })}
    </group>
  );
};

const AQILegend: React.FC = () => {
  const aqiLevels = [
    { range: '0-50', label: 'Good', color: '#10B981' },
    { range: '51-100', label: 'Moderate', color: '#F59E0B' },
    { range: '101-150', label: 'Unhealthy for Sensitive', color: '#F97316' },
    { range: '151-200', label: 'Unhealthy', color: '#EF4444' },
    { range: '201-300', label: 'Very Unhealthy', color: '#8B5CF6' },
    { range: '301+', label: 'Hazardous', color: '#7F1D1D' },
  ];

  return (
    <Card className="absolute bottom-4 left-4 p-4 bg-background/95 backdrop-blur-sm border-border/50">
      <h3 className="font-semibold text-sm mb-3">AQI Legend</h3>
      <div className="space-y-2">
        {aqiLevels.map((level, index) => (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div 
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: level.color }}
            />
            <span className="font-medium">{level.range}</span>
            <span className="text-muted-foreground">{level.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
};

const Globe3D: React.FC = () => {
  const [autoRotate, setAutoRotate] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [hoveredLocation, setHoveredLocation] = useState<any>(null);
  const controlsRef = useRef<any>(null);
  const { locations, isLoading } = useAQIData();

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setSelectedLocation(searchQuery.trim());
    }
  };

  const filteredLocations = locations.filter(location =>
    location.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleZoomIn = () => {
    if (controlsRef.current) {
      const camera = controlsRef.current.object;
      const distance = camera.position.distanceTo(controlsRef.current.target);
      const newDistance = Math.max(distance * 0.8, 8);
      camera.position.setLength(newDistance);
    }
  };

  const handleZoomOut = () => {
    if (controlsRef.current) {
      const camera = controlsRef.current.object;
      const distance = camera.position.distanceTo(controlsRef.current.target);
      const newDistance = Math.min(distance * 1.2, 50);
      camera.position.setLength(newDistance);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading AQI data...</p>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="relative w-full h-screen bg-gradient-to-b from-blue-900/20 to-blue-950/40">
      {/* Search Controls */}
      <div className="absolute top-4 left-4 z-10 flex gap-2">
        <div className="flex items-center gap-2">
          <Input
            type="text"
            placeholder="Search city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            className="w-48 bg-background/95 backdrop-blur-sm border-border/50"
          />
          <Button 
            onClick={handleSearch}
            size="sm"
            className="bg-primary/90 hover:bg-primary"
          >
            <Search className="h-4 w-4" />
          </Button>
        </div>
        
        {/* Search Results Dropdown */}
        {searchQuery && filteredLocations.length > 0 && (
          <Card className="absolute top-12 left-0 w-48 max-h-48 overflow-y-auto bg-background/95 backdrop-blur-sm border-border/50">
            {filteredLocations.map((location) => (
              <button
                key={location.id}
                onClick={() => {
                  setSelectedLocation(location.name);
                  setSearchQuery(location.name);
                }}
                className="w-full text-left p-2 hover:bg-muted/50 text-sm border-b border-border/20 last:border-b-0"
              >
                <div className="flex items-center justify-between">
                  <span>{location.name}</span>
                  <Badge 
                    variant="secondary"
                    style={{ backgroundColor: location.aqi <= 50 ? '#10B981' : location.aqi <= 100 ? '#F59E0B' : location.aqi <= 150 ? '#F97316' : location.aqi <= 200 ? '#EF4444' : location.aqi <= 300 ? '#8B5CF6' : '#7F1D1D', color: 'white' }}
                  >
                    {location.aqi}
                  </Badge>
                </div>
              </button>
            ))}
          </Card>
        )}
      </div>

      {/* Globe Controls */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <Button
          onClick={() => setAutoRotate(!autoRotate)}
          size="sm"
          variant={autoRotate ? "default" : "outline"}
          className="bg-background/95 backdrop-blur-sm border-border/50"
        >
          {autoRotate ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {autoRotate ? 'Stop Rotation' : 'Auto Rotate'}
        </Button>
        
        <Button
          onClick={() => {
            setSelectedLocation(null);
            setSearchQuery('');
          }}
          size="sm"
          variant="outline"
          className="bg-background/95 backdrop-blur-sm border-border/50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset View
        </Button>
      </div>

      {/* Manual Zoom Controls */}
      <div className="absolute bottom-20 right-4 z-10 flex flex-col gap-1">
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

      {/* 3D Canvas */}
      <Canvas
        camera={{ position: [0, 0, 15], fov: 45 }}
        style={{ background: 'transparent' }}
      >
        <Suspense fallback={null}>
          {/* Lighting */}
          <ambientLight intensity={0.4} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <pointLight position={[-10, -10, -5]} intensity={0.5} />
          
          {/* Globe */}
          <Globe 
            autoRotate={autoRotate} 
            selectedLocation={selectedLocation}
            onLocationHover={setHoveredLocation}
            hoveredLocation={hoveredLocation}
          />
          
          {/* Controls */}
          <OrbitControls
            ref={controlsRef}
            enableZoom={false}      // Disable scroll wheel zoom
            enablePan={true}
            enableRotate={true}
            zoomSpeed={0}           // Disable zoom speed
            panSpeed={0.5}
            rotateSpeed={0.4}
            minDistance={8}
            maxDistance={50}
            autoRotate={false}
          />
        </Suspense>
      </Canvas>

      {/* Legend */}
      <AQILegend />

      {/* Hover Tooltip */}
      {hoveredLocation && (
        <Card className="absolute top-20 left-4 p-3 bg-background/95 backdrop-blur-sm border-border/50 max-w-xs">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">{hoveredLocation.name}</h3>
              <Badge 
                variant="secondary"
                style={{ backgroundColor: hoveredLocation.aqi <= 50 ? '#10B981' : hoveredLocation.aqi <= 100 ? '#F59E0B' : hoveredLocation.aqi <= 150 ? '#F97316' : hoveredLocation.aqi <= 200 ? '#EF4444' : hoveredLocation.aqi <= 300 ? '#8B5CF6' : '#7F1D1D', color: 'white' }}
              >
                {hoveredLocation.aqi}
              </Badge>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <div>Status: <span className="capitalize">{hoveredLocation.status}</span></div>
              <div>Main Pollutant: {hoveredLocation.mainPollutant}</div>
              <div className="text-xs">
                <strong>Health Advice:</strong><br />
                {hoveredLocation.healthAdvice}
              </div>
              <div>Updated: {hoveredLocation.lastUpdated}</div>
            </div>
          </div>
        </Card>
      )}

      {/* Info Panel */}
      <Card className="absolute bottom-4 right-4 p-4 bg-background/95 backdrop-blur-sm border-border/50 max-w-sm">
        <h3 className="font-semibold text-sm mb-2">Interactive 3D Globe</h3>
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• Click and drag to rotate the globe</p>
          <p>• Use +/- buttons to zoom in/out</p>
          <p>• Search for cities to focus view</p>
          <p>• Toggle auto-rotation on/off</p>
          <p>• Hover over markers for AQI details</p>
        </div>
      </Card>
      </div>
    </TooltipProvider>
  );
};

export default Globe3D;