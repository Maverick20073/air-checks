import { useState, useEffect, useCallback } from 'react';
import { useSettings } from '@/contexts/SettingsContext';

export interface AQILocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  aqi: number;
  status: string;
  mainPollutant: string;
  healthAdvice: string;
  lastUpdated: string;
}

export const useAQIData = () => {
  const [locations, setLocations] = useState<AQILocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { updateFrequency, checkAQIThreshold, userLocation } = useSettings();

  const CACHE_KEY = 'aqi-data-cache';
  const CACHE_EXPIRY_KEY = 'aqi-data-cache-expiry';

  // Get cached data
  const getCachedData = useCallback((): AQILocation[] | null => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      const expiry = localStorage.getItem(CACHE_EXPIRY_KEY);
      
      if (cached && expiry) {
        const expiryTime = parseInt(expiry);
        if (Date.now() < expiryTime) {
          return JSON.parse(cached);
        }
      }
    } catch (error) {
      console.error('Error reading cache:', error);
    }
    return null;
  }, []);

  // Set cached data
  const setCachedData = useCallback((data: AQILocation[]) => {
    try {
      const expiryTime = Date.now() + (updateFrequency * 60 * 1000);
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      localStorage.setItem(CACHE_EXPIRY_KEY, expiryTime.toString());
    } catch (error) {
      console.error('Error setting cache:', error);
    }
  }, [updateFrequency]);

  // Mock data with global locations - in production, this would fetch from WAQI API
  const mockAQIData: AQILocation[] = [
    {
      id: '1',
      name: 'New York',
      lat: 40.7128,
      lng: -74.0060,
      aqi: 72,
      status: 'moderate',
      mainPollutant: 'PM2.5',
      healthAdvice: 'Acceptable for most people',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '2',
      name: 'London',
      lat: 51.5074,
      lng: -0.1278,
      aqi: 45,
      status: 'good',
      mainPollutant: 'NO2',
      healthAdvice: 'Air quality is good',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '3',
      name: 'Tokyo',
      lat: 35.6762,
      lng: 139.6503,
      aqi: 89,
      status: 'moderate',
      mainPollutant: 'PM2.5',
      healthAdvice: 'Sensitive groups should limit outdoor activities',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '4',
      name: 'Beijing',
      lat: 39.9042,
      lng: 116.4074,
      aqi: 187,
      status: 'unhealthy',
      mainPollutant: 'PM2.5',
      healthAdvice: 'Everyone should reduce outdoor activities',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '5',
      name: 'Mumbai',
      lat: 19.0760,
      lng: 72.8777,
      aqi: 156,
      status: 'unhealthy',
      mainPollutant: 'PM10',
      healthAdvice: 'Limit outdoor activities',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '6',
      name: 'Delhi',
      lat: 28.6139,
      lng: 77.2090,
      aqi: 234,
      status: 'very unhealthy',
      mainPollutant: 'PM2.5',
      healthAdvice: 'Avoid all outdoor activities',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '7',
      name: 'São Paulo',
      lat: -23.5505,
      lng: -46.6333,
      aqi: 67,
      status: 'moderate',
      mainPollutant: 'O3',
      healthAdvice: 'Acceptable for most people',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '8',
      name: 'Sydney',
      lat: -33.8688,
      lng: 151.2093,
      aqi: 38,
      status: 'good',
      mainPollutant: 'PM2.5',
      healthAdvice: 'Air quality is good',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '9',
      name: 'Paris',
      lat: 48.8566,
      lng: 2.3522,
      aqi: 54,
      status: 'moderate',
      mainPollutant: 'NO2',
      healthAdvice: 'Acceptable for most people',
      lastUpdated: new Date().toLocaleTimeString()
    },
    {
      id: '10',
      name: 'Lagos',
      lat: 6.5244,
      lng: 3.3792,
      aqi: 298,
      status: 'hazardous',
      mainPollutant: 'PM2.5',
      healthAdvice: 'Health warnings - everyone should avoid outdoor exposure',
      lastUpdated: new Date().toLocaleTimeString()
    }
  ];

  useEffect(() => {
    const fetchAQIData = async () => {
      setIsLoading(true);
      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // In production, replace with actual API call:
        // const response = await fetch('https://api.waqi.info/v2/map/bounds?latlng=90,-180,-90,180&token=YOUR_TOKEN');
        // const data = await response.json();
        
        setLocations(mockAQIData);
        setError(null);
      } catch (err) {
        setError('Failed to fetch AQI data');
        console.error('AQI fetch error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAQIData();
    
    // Update every 45 minutes (as requested: 30-60 minutes)
    const interval = setInterval(fetchAQIData, 45 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const getAQIColor = (aqi: number): string => {
    if (aqi <= 50) return '#10B981'; // Good - Green
    if (aqi <= 100) return '#F59E0B'; // Moderate - Yellow
    if (aqi <= 150) return '#F97316'; // Unhealthy for Sensitive - Orange
    if (aqi <= 200) return '#EF4444'; // Unhealthy - Red
    if (aqi <= 300) return '#8B5CF6'; // Very Unhealthy - Purple
    return '#7F1D1D'; // Hazardous - Maroon
  };

  const getAQIStatus = (aqi: number): string => {
    if (aqi <= 50) return 'good';
    if (aqi <= 100) return 'moderate';
    if (aqi <= 150) return 'unhealthy for sensitive groups';
    if (aqi <= 200) return 'unhealthy';
    if (aqi <= 300) return 'very unhealthy';
    return 'hazardous';
  };

  return {
    locations,
    isLoading,
    error,
    getAQIColor,
    getAQIStatus,
    refetch: () => {
      setIsLoading(true);
      // Re-fetch logic would go here
    }
  };
};