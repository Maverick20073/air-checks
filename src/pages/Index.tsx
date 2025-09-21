import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Header from "@/components/Header";
import LocationSearch from "@/components/LocationSearch";
import AirQualityMetrics from "@/components/AirQualityMetrics";
import Globe3D from "@/components/Globe3D";
import HistoricalChart from "@/components/HistoricalChart";
import AdvancedAlerts from "@/components/AdvancedAlerts";
import HealthRecommendations from "@/components/HealthRecommendations";
import AQIChatbot from "@/components/AQIChatbot";
import { LocationData, getLocationById } from "@/data/locations";

const Index = () => {
  const [selectedLocationData, setSelectedLocationData] = useState<LocationData | null>(
    getLocationById('mumbai') // Default to Mumbai
  );
  const [activeTab, setActiveTab] = useState("overview");

  const handleLocationSelect = (locationData: LocationData) => {
    setSelectedLocationData(locationData);
  };

  return (
    <div className="min-h-screen bg-gradient-air-quality">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className="container py-8">
        {/* Location Search Section */}
        <section className="mb-8">
          <LocationSearch onLocationSelect={handleLocationSelect} />
        </section>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-6 bg-card/50 border border-border/30">
            <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Overview
            </TabsTrigger>
            <TabsTrigger value="globe3d" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              3D Globe
            </TabsTrigger>
            <TabsTrigger value="historical" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Historical Data
            </TabsTrigger>
            <TabsTrigger value="alerts" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Alerts
            </TabsTrigger>
            <TabsTrigger value="health" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Health Guide
            </TabsTrigger>
            <TabsTrigger value="chatbot" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              AI Assistant
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-8">
            <AirQualityMetrics locationData={selectedLocationData} />
          </TabsContent>

          <TabsContent value="globe3d" className="h-screen -mt-6">
            <Globe3D />
          </TabsContent>

          <TabsContent value="historical" className="space-y-8">
            <HistoricalChart locationData={selectedLocationData} />
          </TabsContent>

          <TabsContent value="alerts" className="space-y-8">
            <AdvancedAlerts locationData={selectedLocationData} />
          </TabsContent>

          <TabsContent value="health" className="space-y-8">
            <HealthRecommendations locationData={selectedLocationData} />
          </TabsContent>

          <TabsContent value="chatbot" className="space-y-8">
            <AQIChatbot />
          </TabsContent>

        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 mt-16 py-8">
        <div className="container text-center text-muted-foreground">
          <p className="text-sm">
            © 2024 AirCheckNow. Real-time air quality monitoring for a healthier world.
          </p>
          <p className="text-xs mt-2">
            Data provided by environmental monitoring networks worldwide • Updated every 30 seconds
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;