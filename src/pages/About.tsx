import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, Shield, Users, Globe, BarChart3, Heart } from "lucide-react";
import Header from "@/components/Header";

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          About AirCheckNow
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          Your trusted companion for real-time air quality monitoring and health protection worldwide.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Mission */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-health-moderate" />
              Our Mission
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              To provide accurate, real-time air quality data that empowers individuals and communities 
              to make informed decisions about their health and daily activities.
            </p>
          </CardContent>
        </Card>

        {/* Global Coverage */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              Global Coverage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Monitoring air quality across 500+ cities worldwide, including comprehensive coverage 
              of Indian cities and states with real-time PM2.5, PM10, and AQI measurements.
            </p>
          </CardContent>
        </Card>

        {/* Advanced Analytics */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-accent" />
              Advanced Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Historical trends, predictive forecasting, and personalized health recommendations 
              based on air quality patterns and individual health profiles.
            </p>
          </CardContent>
        </Card>

        {/* Data Sources */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-success" />
              Trusted Data
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Data sourced from government monitoring stations, EPA networks, and verified 
              environmental sensors to ensure accuracy and reliability.
            </p>
          </CardContent>
        </Card>

        {/* Community Impact */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-secondary" />
              Community Impact
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Serving over 100,000+ users daily with critical air quality information, 
              helping reduce health risks and improve quality of life.
            </p>
          </CardContent>
        </Card>

        {/* Contact Information */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-primary" />
              Contact Us
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">For inquiries and support:</p>
              <Badge variant="outline" className="text-primary">
                eeye89352@gmail.com
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              We're here to help you breathe easier with accurate air quality information.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Features Section */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Key Features</CardTitle>
          <CardDescription>
            Comprehensive air quality monitoring and health protection tools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">Real-time Monitoring</h4>
              <p className="text-sm text-muted-foreground">
                Live AQI updates every 15 minutes from verified monitoring stations
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Health Recommendations</h4>
              <p className="text-sm text-muted-foreground">
                Personalized advice based on air quality levels and health conditions
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Smart Alerts</h4>
              <p className="text-sm text-muted-foreground">
                Custom notifications for air quality changes and health risks
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Historical Analysis</h4>
              <p className="text-sm text-muted-foreground">
                Trend analysis and patterns to help plan activities and travel
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
};

export default About;