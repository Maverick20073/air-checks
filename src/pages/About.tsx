import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, Shield, Users, Globe, BarChart3, Heart } from "lucide-react";
import PageLayout from "@/components/layout/PageLayout";
import BottomNav from "@/components/layout/BottomNav";

const About = () => {
  return (
    <>
      <PageLayout className="pb-20 md:pb-0">
        <div className="space-y-8">
          {/* Hero Section */}
          <div className="text-center space-y-4">
            <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              About AirCheckNow
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Your trusted companion for real-time air quality monitoring and health protection worldwide.
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
            <Card className="border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Heart className="w-5 h-5 text-red-500" />
                  Our Mission
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  To provide accurate, real-time air quality data that empowers individuals and communities 
                  to make informed decisions about their health.
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Globe className="w-5 h-5 text-primary" />
                  Global Coverage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Monitoring air quality across 500+ cities worldwide with real-time PM2.5, PM10, 
                  and AQI measurements.
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="w-5 h-5 text-blue-500" />
                  Advanced Analytics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Historical trends, predictive forecasting, and personalized health recommendations 
                  based on air quality patterns.
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="w-5 h-5 text-green-500" />
                  Trusted Data
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Data sourced from government monitoring stations and verified environmental sensors 
                  for accuracy and reliability.
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/20 hover:border-primary/40 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="w-5 h-5 text-purple-500" />
                  Community Impact
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Serving over 100,000+ users daily with critical air quality information, 
                  helping reduce health risks.
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 hover:border-primary/40 transition-colors">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Mail className="w-5 h-5 text-primary" />
                  Contact Us
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">For inquiries and support:</p>
                  <Badge variant="outline" className="text-primary">
                    eeye89352@gmail.com
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Key Features */}
          <Card>
            <CardHeader>
              <CardTitle>Key Features</CardTitle>
              <CardDescription>
                Comprehensive air quality monitoring and health protection tools
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <h4 className="font-medium">Real-time Monitoring</h4>
                  <p className="text-sm text-muted-foreground">
                    Live AQI updates every 15 minutes from verified monitoring stations
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="font-medium">Health Recommendations</h4>
                  <p className="text-sm text-muted-foreground">
                    Personalized advice based on air quality levels and health conditions
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="font-medium">Smart Alerts</h4>
                  <p className="text-sm text-muted-foreground">
                    Custom notifications for air quality changes and health risks
                  </p>
                </div>
                <div className="space-y-1">
                  <h4 className="font-medium">Historical Analysis</h4>
                  <p className="text-sm text-muted-foreground">
                    Trend analysis and patterns to help plan activities and travel
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </PageLayout>
      
      <BottomNav />
    </>
  );
};

export default About;
