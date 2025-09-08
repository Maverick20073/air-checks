import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Heart, Shield, AlertTriangle, Activity, Users, Clock } from "lucide-react";
import { LocationData } from "@/data/locations";

const HealthRecommendations = ({ locationData }: { locationData?: LocationData | null }) => {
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
  
  if (!locationData) {
    return (
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50 text-center">
        <p className="text-muted-foreground">Please select a location to view health recommendations</p>
      </Card>
    );
  }

  const currentAQI = locationData.airQuality.aqi;
  const currentStatus = locationData.airQuality.status;

  const recommendations = [
    {
      category: "General Population",
      icon: <Users className="w-4 h-4" />,
      priority: "medium",
      actions: [
        "Limit prolonged outdoor activities",
        "Consider wearing a mask outdoors",
        "Keep windows closed during peak hours",
        "Use air purifiers indoors if available"
      ]
    },
    {
      category: "Sensitive Groups",
      icon: <Heart className="w-4 h-4" />,
      priority: "high",
      actions: [
        "Avoid outdoor activities entirely",
        "Stay indoors with air filtration",
        "Consult doctor if experiencing symptoms",
        "Keep rescue medications readily available"
      ]
    },
    {
      category: "Children & Elderly",
      icon: <Shield className="w-4 h-4" />,
      priority: "high",
      actions: [
        "Cancel outdoor activities and sports",
        "Monitor for respiratory symptoms",
        "Ensure proper hydration",
        "Consider indoor alternatives for exercise"
      ]
    }
  ];

  const healthMetrics = [
    {
      title: "Respiratory Risk",
      level: 75,
      color: "bg-aqi-unhealthy",
      description: "High risk for respiratory symptoms"
    },
    {
      title: "Cardiovascular Risk", 
      level: 60,
      color: "bg-aqi-moderate",
      description: "Moderate risk for heart-related issues"
    },
    {
      title: "Overall Health Impact",
      level: 70,
      color: "bg-aqi-unhealthy", 
      description: "Significant health impact expected"
    }
  ];

  const symptoms = [
    "Coughing or throat irritation",
    "Shortness of breath",
    "Eye irritation or watering",
    "Chest tightness",
    "Fatigue or weakness",
    "Headache"
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-destructive";
      case "medium": return "bg-aqi-moderate";
      case "low": return "bg-aqi-good";
      default: return "bg-muted";
    }
  };

  return (
    <div className="space-y-6">
      {/* Health Status Overview */}
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Heart className="w-5 h-5 text-destructive" />
            <h3 className="text-lg font-semibold text-foreground">Health Impact Assessment</h3>
            <Badge className={`${getAQIBgClass(currentStatus)} text-background`}>
              Current AQI: {currentAQI} - {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1).replace('-', ' ')}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {healthMetrics.map((metric, index) => (
              <div key={index} className="space-y-3 p-4 bg-card/30 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{metric.title}</span>
                  <span className="text-xs text-muted-foreground">{metric.level}%</span>
                </div>
                <Progress value={metric.level} className="h-2" />
                <p className="text-xs text-muted-foreground">{metric.description}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Health Recommendations */}
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Health Recommendations</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {recommendations.map((rec, index) => (
              <div key={index} className="space-y-4">
                <div className="flex items-center gap-2">
                  {rec.icon}
                  <span className="font-medium text-sm text-foreground">{rec.category}</span>
                  <Badge className={`${getPriorityColor(rec.priority)} text-background text-xs`}>
                    {rec.priority} priority
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  {rec.actions.map((action, actionIndex) => (
                    <div key={actionIndex} className="flex items-start gap-2 text-sm">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                      <span className="text-muted-foreground">{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Symptom Monitoring */}
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Symptom Monitoring</h3>
          </div>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Monitor yourself and family members for these symptoms related to poor air quality:
            </p>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {symptoms.map((symptom, index) => (
                <div key={index} className="flex items-center gap-2 p-3 bg-card/30 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
                  <span className="text-sm text-foreground">{symptom}</span>
                </div>
              ))}
            </div>

            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-medium text-sm text-foreground">When to Seek Medical Attention</h4>
                  <p className="text-xs text-muted-foreground">
                    If you experience severe shortness of breath, chest pain, or worsening of chronic conditions, 
                    seek immediate medical attention.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Quick Health Actions</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <Button variant="outline" size="sm" className="justify-start">
              <Heart className="w-4 h-4 mr-2" />
              Health Check
            </Button>
            <Button variant="outline" size="sm" className="justify-start">
              <Shield className="w-4 h-4 mr-2" />
              Air Purifier Tips
            </Button>
            <Button variant="outline" size="sm" className="justify-start">
              <Activity className="w-4 h-4 mr-2" />
              Indoor Exercises
            </Button>
            <Button variant="default" size="sm" className="bg-gradient-primary justify-start">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Emergency Guide
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default HealthRecommendations;