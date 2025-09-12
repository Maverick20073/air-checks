import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Bell, Globe, Palette, Shield, User, Zap, Moon, Sun, Download, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/contexts/SettingsContext";
import Header from "@/components/Header";

const Settings = () => {
  const { toast } = useToast();
  const {
    darkMode,
    setDarkMode,
    notifications,
    setNotifications,
    notificationPermission,
    updateFrequency,
    setUpdateFrequency,
    language,
    setLanguage,
    units,
    setUnits,
    shareLocationData,
    setShareLocationData,
    anonymousAnalytics,
    setAnonymousAnalytics,
    exportData,
    clearCache,
    deleteAllData,
    resetToDefaults,
  } = useSettings();

  const handleSave = () => {
    toast({
      title: "Settings Saved",
      description: "Your preferences have been updated successfully.",
    });
  };

  const handleReset = () => {
    resetToDefaults();
    toast({
      title: "Settings Reset",
      description: "All settings have been reset to default values.",
    });
  };

  const handleExportData = () => {
    exportData();
    toast({
      title: "Data Exported",
      description: "Your settings have been downloaded as a JSON file.",
    });
  };

  const handleClearCache = () => {
    clearCache();
    toast({
      title: "Cache Cleared",
      description: "All cached data has been removed.",
    });
  };

  const handleDeleteAllData = () => {
    if (window.confirm("Are you sure you want to delete all data? This action cannot be undone.")) {
      deleteAllData();
      toast({
        title: "Data Deleted",
        description: "All data has been permanently deleted.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Settings
        </h1>
        <p className="text-muted-foreground">
          Customize your AirCheckNow experience
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              Notifications
            </CardTitle>
            <CardDescription>
              Configure how you receive air quality alerts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">Push Notifications</h4>
                <p className="text-sm text-muted-foreground">Receive alerts on your device</p>
              </div>
              <Switch 
                checked={notifications} 
                onCheckedChange={setNotifications}
              />
            </div>
            
            <div className="space-y-3">
              <h4 className="font-medium">Alert Thresholds</h4>
              <div className="grid grid-cols-2 gap-3">
                <Badge variant="outline" className="text-health-moderate">
                  Moderate: 51+ AQI
                </Badge>
                <Badge variant="outline" className="text-health-unhealthy">
                  Unhealthy: 101+ AQI
                </Badge>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium">Update Frequency (minutes)</h4>
              <Slider
                value={[updateFrequency]}
                onValueChange={(value) => setUpdateFrequency(value[0])}
                max={60}
                min={5}
                step={5}
                className="w-full"
              />
              <p className="text-sm text-muted-foreground text-center">
                Every {updateFrequency} minutes
              </p>
            </div>
            
            {notifications && notificationPermission !== 'granted' && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">
                  {notificationPermission === 'denied' 
                    ? "Notifications are blocked. Please enable them in your browser settings."
                    : "Click the switch above to enable browser notifications."
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Display & Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-accent" />
              Display & Appearance
            </CardTitle>
            <CardDescription>
              Customize the look and feel
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium flex items-center gap-2">
                  {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  Dark Mode
                </h4>
                <p className="text-sm text-muted-foreground">Toggle dark/light theme</p>
              </div>
              <Switch 
                checked={darkMode} 
                onCheckedChange={setDarkMode}
              />
            </div>

            <div className="space-y-3">
              <h4 className="font-medium">Units</h4>
              <Select value={units} onValueChange={setUnits}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="metric">Metric (µg/m³)</SelectItem>
                  <SelectItem value="imperial">Imperial (ppm)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Location & Privacy */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-success" />
              Location & Privacy
            </CardTitle>
            <CardDescription>
              Manage location access and privacy settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <h4 className="font-medium">Default Language</h4>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">हिंदी (Hindi)</SelectItem>
                  <SelectItem value="bn">বাংলা (Bengali)</SelectItem>
                  <SelectItem value="te">తెలుగు (Telugu)</SelectItem>
                  <SelectItem value="mr">मराठी (Marathi)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium">Privacy Options</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Share location data</span>
                  <Switch 
                    checked={shareLocationData}
                    onCheckedChange={setShareLocationData}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Anonymous analytics</span>
                  <Switch 
                    checked={anonymousAnalytics}
                    onCheckedChange={setAnonymousAnalytics}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account & Data */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-secondary" />
              Account & Data
            </CardTitle>
            <CardDescription>
              Manage your account and stored data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
              <div className="space-y-3">
              <h4 className="font-medium">Data Management</h4>
              <div className="grid grid-cols-1 gap-3">
                <Button variant="outline" size="sm" onClick={handleExportData}>
                  <Download className="w-4 h-4 mr-2" />
                  Export My Data
                </Button>
                <Button variant="outline" size="sm" onClick={handleClearCache}>
                  <Zap className="w-4 h-4 mr-2" />
                  Clear Cache
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="font-medium text-destructive">Danger Zone</h4>
              <Button 
                variant="destructive" 
                size="sm" 
                className="w-full"
                onClick={handleDeleteAllData}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete All Data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4 pt-6">
        <Button onClick={handleSave} className="bg-gradient-primary">
          Save Settings
        </Button>
        <Button variant="outline" onClick={handleReset}>
          Reset to Defaults
        </Button>
      </div>
      </div>
    </div>
  );
};

export default Settings;