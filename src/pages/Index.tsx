import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftRight, MessageSquare } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import LocationSearch from "@/components/LocationSearch";
import AirQualityMetrics from "@/components/AirQualityMetrics";
import HistoricalChart from "@/components/HistoricalChart";
import AdvancedAlerts from "@/components/AdvancedAlerts";
import HealthRecommendations from "@/components/HealthRecommendations";
import { SmartEnvironmentAssistant } from "@/components/SmartEnvironmentAssistant";
import { WeatherAIAssistant } from "@/components/WeatherAIAssistant";
import { CityAQISelector } from "@/components/CityAQISelector";
import { CurrentLocationAQI } from "@/components/CurrentLocationAQI";
import { SmartWeatherWidget } from "@/components/SmartWeatherWidget";
import { SafetyScoreCard } from "@/components/SafetyScoreCard";
import { LocationData, getLocationById } from "@/data/locations";
import { useEnvironmentalData } from "@/hooks/useEnvironmentalData";

const Index = () => {
  const [selectedLocationData, setSelectedLocationData] = useState<LocationData | null>(
    getLocationById('mumbai') // Default to Mumbai
  );
  const [activeTab, setActiveTab] = useState("overview");
  
  // Fetch environmental data for the selected location
  const { data: environmentalData, isLoading: envLoading, error: envError } = useEnvironmentalData(
    selectedLocationData?.coordinates.lat || 19.0760,
    selectedLocationData?.coordinates.lng || 72.8777
  );

  const handleLocationSelect = (locationData: LocationData) => {
    setSelectedLocationData(locationData);
  };

  return (
    <div className="lovable-ai-dashboard">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="chat-container min-h-0">
        <div className="chat-messages pb-20">
          <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
            {/* Location Search Section */}
            <section className="mb-6 md:mb-8">
              <LocationSearch onLocationSelect={handleLocationSelect} />
            </section>

            {/* Main Content Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-1 bg-card/50 border border-border/30 h-auto p-1">
                <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="location" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2">
                  My Location
                </TabsTrigger>
                <TabsTrigger value="cities" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2">
                  World Cities
                </TabsTrigger>
                <TabsTrigger value="historical" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2">
                  Historical
                </TabsTrigger>
                <TabsTrigger value="alerts" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2">
                  Alerts
                </TabsTrigger>
                <TabsTrigger value="health" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2">
                  Health
                </TabsTrigger>
                <TabsTrigger value="chatbot" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs sm:text-sm py-2">
                  AI Assistant
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-8">
                <SafetyScoreCard />
                
                {/* Location Comparison Quick Link */}
                <div className="bg-card rounded-xl border border-border p-4 flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h3 className="font-semibold">Compare Locations</h3>
                    <p className="text-sm text-muted-foreground">Compare AQI, weather, and trends between two locations side-by-side</p>
                  </div>
                  <Link to="/compare">
                    <Button variant="outline" className="gap-2">
                      <ArrowLeftRight className="h-4 w-4" />
                      Open Comparison
                    </Button>
                  </Link>
                </div>
                
                <AirQualityMetrics 
                  locationData={selectedLocationData} 
                  environmentalData={environmentalData}
                  isLoading={envLoading}
                  error={envError}
                />
              </TabsContent>

              <TabsContent value="location" className="space-y-8">
                <SmartWeatherWidget />
              </TabsContent>

              <TabsContent value="cities" className="space-y-8">
                <CityAQISelector />
              </TabsContent>

              <TabsContent value="historical" className="space-y-8">
                <HistoricalChart 
                  city={selectedLocationData?.name || "London"} 
                  lat={selectedLocationData?.coordinates.lat}
                  lon={selectedLocationData?.coordinates.lng}
                />
              </TabsContent>

              <TabsContent value="alerts" className="space-y-8">
                <AdvancedAlerts locationData={selectedLocationData} />
              </TabsContent>

              <TabsContent value="health" className="space-y-8">
                <HealthRecommendations locationData={selectedLocationData} />
              </TabsContent>

              <TabsContent value="chatbot" className="space-y-8">
                <div className="bg-card rounded-xl border border-border p-8 flex flex-col items-center justify-center text-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <MessageSquare className="w-8 h-8 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold mb-2">AI Weather Assistant</h3>
                    <p className="text-muted-foreground max-w-md">
                      Chat with our AI to get personalized weather and air quality insights, health recommendations, and more.
                    </p>
                  </div>
                  <Link to="/weather-chat">
                    <Button className="gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Open AI Chat
                    </Button>
                  </Link>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Sticky Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-50 shrink-0 bg-background/95 backdrop-blur-sm border-t border-border py-3 px-4">
        <div className="max-w-7xl mx-auto text-center text-muted-foreground">
          <p className="text-xs sm:text-sm">
            © 2024 AirCheckNow. Real-time air quality monitoring for a healthier world.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;