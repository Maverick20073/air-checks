import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Search, X, Loader2, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { LocationData } from '@/hooks/useLocationComparison';
import { cn } from '@/lib/utils';

interface LocationSelectorProps {
  label: string;
  selectedLocation: LocationData | null;
  onSelect: (location: LocationData) => void;
  onSearch: (query: string, callback: (results: LocationData[]) => void) => void;
  colorClass?: string;
}

// Format location for display: City, State (if available), Country Code
const formatLocationOption = (loc: LocationData): string => {
  const parts = [loc.name];
  if (loc.state) parts.push(loc.state);
  parts.push(loc.country_code || loc.country);
  return parts.join(', ');
};

// Format with coordinates for tooltip/disambiguation
const formatLocationFull = (loc: LocationData): string => {
  const displayName = formatLocationOption(loc);
  return `${displayName} (${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)})`;
};

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  label,
  selectedLocation,
  onSelect,
  onSearch,
  colorClass = 'border-primary',
}) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<LocationData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [searchError, setSearchError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setFocusedIndex(-1);
    setSearchError(null);

    if (value.length >= 2) {
      setIsLoading(true);
      setShowDropdown(true);
      onSearch(value, (results) => {
        setSuggestions(results);
        setIsLoading(false);
        if (results.length === 0 && value.length >= 2) {
          setSearchError('Location not found. Please refine your search.');
        }
      });
    } else {
      setSuggestions([]);
      setShowDropdown(false);
    }
  };

  const handleSelect = (location: LocationData) => {
    // Validate that location has required coordinates
    if (typeof location.lat !== 'number' || typeof location.lon !== 'number') {
      setSearchError('Invalid location data. Please select a different location.');
      return;
    }

    // Store the canonical location object
    onSelect({
      name: location.name,
      country: location.country,
      country_code: location.country_code || location.country,
      state: location.state,
      lat: location.lat,
      lon: location.lon,
    });
    
    setQuery('');
    setSuggestions([]);
    setShowDropdown(false);
    setFocusedIndex(-1);
    setSearchError(null);
  };

  const handleClear = () => {
    onSelect(null as any);
    setQuery('');
    setSuggestions([]);
    setSearchError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < suggestions.length) {
          handleSelect(suggestions[focusedIndex]);
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        setFocusedIndex(-1);
        break;
    }
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <label className={cn("text-sm font-medium mb-2 block", colorClass.replace('border-', 'text-'))}>
        {label}
      </label>
      
      {selectedLocation ? (
        <div className={cn(
          "flex items-center justify-between p-3 rounded-lg border-2 bg-card",
          colorClass
        )}>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <div className="min-w-0">
              <span className="font-medium block truncate">
                {formatLocationOption(selectedLocation)}
              </span>
              <span className="text-xs text-muted-foreground">
                {selectedLocation.lat.toFixed(4)}, {selectedLocation.lon.toFixed(4)}
              </span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 flex-shrink-0"
            onClick={handleClear}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
            placeholder="Search city, state, or country..."
            className={cn("pl-10 pr-10", colorClass)}
          />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>
      )}

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-lg shadow-lg max-h-72 overflow-auto">
          <div className="p-2 border-b border-border bg-muted/50">
            <p className="text-xs text-muted-foreground">
              Select a location to confirm
            </p>
          </div>
          {suggestions.map((location, index) => (
            <button
              key={`${location.lat.toFixed(4)}-${location.lon.toFixed(4)}`}
              className={cn(
                "w-full px-4 py-3 text-left hover:bg-accent transition-colors flex items-start gap-3 border-b border-border last:border-b-0",
                focusedIndex === index && "bg-accent"
              )}
              onClick={() => handleSelect(location)}
              title={formatLocationFull(location)}
            >
              <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{location.name}</div>
                <div className="text-sm text-muted-foreground truncate">
                  {location.state && `${location.state}, `}
                  {location.country_code || location.country}
                </div>
                <div className="text-xs text-muted-foreground/70 mt-0.5">
                  {location.lat.toFixed(4)}°, {location.lon.toFixed(4)}°
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {showDropdown && !isLoading && query.length >= 2 && suggestions.length === 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-lg shadow-lg p-4">
          <div className="flex items-center gap-2 text-amber-500">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <p className="text-sm">{searchError || 'Location not found. Please refine your search.'}</p>
          </div>
        </div>
      )}
    </div>
  );
};
