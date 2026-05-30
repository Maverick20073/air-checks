import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, MessageSquare } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import PageLayout from "@/components/layout/PageLayout";
import BottomNav from "@/components/layout/BottomNav";
import LocationSearch from "@/components/LocationSearch";
import AirQualityMetrics from "@/components/AirQualityMetrics";
import HistoricalChart from "@/components/HistoricalChart";
import AdvancedAlerts from "@/components/AdvancedAlerts";
import HealthRecommendations from "@/components/HealthRecommendations";
import { CityAQISelector } from "@/components/CityAQISelector";
import { SmartWeatherWidget } from "@/components/SmartWeatherWidget";
import { SafetyScoreCard } from "@/components/SafetyScoreCard";
import SEO from "@/components/SEO";
import { LocationData, getLocationById } from "@/data/locations";
import { useEnvironmentalData } from "@/hooks/useEnvironmentalData";

const Index = () => {
  const [selectedLocationData, setSelectedLocationData] = useState<LocationData | null>(
    getLocationById('mumbai')
  );
  const [activeTab, setActiveTab] = useState("overview");
  
  const { data: environmentalData, isLoading: envLoading, error: envError } = useEnvironmentalData(
    selectedLocationData?.coordinates.lat || 19.0760,
    selectedLocationData?.coordinates.lng || 72.8777
  );

  const handleLocationSelect = (locationData: LocationData) => {
    setSelectedLocationData(locationData);
  };

  return (
    <>
      <SEO
        title="AirCheckNow — Real-Time Air Quality & Weather Overview"
        description="Live AQI, PM2.5, PM10, and weather for your city. Compare world cities, view forecasts, and get personalized health recommendations."
        path="/home"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "AirCheckNow",
          applicationCategory: "HealthApplication",
          operatingSystem: "Web",
        }}
      />
      <PageLayout 
        activeTab={activeTab} 
        onTabChange={setActiveTab}
        showFooter={true}
        className="pb-20 md:pb-0"
      >
        <h1 className="sr-only">Real-Time Air Quality and Weather Overview</h1>
        {/* Location Search */}
        <section className="mb-6">
          <LocationSearch onLocationSelect={handleLocationSelect} />
        </section>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="w-full flex flex-wrap gap-1 h-auto p-1 bg-muted/50 rounded-xl">
            <TabsTrigger 
              value="overview" 
              className="flex-1 min-w-[80px] data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs sm:text-sm py-2"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger 
              value="location" 
              className="flex-1 min-w-[80px] data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs sm:text-sm py-2"
            >
              My Location
            </TabsTrigger>
            <TabsTrigger 
              value="cities" 
              className="flex-1 min-w-[80px] data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs sm:text-sm py-2"
            >
              World Cities
            </TabsTrigger>
            <TabsTrigger 
              value="historical" 
              className="flex-1 min-w-[80px] data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs sm:text-sm py-2"
            >
              Historical
            </TabsTrigger>
            <TabsTrigger 
              value="alerts" 
              className="flex-1 min-w-[80px] data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs sm:text-sm py-2"
            >
              Alerts
            </TabsTrigger>
            <TabsTrigger 
              value="health" 
              className="flex-1 min-w-[80px] data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs sm:text-sm py-2"
            >
              Health
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            <SafetyScoreCard />
            
            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link to="/compare" className="block">
                <div className="bg-card rounded-xl border border-border p-4 hover:border-primary/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <ArrowLeftRight className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm">Compare Locations</h3>
                      <p className="text-xs text-muted-foreground">Side-by-side AQI comparison</p>
                    </div>
                  </div>
                </div>
              </Link>
              
              <Link to="/weather-chat" className="block">
                <div className="bg-card rounded-xl border border-border p-4 hover:border-primary/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <MessageSquare className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm">AI Assistant</h3>
                      <p className="text-xs text-muted-foreground">Ask about weather & AQI</p>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
            
            <AirQualityMetrics 
              locationData={selectedLocationData} 
              environmentalData={environmentalData}
              isLoading={envLoading}
              error={envError}
            />
          </TabsContent>

          <TabsContent value="location" className="mt-6">
            <SmartWeatherWidget />
          </TabsContent>

          <TabsContent value="cities" className="mt-6">
            <CityAQISelector />
          </TabsContent>

          <TabsContent value="historical" className="mt-6">
            <HistoricalChart 
              city={selectedLocationData?.name || "London"} 
              lat={selectedLocationData?.coordinates.lat}
              lon={selectedLocationData?.coordinates.lng}
            />
          </TabsContent>

          <TabsContent value="alerts" className="mt-6">
            <AdvancedAlerts locationData={selectedLocationData} />
          </TabsContent>

          <TabsContent value="health" className="mt-6">
            <HealthRecommendations locationData={selectedLocationData} />
          </TabsContent>
        </Tabs>
      </PageLayout>
      
      <BottomNav />
    </>
  );
};

export default Index;
