import React, { createContext, useContext, useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface SettingsContextType {
  // Theme
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  themeMode: ThemeMode;
  setThemeMode: (value: ThemeMode) => void;
  resolvedTheme: string | undefined;
  
  // Notifications
  notifications: boolean;
  setNotifications: (value: boolean) => void;
  notificationPermission: NotificationPermission;
  requestNotificationPermission: () => Promise<NotificationPermission>;
  aqiThresholds: {
    moderate: number;
    unhealthy: number;
    veryUnhealthy: number;
    hazardous: number;
  };
  setAqiThresholds: (thresholds: {
    moderate: number;
    unhealthy: number;
    veryUnhealthy: number;
    hazardous: number;
  }) => void;
  
  // Data updates
  updateFrequency: number;
  setUpdateFrequency: (value: number) => void;
  
  // Localization
  language: string;
  setLanguage: (value: string) => void;
  
  // Units
  units: 'metric' | 'imperial';
  setUnits: (value: 'metric' | 'imperial') => void;
  
  // Location
  userLocation: { lat: number; lng: number } | null;
  locationPermission: 'granted' | 'denied' | 'prompt' | 'unknown';
  requestLocationPermission: () => Promise<void>;
  
  // Privacy
  shareLocationData: boolean;
  setShareLocationData: (value: boolean) => void;
  anonymousAnalytics: boolean;
  setAnonymousAnalytics: (value: boolean) => void;
  
  // Actions
  exportData: () => void;
  clearCache: () => void;
  deleteAllData: () => void;
  resetToDefaults: () => void;
  
  // Notifications
  checkAQIThreshold: (aqi: number, locationName: string) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = 'aircheck-settings';

const defaultSettings = {
  darkMode: false,
  notifications: true,
  updateFrequency: 15,
  language: 'en',
  units: 'metric' as const,
  shareLocationData: false,
  anonymousAnalytics: true,
  aqiThresholds: {
    moderate: 51,
    unhealthy: 101,
    veryUnhealthy: 151,
    hazardous: 201,
  },
};

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [notifications, setNotificationsState] = useState(defaultSettings.notifications);
  const [updateFrequency, setUpdateFrequencyState] = useState(defaultSettings.updateFrequency);
  const [language, setLanguageState] = useState(defaultSettings.language);
  const [units, setUnitsState] = useState<'metric' | 'imperial'>(defaultSettings.units);
  const [shareLocationData, setShareLocationDataState] = useState(defaultSettings.shareLocationData);
  const [anonymousAnalytics, setAnonymousAnalyticsState] = useState(defaultSettings.anonymousAnalytics);
  const [aqiThresholds, setAqiThresholdsState] = useState(defaultSettings.aqiThresholds);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'prompt' | 'unknown'>('unknown');

  // Derive darkMode from next-themes
  const darkMode = resolvedTheme === 'dark';
  const themeMode = (theme as ThemeMode) || 'system';

  // Load settings from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const settings = JSON.parse(saved);
        setNotificationsState(settings.notifications ?? defaultSettings.notifications);
        setUpdateFrequencyState(settings.updateFrequency ?? defaultSettings.updateFrequency);
        setLanguageState(settings.language ?? defaultSettings.language);
        setUnitsState(settings.units ?? defaultSettings.units);
        setShareLocationDataState(settings.shareLocationData ?? defaultSettings.shareLocationData);
        setAnonymousAnalyticsState(settings.anonymousAnalytics ?? defaultSettings.anonymousAnalytics);
        setAqiThresholdsState(settings.aqiThresholds ?? defaultSettings.aqiThresholds);
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    }

    // Check notification permission
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Save settings to localStorage when they change
  const saveSettings = () => {
    const settings = {
      notifications,
      updateFrequency,
      language,
      units,
      shareLocationData,
      anonymousAnalytics,
      aqiThresholds,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  };

  useEffect(saveSettings, [
    notifications,
    updateFrequency,
    language,
    units,
    shareLocationData,
    anonymousAnalytics,
    aqiThresholds,
  ]);

  // Sync darkMode toggle with next-themes
  const setDarkMode = (value: boolean) => {
    setTheme(value ? 'dark' : 'light');
  };

  const setThemeMode = (value: ThemeMode) => {
    setTheme(value);
  };

  const setNotifications = (value: boolean) => {
    setNotificationsState(value);
    if (value && 'Notification' in window && Notification.permission === 'default') {
      requestNotificationPermission();
    }
  };

  const requestNotificationPermission = async (): Promise<NotificationPermission> => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      return permission;
    }
    return 'denied';
  };

  const setUpdateFrequency = (value: number) => {
    setUpdateFrequencyState(value);
  };

  const setLanguage = (value: string) => {
    setLanguageState(value);
    document.documentElement.lang = value;
    // Update i18n language
    import('../i18n').then(({ default: i18n }) => {
      i18n.changeLanguage(value);
    });
  };

  const setUnits = (value: 'metric' | 'imperial') => {
    setUnitsState(value);
  };

  const setShareLocationData = (value: boolean) => {
    setShareLocationDataState(value);
    if (value && locationPermission !== 'granted') {
      requestLocationPermission();
    }
  };

  const setAnonymousAnalytics = (value: boolean) => {
    setAnonymousAnalyticsState(value);
  };

  const setAqiThresholds = (thresholds: {
    moderate: number;
    unhealthy: number;
    veryUnhealthy: number;
    hazardous: number;
  }) => {
    setAqiThresholdsState(thresholds);
  };

  const requestLocationPermission = async (): Promise<void> => {
    if ('geolocation' in navigator) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
          });
        });
        
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setLocationPermission('granted');
      } catch (error) {
        setLocationPermission('denied');
        setShareLocationDataState(false);
      }
    } else {
      setLocationPermission('denied');
      setShareLocationDataState(false);
    }
  };

  const checkAQIThreshold = (aqi: number, locationName: string) => {
    if (!notifications || notificationPermission !== 'granted') return;

    let message = '';
    let shouldNotify = false;

    if (aqi >= aqiThresholds.hazardous) {
      message = `🚨 HAZARDOUS air quality in ${locationName}! AQI: ${aqi}. Avoid outdoor activities.`;
      shouldNotify = true;
    } else if (aqi >= aqiThresholds.veryUnhealthy) {
      message = `⚠️ VERY UNHEALTHY air quality in ${locationName}! AQI: ${aqi}. Everyone should limit outdoor activities.`;
      shouldNotify = true;
    } else if (aqi >= aqiThresholds.unhealthy) {
      message = `⚠️ UNHEALTHY air quality in ${locationName}! AQI: ${aqi}. Sensitive groups should avoid outdoor activities.`;
      shouldNotify = true;
    } else if (aqi >= aqiThresholds.moderate) {
      message = `⚠️ MODERATE air quality in ${locationName}. AQI: ${aqi}. Sensitive individuals should consider limiting prolonged outdoor activities.`;
      shouldNotify = true;
    }

    if (shouldNotify) {
      new Notification('Air Quality Alert', {
        body: message,
        icon: '/favicon.ico',
        tag: `aqi-${locationName}`,
        requireInteraction: aqi >= aqiThresholds.unhealthy
      });
    }
  };

  const exportData = () => {
    const settings = {
      darkMode,
      notifications,
      updateFrequency,
      language,
      units,
      shareLocationData,
      anonymousAnalytics,
      aqiThresholds,
      userLocation,
    };

    const dataStr = JSON.stringify(settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aircheck-settings.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const clearCache = () => {
    // Clear various caches
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      });
    }
    
    // Clear localStorage data cache (but keep settings)
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key !== STORAGE_KEY && key.startsWith('aircheck-')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
  };

  const deleteAllData = () => {
    // Clear all localStorage
    localStorage.clear();
    // Clear caches
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      });
    }
    // Reset to defaults
    resetToDefaults();
  };

  const resetToDefaults = () => {
    setTheme('system');
    setNotificationsState(defaultSettings.notifications);
    setUpdateFrequencyState(defaultSettings.updateFrequency);
    setLanguageState(defaultSettings.language);
    setUnitsState(defaultSettings.units);
    setShareLocationDataState(defaultSettings.shareLocationData);
    setAnonymousAnalyticsState(defaultSettings.anonymousAnalytics);
    setAqiThresholdsState(defaultSettings.aqiThresholds);
    setUserLocation(null);
    setLocationPermission('unknown');
  };

  const value: SettingsContextType = {
    darkMode,
    setDarkMode,
    themeMode,
    setThemeMode,
    resolvedTheme,
    notifications,
    setNotifications,
    notificationPermission,
    requestNotificationPermission,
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
    checkAQIThreshold,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
