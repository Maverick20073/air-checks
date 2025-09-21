import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Search, MapPin, TrendingUp, Clock, Globe, Building } from "lucide-react";
import { searchLocations, LocationData, getLocationById } from "@/data/locations";

interface PopularLocation {
  name: string;
  country: string;
  aqi: number;
  status: string;
}

const LocationSearch = ({ onLocationSelect }: { onLocationSelect?: (locationData: LocationData) => void }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchResults, setSearchResults] = useState<LocationData[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filters = ["All", "Indian Cities", "World Cities"];
  
  const popularLocations: PopularLocation[] = [
    { name: "Mumbai", country: "India", aqi: 120, status: "unhealthy" },
    { name: "Delhi", country: "India", aqi: 180, status: "very-unhealthy" },
    { name: "Bangalore", country: "India", aqi: 90, status: "moderate" },
    { name: "New York", country: "USA", aqi: 45, status: "good" },
    { name: "London", country: "UK", aqi: 55, status: "moderate" },
    { name: "Tokyo", country: "Japan", aqi: 48, status: "good" },
  ];

  const getAQIColorClass = (status: string) => {
    switch (status) {
      case "good": return "aqi-good";
      case "moderate": return "aqi-moderate";
      case "unhealthy": return "aqi-unhealthy";
      case "very-unhealthy": return "aqi-very-unhealthy";
      case "hazardous": return "aqi-hazardous";
      default: return "text-muted-foreground";
    }
  };

  const getAQIBgClass = (status: string) => {
    switch (status) {
      case "good": return "bg-aqi-good";
      case "moderate": return "bg-aqi-moderate";
      case "unhealthy": return "bg-aqi-unhealthy";
      case "very-unhealthy": return "bg-aqi-very-unhealthy";
      case "hazardous": return "bg-aqi-hazardous";
      default: return "bg-muted";
    }
  };

  const getLocationIcon = (type: string) => {
    switch (type) {
      case 'city': return <Building className="w-4 h-4" />;
      case 'state': return <MapPin className="w-4 h-4" />;
      case 'country': return <Globe className="w-4 h-4" />;
      default: return <MapPin className="w-4 h-4" />;
    }
  };

  const getLocationTypeLabel = (type: string) => {
    switch (type) {
      case 'city': return 'City';
      case 'state': return 'State';
      case 'country': return 'Country';
      case 'district': return 'District';
      case 'village': return 'Village';
      default: return 'Location';
    }
  };

  // Handle search input with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.length >= 2) {
        setIsLoading(true);
        const results = searchLocations(searchQuery, 8);
        setSearchResults(results);
        setShowDropdown(results.length > 0);
        setIsLoading(false);
      } else {
        setSearchResults([]);
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Handle clicks outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLocationClick = (location: LocationData) => {
    setSearchQuery(location.name);
    setShowDropdown(false);
    onLocationSelect?.(location);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (value.length === 0) {
      setShowDropdown(false);
      setSearchResults([]);
    }
  };

  const handlePopularLocationClick = (locationName: string) => {
    // Find location in database by name
    const location = searchLocations(locationName, 1)[0];
    if (location) {
      handleLocationClick(location);
    }
  };

  return (
    <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
      <div className="space-y-6">
        {/* Advanced Search Input */}
        <div className="relative" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4 z-10" />
          <Input
            ref={inputRef}
            placeholder="Search cities worldwide..."
            value={searchQuery}
            onChange={handleInputChange}
            onFocus={() => searchQuery.length >= 2 && setShowDropdown(true)}
            className="pl-10 pr-4 bg-input/50 border-border/30 focus:border-primary/50 transition-smooth"
          />
          
          {/* Advanced Search Dropdown */}
          {showDropdown && (
            <>
              {/* Backdrop */}
              <div 
                className="fixed inset-0 bg-black/20 z-40"
                onClick={() => setShowDropdown(false)}
              />
              <div className="absolute top-full left-0 right-0 mt-2 bg-background border border-border/50 rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto backdrop-blur-sm">
              {isLoading ? (
                <div className="p-4 text-center text-muted-foreground">
                  <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
                  <span className="text-sm">Searching locations...</span>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="py-2">
                  <div className="px-3 py-2 text-xs font-medium text-muted-foreground border-b border-border/30">
                    Search Results ({searchResults.length} found)
                  </div>
                  {searchResults.map((location) => (
                    <button
                      key={location.id}
                      onClick={() => handleLocationClick(location)}
                      className="w-full px-3 py-3 text-left hover:bg-accent/50 transition-smooth border-b border-border/20 last:border-b-0"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="text-muted-foreground">
                            {getLocationIcon(location.type)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm text-foreground">
                                {location.name}
                              </span>
                              <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                                {getLocationTypeLabel(location.type)}
                              </Badge>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {location.state && `${location.state}, `}{location.country}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Badge 
                            className={`${getAQIBgClass(location.airQuality.status)} text-background text-xs`}
                          >
                            AQI {location.airQuality.aqi}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            <span>Live</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : searchQuery.length >= 2 ? (
                <div className="p-4 text-center text-muted-foreground">
                  <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No locations found for "{searchQuery}"</p>
                  <p className="text-xs mt-1">Try searching for cities or countries</p>
                </div>
              ) : null}
              </div>
            </>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <Button
              key={filter}
              variant={activeFilter === filter ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveFilter(filter)}
              className="text-xs transition-smooth"
            >
              {filter}
            </Button>
          ))}
        </div>

        {/* Popular Locations */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Popular locations:</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {popularLocations.map((location, index) => (
              <button
                key={index}
                onClick={() => handlePopularLocationClick(location.name)}
                className="group flex items-center justify-between p-3 rounded-lg bg-card/50 border border-border/30 hover:border-primary/30 hover:bg-card/80 transition-smooth text-left"
              >
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">{location.name}</p>
                    <p className="text-xs text-muted-foreground">{location.country}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge 
                    className={`${getAQIBgClass(location.status)} text-background font-medium`}
                  >
                    AQI {location.aqi}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default LocationSearch;