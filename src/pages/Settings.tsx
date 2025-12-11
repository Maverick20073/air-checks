import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Bell, Globe, Palette, User, Zap, Moon, Sun, Download, Trash2, MapPin, Settings as SettingsIcon, ArrowLeft, Home, Monitor, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSettings, ThemeMode } from "@/contexts/SettingsContext";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { cn } from "@/lib/utils";

const Settings = () => {
  const { toast } = useToast();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    darkMode,
    setDarkMode,
    themeMode,
    setThemeMode,
    notifications,
    setNotifications,
    notificationPermission,
    aqiThresholds,
    setAqiThresholds,
    updateFrequency,
    setUpdateFrequency,
    language,
    setLanguage,
    units,
    setUnits,
    userLocation,
    locationPermission,
    requestLocationPermission,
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
      title: t('settingsSaved'),
      description: t('settingsSavedDesc'),
    });
  };

  const handleReset = () => {
    resetToDefaults();
    toast({
      title: t('settingsReset'),
      description: t('settingsResetDesc'),
    });
  };

  const handleExportData = () => {
    exportData();
    toast({
      title: t('dataExported'),
      description: t('dataExportedDesc'),
    });
  };

  const handleClearCache = () => {
    clearCache();
    toast({
      title: t('cacheCleared'),
      description: t('cacheClearedDesc'),
    });
  };

  const handleDeleteAllData = () => {
    if (window.confirm("Are you sure you want to delete all data? This action cannot be undone.")) {
      deleteAllData();
      toast({
        title: t('dataDeleted'),
        description: t('dataDeletedDesc'),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-8 space-y-8">
        {/* Back Navigation */}
        <div className="flex items-center gap-4 mb-6">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/')}
            className="flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            Home
          </Button>
        </div>

        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            {t('settingsTitle')}
          </h1>
          <p className="text-muted-foreground">
            {t('settingsDescription')}
          </p>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              {t('notifications')}
            </CardTitle>
            <CardDescription>
              {t('notificationsDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">{t('pushNotifications')}</h4>
                <p className="text-sm text-muted-foreground">{t('pushNotificationsDesc')}</p>
              </div>
              <Switch 
                checked={notifications} 
                onCheckedChange={setNotifications}
              />
            </div>
            
            <div className="space-y-4">
              <h4 className="font-medium flex items-center gap-2">
                <SettingsIcon className="w-4 h-4" />
                {t('alertThresholds')}
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="moderate-threshold" className="text-xs text-muted-foreground">
                    {t('moderate')} AQI
                  </Label>
                  <Input
                    id="moderate-threshold"
                    type="number"
                    value={aqiThresholds.moderate}
                    onChange={(e) => setAqiThresholds({
                      ...aqiThresholds,
                      moderate: parseInt(e.target.value) || 51
                    })}
                    min="0"
                    max="100"
                    className="h-8"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unhealthy-threshold" className="text-xs text-muted-foreground">
                    {t('unhealthy')} AQI
                  </Label>
                  <Input
                    id="unhealthy-threshold"
                    type="number"
                    value={aqiThresholds.unhealthy}
                    onChange={(e) => setAqiThresholds({
                      ...aqiThresholds,
                      unhealthy: parseInt(e.target.value) || 101
                    })}
                    min="51"
                    max="200"
                    className="h-8"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="very-unhealthy-threshold" className="text-xs text-muted-foreground">
                    {t('veryUnhealthy')} AQI
                  </Label>
                  <Input
                    id="very-unhealthy-threshold"
                    type="number"
                    value={aqiThresholds.veryUnhealthy}
                    onChange={(e) => setAqiThresholds({
                      ...aqiThresholds,
                      veryUnhealthy: parseInt(e.target.value) || 151
                    })}
                    min="101"
                    max="250"
                    className="h-8"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hazardous-threshold" className="text-xs text-muted-foreground">
                    {t('hazardous')} AQI
                  </Label>
                  <Input
                    id="hazardous-threshold"
                    type="number"
                    value={aqiThresholds.hazardous}
                    onChange={(e) => setAqiThresholds({
                      ...aqiThresholds,
                      hazardous: parseInt(e.target.value) || 201
                    })}
                    min="151"
                    max="400"
                    className="h-8"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium">{t('updateFrequency')}</h4>
              <Slider
                value={[updateFrequency]}
                onValueChange={(value) => setUpdateFrequency(value[0])}
                max={60}
                min={5}
                step={5}
                className="w-full"
              />
              <p className="text-sm text-muted-foreground text-center">
                {t('updateFrequencyDesc', { minutes: updateFrequency })}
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
              {t('displayAppearance')}
            </CardTitle>
            <CardDescription>
              {t('displayAppearanceDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* iOS-style Theme Cards */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">Appearance</h4>
              <div className="grid grid-cols-3 gap-3">
                {/* Light Theme Card */}
                <button
                  onClick={() => setThemeMode('light')}
                  className={cn(
                    "group flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all",
                    themeMode === 'light' 
                      ? "border-primary bg-primary/5" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <div className="w-full aspect-[3/4] rounded-lg overflow-hidden border border-border shadow-sm bg-white">
                    <div className="h-3 bg-gray-100 border-b border-gray-200" />
                    <div className="p-1.5 space-y-1">
                      <div className="h-2 bg-gray-200 rounded w-3/4" />
                      <div className="h-1.5 bg-gray-100 rounded w-full" />
                      <div className="h-1.5 bg-gray-100 rounded w-2/3" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">Light</span>
                  <div className={cn(
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                    themeMode === 'light' 
                      ? "border-primary bg-primary text-primary-foreground" 
                      : "border-muted-foreground"
                  )}>
                    {themeMode === 'light' && <Check className="w-3 h-3" />}
                  </div>
                </button>

                {/* Dark Theme Card */}
                <button
                  onClick={() => setThemeMode('dark')}
                  className={cn(
                    "group flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all",
                    themeMode === 'dark' 
                      ? "border-primary bg-primary/5" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <div className="w-full aspect-[3/4] rounded-lg overflow-hidden border border-border shadow-sm bg-slate-900">
                    <div className="h-3 bg-slate-800 border-b border-slate-700" />
                    <div className="p-1.5 space-y-1">
                      <div className="h-2 bg-slate-700 rounded w-3/4" />
                      <div className="h-1.5 bg-slate-800 rounded w-full" />
                      <div className="h-1.5 bg-slate-800 rounded w-2/3" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">Dark</span>
                  <div className={cn(
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                    themeMode === 'dark' 
                      ? "border-primary bg-primary text-primary-foreground" 
                      : "border-muted-foreground"
                  )}>
                    {themeMode === 'dark' && <Check className="w-3 h-3" />}
                  </div>
                </button>

                {/* System Theme Card */}
                <button
                  onClick={() => setThemeMode('system')}
                  className={cn(
                    "group flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all",
                    themeMode === 'system' 
                      ? "border-primary bg-primary/5" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <div className="w-full aspect-[3/4] rounded-lg overflow-hidden border border-border shadow-sm flex">
                    <div className="flex-1 bg-white">
                      <div className="h-3 bg-gray-100 border-b border-gray-200" />
                      <div className="p-1 space-y-0.5">
                        <div className="h-1.5 bg-gray-200 rounded w-3/4" />
                        <div className="h-1 bg-gray-100 rounded w-full" />
                      </div>
                    </div>
                    <div className="flex-1 bg-slate-900">
                      <div className="h-3 bg-slate-800 border-b border-slate-700" />
                      <div className="p-1 space-y-0.5">
                        <div className="h-1.5 bg-slate-700 rounded w-3/4" />
                        <div className="h-1 bg-slate-800 rounded w-full" />
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-medium">System</span>
                  <div className={cn(
                    "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                    themeMode === 'system' 
                      ? "border-primary bg-primary text-primary-foreground" 
                      : "border-muted-foreground"
                  )}>
                    {themeMode === 'system' && <Check className="w-3 h-3" />}
                  </div>
                </button>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="font-medium">{t('units')}</h4>
              <Select value={units} onValueChange={setUnits}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="metric">{t('metric')}</SelectItem>
                  <SelectItem value="imperial">{t('imperial')}</SelectItem>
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
              {t('locationPrivacy')}
            </CardTitle>
            <CardDescription>
              {t('locationPrivacyDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <h4 className="font-medium">{t('defaultLanguage')}</h4>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">🇺🇸 English</SelectItem>
                  <SelectItem value="hi">🇮🇳 हिंदी (Hindi)</SelectItem>
                  <SelectItem value="bn">🇧🇩 বাংলা (Bengali)</SelectItem>
                  <SelectItem value="te">🇮🇳 తెలుగు (Telugu)</SelectItem>
                  <SelectItem value="mr">🇮🇳 मराठी (Marathi)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">{t('privacyOptions')}</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <span className="text-sm font-medium">{t('shareLocationData')}</span>
                      {userLocation && (
                        <p className="text-xs text-muted-foreground">
                          Current: {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                        </p>
                      )}
                    </div>
                  </div>
                  <Switch 
                    checked={shareLocationData}
                    onCheckedChange={setShareLocationData}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">{t('anonymousAnalytics')}</span>
                  <Switch 
                    checked={anonymousAnalytics}
                    onCheckedChange={setAnonymousAnalytics}
                  />
                </div>
              </div>
              
              {locationPermission === 'denied' && shareLocationData && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Location access is blocked. Please enable it in your browser settings to use location-based features.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Account & Data */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-secondary" />
              {t('accountData')}
            </CardTitle>
            <CardDescription>
              {t('accountDataDesc')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
              <div className="space-y-3">
              <h4 className="font-medium">{t('dataManagement')}</h4>
              <div className="grid grid-cols-1 gap-3">
                <Button variant="outline" size="sm" onClick={handleExportData}>
                  <Download className="w-4 h-4 mr-2" />
                  {t('exportMyData')}
                </Button>
                <Button variant="outline" size="sm" onClick={handleClearCache}>
                  <Zap className="w-4 h-4 mr-2" />
                  {t('clearCache')}
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <h4 className="font-medium text-destructive">{t('dangerZone')}</h4>
              <Button 
                variant="destructive" 
                size="sm" 
                className="w-full"
                onClick={handleDeleteAllData}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('deleteAllData')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4 pt-6">
        <Button onClick={handleSave} className="bg-gradient-primary">
          {t('saveSettings')}
        </Button>
        <Button variant="outline" onClick={handleReset}>
          {t('resetToDefaults')}
        </Button>
      </div>
      </div>
    </div>
  );
};

export default Settings;