import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bell, AlertTriangle, CheckCircle, XCircle, Settings, Smartphone, Mail, Clock } from "lucide-react";
import { LocationData } from "@/data/locations";

interface Alert {
  id: string;
  type: "threshold" | "forecast" | "health";
  title: string;
  description: string;
  isActive: boolean;
  threshold?: number;
  currentValue?: number;
  severity: "low" | "medium" | "high" | "critical";
  timestamp: Date;
}

const AdvancedAlerts = ({ locationData }: { locationData?: LocationData | null }) => {
  const [alerts, setAlerts] = useState<Alert[]>([
    {
      id: "1",
      type: "threshold",
      title: "AQI Threshold Exceeded",
      description: "Air Quality Index has exceeded your set threshold of 100",
      isActive: true,
      threshold: 100,
      currentValue: 113,
      severity: "high",
      timestamp: new Date()
    },
    {
      id: "2", 
      type: "forecast",
      title: "Poor Air Quality Expected",
      description: "Air quality forecast shows unhealthy levels for tomorrow afternoon",
      isActive: true,
      severity: "medium",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000)
    },
    {
      id: "3",
      type: "health",
      title: "Health Advisory Active",
      description: "Sensitive individuals should avoid outdoor activities",
      isActive: true,
      severity: "critical",
      timestamp: new Date(Date.now() - 30 * 60 * 1000)
    }
  ]);

  const [alertSettings, setAlertSettings] = useState({
    pushNotifications: true,
    emailNotifications: true,
    smsNotifications: false,
    aqiThreshold: 100,
    pm25Threshold: 50,
    forecastAlerts: true,
    healthAdvisories: true,
    quietHours: { start: "22:00", end: "07:00" }
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "low": return "bg-aqi-good";
      case "medium": return "bg-aqi-moderate"; 
      case "high": return "bg-aqi-unhealthy";
      case "critical": return "bg-aqi-hazardous";
      default: return "bg-muted";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "low": return <CheckCircle className="w-4 h-4" />;
      case "medium": return <AlertTriangle className="w-4 h-4" />;
      case "high": return <AlertTriangle className="w-4 h-4" />;
      case "critical": return <XCircle className="w-4 h-4" />;
      default: return <Bell className="w-4 h-4" />;
    }
  };

  const toggleAlert = (id: string) => {
    setAlerts(alerts.map(alert => 
      alert.id === id ? { ...alert, isActive: !alert.isActive } : alert
    ));
  };

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  return (
    <div className="space-y-6">
      {/* Active Alerts */}
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">Active Alerts</h3>
              <Badge variant="outline" className="bg-live/10 text-live border-live/20">
                {alerts.filter(a => a.isActive).length} Active
              </Badge>
            </div>
            
            <Button variant="outline" size="sm">
              <Settings className="w-4 h-4 mr-2" />
              Manage
            </Button>
          </div>

          <div className="space-y-3">
            {alerts.map((alert) => (
              <div 
                key={alert.id}
                className={`p-4 rounded-lg border border-border/30 transition-smooth ${
                  alert.isActive ? "bg-card/50" : "bg-muted/20 opacity-60"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <div className={`p-1 rounded ${getSeverityColor(alert.severity)} text-background`}>
                      {getSeverityIcon(alert.severity)}
                    </div>
                    
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm text-foreground">{alert.title}</h4>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${getSeverityColor(alert.severity)} text-background border-0`}
                        >
                          {alert.severity}
                        </Badge>
                      </div>
                      
                      <p className="text-xs text-muted-foreground">{alert.description}</p>
                      
                      {alert.threshold && alert.currentValue && (
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-muted-foreground">
                            Threshold: {alert.threshold}
                          </span>
                          <span className="text-foreground font-medium">
                            Current: {alert.currentValue}
                          </span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {formatTimestamp(alert.timestamp)}
                      </div>
                    </div>
                  </div>
                  
                  <Switch 
                    checked={alert.isActive}
                    onCheckedChange={() => toggleAlert(alert.id)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Alert Settings */}
      <Card className="p-6 bg-gradient-card shadow-air-card border-border/50">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Settings className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Alert Settings</h3>
          </div>

          {/* Notification Methods */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-foreground">Notification Methods</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center justify-between p-3 bg-card/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Push Notifications</span>
                </div>
                <Switch 
                  checked={alertSettings.pushNotifications}
                  onCheckedChange={(checked) => 
                    setAlertSettings({...alertSettings, pushNotifications: checked})
                  }
                />
              </div>
              
              <div className="flex items-center justify-between p-3 bg-card/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Email Notifications</span>
                </div>
                <Switch 
                  checked={alertSettings.emailNotifications}
                  onCheckedChange={(checked) => 
                    setAlertSettings({...alertSettings, emailNotifications: checked})
                  }
                />
              </div>
              
              <div className="flex items-center justify-between p-3 bg-card/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">SMS Notifications</span>
                </div>
                <Switch 
                  checked={alertSettings.smsNotifications}
                  onCheckedChange={(checked) => 
                    setAlertSettings({...alertSettings, smsNotifications: checked})
                  }
                />
              </div>
            </div>
          </div>

          {/* Thresholds */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-foreground">Alert Thresholds</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="aqi-threshold" className="text-xs">AQI Threshold</Label>
                <Input
                  id="aqi-threshold"
                  type="number"
                  value={alertSettings.aqiThreshold}
                  onChange={(e) => 
                    setAlertSettings({...alertSettings, aqiThreshold: parseInt(e.target.value)})
                  }
                  className="bg-input/50"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="pm25-threshold" className="text-xs">PM2.5 Threshold (μg/m³)</Label>
                <Input
                  id="pm25-threshold"
                  type="number"
                  value={alertSettings.pm25Threshold}
                  onChange={(e) => 
                    setAlertSettings({...alertSettings, pm25Threshold: parseInt(e.target.value)})
                  }
                  className="bg-input/50"
                />
              </div>
            </div>
          </div>

          {/* Advanced Options */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-foreground">Advanced Options</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3 bg-card/30 rounded-lg">
                <span className="text-sm">Forecast Alerts</span>
                <Switch 
                  checked={alertSettings.forecastAlerts}
                  onCheckedChange={(checked) => 
                    setAlertSettings({...alertSettings, forecastAlerts: checked})
                  }
                />
              </div>
              
              <div className="flex items-center justify-between p-3 bg-card/30 rounded-lg">
                <span className="text-sm">Health Advisories</span>
                <Switch 
                  checked={alertSettings.healthAdvisories}
                  onCheckedChange={(checked) => 
                    setAlertSettings({...alertSettings, healthAdvisories: checked})
                  }
                />
              </div>
            </div>
          </div>

          <Button className="w-full bg-gradient-primary">
            Save Alert Settings
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default AdvancedAlerts;