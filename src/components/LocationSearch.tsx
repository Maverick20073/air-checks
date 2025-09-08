import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Search, MapPin, TrendingUp } from "lucide-react";

interface PopularLocation {
  name: string;
  country: string;
  aqi: number;
  status: string;
}

const LocationSearch = ({ onLocationSelect }: { onLocationSelect?: (location: string) => void }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const filters = ["All", "Indian Cities", "States", "Districts", "Villages", "World Cities"];
  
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

  return (
    <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
      <div className="space-y-6">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search cities, states, districts, villages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-input/50 border-border/30 focus:border-primary/50 transition-smooth"
          />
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
                onClick={() => onLocationSelect?.(location.name)}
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