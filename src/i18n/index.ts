import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      // Navigation
      home: "Home",
      about: "About",
      alerts: "Alerts", 
      settings: "Settings",
      
      // Settings Page
      settingsTitle: "Settings",
      settingsDescription: "Customize your AirCheckNow experience",
      
      // Notifications
      notifications: "Notifications",
      notificationsDesc: "Configure how you receive air quality alerts",
      pushNotifications: "Push Notifications",
      pushNotificationsDesc: "Receive alerts on your device",
      alertThresholds: "Alert Thresholds",
      updateFrequency: "Update Frequency (minutes)",
      updateFrequencyDesc: "Every {{minutes}} minutes",
      
      // Display & Appearance
      displayAppearance: "Display & Appearance",
      displayAppearanceDesc: "Customize the look and feel",
      darkMode: "Dark Mode",
      darkModeDesc: "Toggle dark/light theme",
      units: "Units",
      metric: "Metric (µg/m³)",
      imperial: "Imperial (ppm)",
      
      // Location & Privacy
      locationPrivacy: "Location & Privacy",
      locationPrivacyDesc: "Manage location access and privacy settings",
      defaultLanguage: "Default Language",
      privacyOptions: "Privacy Options",
      shareLocationData: "Share location data",
      anonymousAnalytics: "Anonymous analytics",
      
      // Account & Data
      accountData: "Account & Data",
      accountDataDesc: "Manage your account and stored data",
      dataManagement: "Data Management",
      exportMyData: "Export My Data",
      clearCache: "Clear Cache",
      dangerZone: "Danger Zone",
      deleteAllData: "Delete All Data",
      
      // Actions
      saveSettings: "Save Settings",
      resetToDefaults: "Reset to Defaults",
      
      // AQI Levels
      good: "Good",
      moderate: "Moderate", 
      unhealthySensitive: "Unhealthy for Sensitive Groups",
      unhealthy: "Unhealthy",
      veryUnhealthy: "Very Unhealthy",
      hazardous: "Hazardous",
      
      // Toast Messages
      settingsSaved: "Settings Saved",
      settingsSavedDesc: "Your preferences have been updated successfully.",
      settingsReset: "Settings Reset",
      settingsResetDesc: "All settings have been reset to default values.",
      dataExported: "Data Exported",
      dataExportedDesc: "Your settings have been downloaded as a JSON file.",
      cacheCleared: "Cache Cleared",
      cacheClearedDesc: "All cached data has been removed.",
      dataDeleted: "Data Deleted",
      dataDeletedDesc: "All data has been permanently deleted.",
      notificationPermissionGranted: "Notifications Enabled",
      notificationPermissionGrantedDesc: "You will now receive air quality alerts.",
      notificationPermissionDenied: "Notifications Blocked",
      notificationPermissionDeniedDesc: "Please enable notifications in your browser settings.",
      locationEnabled: "Location Enabled",
      locationEnabledDesc: "Your location will be used for personalized air quality data.",
      locationDenied: "Location Access Denied",
      locationDeniedDesc: "Please enable location access in your browser settings."
    }
  },
  hi: {
    translation: {
      home: "मुख्य पृष्ठ",
      about: "बारे में",
      alerts: "चेतावनी",
      settings: "सेटिंग्स",
      settingsTitle: "सेटिंग्स",
      settingsDescription: "अपने AirCheckNow अनुभव को अनुकूलित करें",
      notifications: "सूचनाएं",
      good: "अच्छा",
      moderate: "मध्यम", 
      unhealthySensitive: "संवेदनशील समूहों के लिए अस्वस्थ",
      unhealthy: "अस्वस्थ",
      veryUnhealthy: "बहुत अस्वस्थ",
      hazardous: "खतरनाक"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;