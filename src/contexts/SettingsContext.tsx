import React, { createContext, useContext, useEffect, useState } from 'react';

export interface SettingsContextType {
  // Theme
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  
  // Notifications
  notifications: boolean;
  setNotifications: (value: boolean) => void;
  notificationPermission: NotificationPermission;
  requestNotificationPermission: () => Promise<NotificationPermission>;
  
  // Data updates
  updateFrequency: number;
  setUpdateFrequency: (value: number) => void;
  
  // Localization
  language: string;
  setLanguage: (value: string) => void;
  
  // Units
  units: 'metric' | 'imperial';
  setUnits: (value: 'metric' | 'imperial') => void;
  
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
};

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [darkMode, setDarkModeState] = useState(defaultSettings.darkMode);
  const [notifications, setNotificationsState] = useState(defaultSettings.notifications);
  const [updateFrequency, setUpdateFrequencyState] = useState(defaultSettings.updateFrequency);
  const [language, setLanguageState] = useState(defaultSettings.language);
  const [units, setUnitsState] = useState<'metric' | 'imperial'>(defaultSettings.units);
  const [shareLocationData, setShareLocationDataState] = useState(defaultSettings.shareLocationData);
  const [anonymousAnalytics, setAnonymousAnalyticsState] = useState(defaultSettings.anonymousAnalytics);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');

  // Load settings from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const settings = JSON.parse(saved);
        setDarkModeState(settings.darkMode ?? defaultSettings.darkMode);
        setNotificationsState(settings.notifications ?? defaultSettings.notifications);
        setUpdateFrequencyState(settings.updateFrequency ?? defaultSettings.updateFrequency);
        setLanguageState(settings.language ?? defaultSettings.language);
        setUnitsState(settings.units ?? defaultSettings.units);
        setShareLocationDataState(settings.shareLocationData ?? defaultSettings.shareLocationData);
        setAnonymousAnalyticsState(settings.anonymousAnalytics ?? defaultSettings.anonymousAnalytics);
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
      darkMode,
      notifications,
      updateFrequency,
      language,
      units,
      shareLocationData,
      anonymousAnalytics,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  };

  useEffect(saveSettings, [
    darkMode,
    notifications,
    updateFrequency,
    language,
    units,
    shareLocationData,
    anonymousAnalytics,
  ]);

  // Apply dark mode to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const setDarkMode = (value: boolean) => {
    setDarkModeState(value);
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
  };

  const setUnits = (value: 'metric' | 'imperial') => {
    setUnitsState(value);
  };

  const setShareLocationData = (value: boolean) => {
    setShareLocationDataState(value);
  };

  const setAnonymousAnalytics = (value: boolean) => {
    setAnonymousAnalyticsState(value);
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
    setDarkModeState(defaultSettings.darkMode);
    setNotificationsState(defaultSettings.notifications);
    setUpdateFrequencyState(defaultSettings.updateFrequency);
    setLanguageState(defaultSettings.language);
    setUnitsState(defaultSettings.units);
    setShareLocationDataState(defaultSettings.shareLocationData);
    setAnonymousAnalyticsState(defaultSettings.anonymousAnalytics);
  };

  const value: SettingsContextType = {
    darkMode,
    setDarkMode,
    notifications,
    setNotifications,
    notificationPermission,
    requestNotificationPermission,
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
