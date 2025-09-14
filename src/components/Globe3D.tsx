import React, { useRef, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree, useLoader } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TooltipProvider } from '@/components/ui/tooltip';
import { RotateCcw, Search, Eye, EyeOff, Plus, Minus } from 'lucide-react';
import { useAQIData } from '@/hooks/useAQIData';

// Minimal location type used locally for better DX
interface LocationItem {
  id: string | number;
  name: string;
  lat: number;
  lng: number;
  aqi: number;
  status?: string;
  mainPollutant?: string;
  healthAdvice?: string;
  lastUpdated?: string;
}

interface GlobeProps {
  autoRotate: boolean;
  selectedLocation: string | null;
  onLocationHover: (location: LocationItem | null) => void;
  hoveredLocation: LocationItem | null;
}

// Helper for AQI colors (keeps logic in one place)
const getAQIColorHex = (aqi: number) => {
  if (aqi <= 50) return '#10B981';
  if (aqi <= 100) return '#F59E0B';
  if (aqi <= 150) return '#F97316';
  if (aqi <= 200) return '#EF4444';
  if (aqi <= 300) return '#8B5CF6';
  return '#7F1D1D';
};

const Globe: React.FC<GlobeProps> = ({ autoRotate, selectedLocation, onLocationHover, hoveredLocation }) => {
  const meshRef = useRef<THREE.Mesh | null>(null);
  // useAQIData is used here as well (original pattern) — it should return { locations, getAQIColor, isLoading }
  // we defensively type as any to avoid TypeScript errors if your real hook returns slightly different shapes
  const { locations = [], getAQIColor } = (useAQIData() as any) || {};

  // load texture safely
  const earthTexture = useLoader(THREE.TextureLoader, '/earth.jpg');
  useEffect(() => {
    if (earthTexture) {
      earthTexture.wrapS = earthTexture.wrapT = THREE.RepeatWrapping;
      earthTexture.needsUpdate = true;
    }
  }, [earthTexture]);

  // Auto rotate the globe mesh
  useFrame((_, delta) => {
    if (meshRef.current && autoRotate) {
      meshRef.current.rotation.y += delta * 0.05;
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

  // smooth camera animation to a target position whenever selectedLocation changes
  const { camera } = useThree();
  const [cameraTarget, setCameraTarget] = useState<THREE.Vector3 | null>(null);
  const [isCameraMoving, setIsCameraMoving] = useState(false);

  useEffect(() => {
    if (!selectedLocation) {
      // if cleared, reset to default view
      setCameraTarget(new THREE.Vector3(0, 0, 15));
      setIsCameraMoving(true);
      return;
    }

    const found = (locations as LocationItem[]).find((loc) =>
      loc.name.toLowerCase().includes(selectedLocation.toLowerCase())
    );

    if (found) {
      const pos = latLngToVector3(found.lat, found.lng, 15);
      setCameraTarget(pos);
      setIsCameraMoving(true);
    }
  }, [selectedLocation, locations]);

  // animate camera position using useFrame (lerp)
  useFrame(() => {
    if (isCameraMoving && cameraTarget) {
      camera.position.lerp(cameraTarget, 0.08);
      camera.lookAt(0, 0, 0);
      if (camera.position.distanceTo(cameraTarget) < 0.05) {
        setIsCameraMoving(false);
      }
    }
  });

  const createRegionSphere = (center: [number, number], radius: number, color: string, opacity: number) => {
    const position = latLngToVector3(center[0], center[1], 5.02);
    return (
      <mesh key={`reg-${center[0]}-${center[1]}`} position={position}>
        <sphereGeometry args={[radius, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    );
  };

  return (
    <group>
      {/* Base Earth Globe (a mesh with geometry + material instead of Drei's Sphere to avoid ref forwarding issues) */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[5, 64, 64]} />
        <meshPhongMaterial
          map={earthTexture}
          shininess={30}
          specular={new THREE.Color(0x111111)}
        />
      </mesh>

      {/* Regional AQI Overlays (kept static as in your original code) */}
      {createRegionSphere([40, -100], 0.8, '#F59E0B', 0.3)}
      {createRegionSphere([45, -75], 0.6, '#F59E0B', 0.25)}
      {createRegionSphere([35, -118], 0.5, '#F97316', 0.35)}

      {createRegionSphere([50, 10], 0.7, '#F59E0B', 0.3)}
      {createRegionSphere([52, 0], 0.4, '#10B981', 0.25)}
      {createRegionSphere([48, 2], 0.3, '#F59E0B', 0.3)}

      {createRegionSphere([35, 105], 1.2, '#EF4444', 0.4)}
      {createRegionSphere([28, 77], 0.8, '#8B5CF6', 0.45)}
      {createRegionSphere([39, 116], 0.6, '#EF4444', 0.5)}
      {createRegionSphere([35, 139], 0.5, '#F97316', 0.35)}

      {createRegionSphere([0, 20], 0.9, '#F97316', 0.35)}
      {createRegionSphere([6, 3], 0.4, '#7F1D1D', 0.5)}
      {createRegionSphere([-25, 28], 0.5, '#F59E0B', 0.3)}

      {createRegionSphere([-15, -60], 0.8, '#F59E0B', 0.3)}
      {createRegionSphere([-23, -46], 0.5, '#F97316', 0.35)}

      {createRegionSphere([-25, 135], 0.6, '#10B981', 0.25)}
      {createRegionSphere([-33, 151], 0.3, '#10B981', 0.3)}

      {/* Interactive City Points */}
      {(locations as LocationItem[]).map((location) => {
        const position = latLngToVector3(location.lat, location.lng, 5.05);
        const isHovered = hoveredLocation?.id === location.id;

        return (
          <group key={`loc-${location.id}`} position={position}>
            <mesh
              onPointerEnter={(e) => {
                e.stopPropagation();
                onLocationHover(location);
              }}
              onPointerLeave={(e) => {
                e.stopPropagation();
                onLocationHover(null);
              }}
            >
              <sphereGeometry args={[0.04, 12, 12]} />
              <meshBasicMaterial
                color={typeof getAQIColor === 'function' ? getAQIColor(location.aqi) : getAQIColorHex(location.aqi)}
                transparent
                opacity={isHovered ? 1 : 0.8}
              />
            </mesh>

            {/* Simple pulse (static translucent sphere) when hovered */}
            {isHovered && (
              <mesh>
                <sphereGeometry args={[0.08, 12, 12]} />
                <meshBasicMaterial
                  color={typeof getAQIColor === 'function' ? getAQIColor(location.aqi) : getAQIColorHex(location.aqi)}
                  transparent
                  opacity={0.3}
                />
              </mesh>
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
  const [hoveredLocation, setHoveredLocation] = useState<LocationItem | null>(null);
  const controlsRef = useRef<any>(null);

  const { locations = [], isLoading } = (useAQIData() as any) || {};

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setSelectedLocation(searchQuery.trim());
    }
  };

  const filteredLocations = (locations || []).filter((location: LocationItem) =>
    location.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleZoomIn = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object as THREE.Camera;
    const distance = camera.position.distanceTo(controls.target);
    const newDistance = Math.max(distance * 0.8, 8);
    camera.position.setLength(newDistance);
  };

  const handleZoomOut = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    const camera = controls.object as THREE.Camera;
    const distance = camera.position.distanceTo(controls.target);
    const newDistance = Math.min(distance * 1.2, 50);
    camera.position.setLength(newDistance);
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
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && handleSearch()}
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
              {filteredLocations.map((location: LocationItem) => (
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
                      style={{ backgroundColor: getAQIColorHex(location.aqi), color: 'white' }}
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
          {autoRotate ? <><EyeOff className="h-4 w-4" /> Stop Rotation</> : <><Eye className="h-4 w-4" /> Auto Rotate</>}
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
          <RotateCcw className="h-4 w-4" /> Reset View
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
            enableZoom={false} // mouse wheel zoom disabled; manual zoom buttons still work
            enablePan={true}
            enableRotate={true}
            zoomSpeed={0}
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
                style={{ backgroundColor: getAQIColorHex(hoveredLocation.aqi), color: 'white' }}
              >
                {hoveredLocation.aqi}
              </Badge>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <div>Status: <span className="capitalize">{hoveredLocation.status || '—'}</span></div>
              <div>Main Pollutant: {hoveredLocation.mainPollutant || '—'}</div>
              <div className="text-xs">
                <strong>Health Advice:</strong><br />
                {hoveredLocation.healthAdvice || '—'}
              </div>
              <div>Updated: {hoveredLocation.lastUpdated || '—'}</div>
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