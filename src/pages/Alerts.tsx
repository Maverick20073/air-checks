import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  AlertTriangle, 
  Bell, 
  CheckCircle, 
  XCircle, 
  Info, 
  Clock,
  MapPin,
  TrendingUp,
  Shield
} from "lucide-react";
import Header from "@/components/Header";

const Alerts = () => {
  const [activeAlerts, setActiveAlerts] = useState([
    {
      id: 1,
      level: "warning",
      title: "Moderate Air Quality Alert",
      location: "Delhi, India",
      aqi: 87,
      pollutant: "PM2.5",
      time: "2 hours ago",
      active: true
    },
    {
      id: 2,
      level: "danger",
      title: "Unhealthy Air Quality Alert",
      location: "Mumbai, India",
      aqi: 156,
      pollutant: "PM10",
      time: "30 minutes ago",
      active: true
    },
    {
      id: 3,
      level: "info",
      title: "Air Quality Improving",
      location: "Bangalore, India",
      aqi: 45,
      pollutant: "PM2.5",
      time: "1 hour ago",
      active: true
    }
  ]);

  const [alertHistory] = useState([
    {
      id: 4,
      level: "warning",
      title: "High PM2.5 Levels Detected",
      location: "Chennai, India",
      aqi: 92,
      time: "Yesterday, 3:30 PM",
      resolved: true
    },
    {
      id: 5,
      level: "danger",
      title: "Hazardous Air Quality Alert",
      location: "Delhi, India",
      aqi: 187,
      time: "2 days ago, 10:15 AM",
      resolved: true
    }
  ]);

  const toggleAlert = (id: number) => {
    setActiveAlerts(alerts => 
      alerts.map(alert => 
        alert.id === id ? { ...alert, active: !alert.active } : alert
      )
    );
  };

  const getAlertIcon = (level: string) => {
    switch (level) {
      case "danger":
        return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-warning" />;
      case "info":
        return <Info className="w-5 h-5 text-primary" />;
      default:
        return <Bell className="w-5 h-5" />;
    }
  };

  const getAQIBadgeVariant = (aqi: number) => {
    if (aqi <= 50) return "default";
    if (aqi <= 100) return "secondary";
    if (aqi <= 150) return "destructive";
    return "destructive";
  };

  const getAQIColor = (aqi: number) => {
    if (aqi <= 50) return "text-health-good";
    if (aqi <= 100) return "text-health-moderate";
    if (aqi <= 150) return "text-health-unhealthy-sensitive";
    return "text-health-unhealthy";
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Air Quality Alerts
        </h1>
        <p className="text-muted-foreground">
          Stay informed about air quality changes in your area
        </p>
      </div>

      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="active">Active Alerts ({activeAlerts.filter(a => a.active).length})</TabsTrigger>
          <TabsTrigger value="history">Alert History</TabsTrigger>
          <TabsTrigger value="settings">Alert Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activeAlerts.filter(alert => alert.active).length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <CheckCircle className="w-16 h-16 text-health-good mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Active Alerts</h3>
                <p className="text-muted-foreground text-center">
                  Air quality is within acceptable limits for all your monitored locations.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {activeAlerts.filter(alert => alert.active).map((alert) => (
                <Alert key={alert.id} className="border-l-4 border-l-primary">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      {getAlertIcon(alert.level)}
                      <div className="space-y-2">
                        <AlertTitle className="flex items-center gap-2">
                          {alert.title}
                          <Badge variant={getAQIBadgeVariant(alert.aqi)} className={getAQIColor(alert.aqi)}>
                            AQI {alert.aqi}
                          </Badge>
                        </AlertTitle>
                        <AlertDescription>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="w-4 h-4" />
                              {alert.location}
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <TrendingUp className="w-4 h-4" />
                              Primary pollutant: {alert.pollutant}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Clock className="w-4 h-4" />
                              {alert.time}
                            </div>
                          </div>
                        </AlertDescription>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => toggleAlert(alert.id)}
                    >
                      <XCircle className="w-4 h-4" />
                    </Button>
                  </div>
                </Alert>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <div className="space-y-4">
            {alertHistory.map((alert) => (
              <Card key={alert.id} className="opacity-75">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-health-good mt-0.5" />
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{alert.title}</h4>
                        <Badge variant="outline" className="text-xs">
                          Resolved
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm">
                          <MapPin className="w-4 h-4" />
                          {alert.location}
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                        <Badge variant={getAQIBadgeVariant(alert.aqi)}>
                          AQI {alert.aqi}
                        </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          {alert.time}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-primary" />
                  Notification Preferences
                </CardTitle>
                <CardDescription>
                  Choose how you want to receive alerts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Push Notifications</h4>
                    <p className="text-sm text-muted-foreground">Get alerts on your device</p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Email Alerts</h4>
                    <p className="text-sm text-muted-foreground">Receive alerts via email</p>
                  </div>
                  <Switch defaultChecked={false} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Sound Notifications</h4>
                    <p className="text-sm text-muted-foreground">Play sound for critical alerts</p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-accent" />
                  Alert Thresholds
                </CardTitle>
                <CardDescription>
                  Set custom AQI levels for alerts
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Moderate Alert</span>
                    <Badge variant="secondary" className="text-health-moderate">
                      AQI 51+
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Unhealthy Alert</span>
                    <Badge variant="destructive" className="text-health-unhealthy">
                      AQI 101+
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Hazardous Alert</span>
                    <Badge variant="destructive" className="text-health-hazardous">
                      AQI 201+
                    </Badge>
                  </div>
                </div>
                
                <Button variant="outline" size="sm" className="w-full mt-4">
                  Customize Thresholds
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
};

export default Alerts;