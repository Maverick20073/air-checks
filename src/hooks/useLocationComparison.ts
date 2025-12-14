import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface LocationData {
  name: string;
  country: string;
  country_code: string;
  state?: string;
  lat: number;
  lon: number;
}

export interface WeatherData {
  temp: number;
  feels_like: number;
  humidity: number;
  pressure: number;
  wind_speed: number;
  description: string;
  icon: string;
}

export interface AQIData {
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  so2: number;
  co: number;
}

export interface ComparisonData {
  location: LocationData;
  weather: WeatherData;
  aqi: AQIData;
  timestamp: string;
}

export interface HistoricalDataPoint {
  date: string;
  aqi: number;
  temp: number;
  humidity: number;
  pm25: number;
}

export interface HistoricalData {
  location: LocationData;
  data: HistoricalDataPoint[];
  timeRange: string;
}

// Format location for display: City, State (if available), Country
export const formatLocationDisplay = (location: LocationData): string => {
  const parts = [location.name];
  if (location.state) parts.push(location.state);
  parts.push(location.country);
  return parts.join(', ');
};

// Cache for geocoding results
const geocodeCache = new Map<string, LocationData[]>();
// Cache for historical data
const historyCache = new Map<string, HistoricalData>();

export const useLocationComparison = () => {
  const [locationA, setLocationA] = useState<LocationData | null>(null);
  const [locationB, setLocationB] = useState<LocationData | null>(null);
  const [comparisonA, setComparisonA] = useState<ComparisonData | null>(null);
  const [comparisonB, setComparisonB] = useState<ComparisonData | null>(null);
  const [historicalA, setHistoricalA] = useState<HistoricalData | null>(null);
  const [historicalB, setHistoricalB] = useState<HistoricalData | null>(null);
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<'7' | '30' | '90'>('7');

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const searchLocations = useCallback(async (query: string): Promise<LocationData[]> => {
    if (query.length < 2) return [];

    // Check cache first
    const cacheKey = query.toLowerCase().trim();
    if (geocodeCache.has(cacheKey)) {
      return geocodeCache.get(cacheKey)!;
    }

    try {
      const { data, error } = await supabase.functions.invoke('geocode-location', {
        body: { query },
      });

      if (error) throw error;

      const locations = data?.locations || [];
      geocodeCache.set(cacheKey, locations);
      return locations;
    } catch (err) {
      console.error('Geocoding error:', err);
      return [];
    }
  }, []);

  const debouncedSearch = useCallback((query: string, callback: (results: LocationData[]) => void) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      const results = await searchLocations(query);
      callback(results);
    }, 300);
  }, [searchLocations]);

  const fetchLiveData = useCallback(async (location: LocationData): Promise<ComparisonData> => {
    // ALWAYS use lat/lon for API calls, never place names
    const { data, error } = await supabase.functions.invoke('fetch-environmental-data', {
      body: {
        lat: location.lat,
        lon: location.lon,
      },
    });

    if (error) throw error;

    const weather = data.weather;
    const aqi = data.aqi?.list?.[0];

    return {
      location, // Use the canonical stored location object
      weather: {
        temp: weather.main.temp,
        feels_like: weather.main.feels_like,
        humidity: weather.main.humidity,
        pressure: weather.main.pressure,
        wind_speed: weather.wind.speed,
        description: weather.weather[0]?.description || '',
        icon: weather.weather[0]?.icon || '',
      },
      aqi: {
        aqi: aqi?.main?.aqi || 0,
        pm25: aqi?.components?.pm2_5 || 0,
        pm10: aqi?.components?.pm10 || 0,
        no2: aqi?.components?.no2 || 0,
        o3: aqi?.components?.o3 || 0,
        so2: aqi?.components?.so2 || 0,
        co: aqi?.components?.co || 0,
      },
      timestamp: new Date().toISOString(),
    };
  }, []);

  const fetchHistoricalData = useCallback(async (location: LocationData, days: number): Promise<HistoricalData> => {
    // Use lat/lon as cache key to ensure uniqueness
    const cacheKey = `${location.lat.toFixed(4)}-${location.lon.toFixed(4)}-${days}`;
    if (historyCache.has(cacheKey)) {
      return historyCache.get(cacheKey)!;
    }

    // ALWAYS use lat/lon for API calls, never place names
    const { data, error } = await supabase.functions.invoke('weather-history', {
      body: {
        lat: location.lat,
        lon: location.lon,
        days,
      },
    });

    if (error) throw error;

    const historicalPoints: HistoricalDataPoint[] = (data.historical || []).map((item: any) => ({
      date: item.date,
      aqi: item.aqi || 0,
      temp: item.weather?.temp || 0,
      humidity: item.weather?.humidity || 0,
      pm25: item.components?.pm2_5 || 0,
    }));

    const result: HistoricalData = {
      location, // Use the canonical stored location object
      data: historicalPoints,
      timeRange: `${days}`,
    };

    historyCache.set(cacheKey, result);
    return result;
  }, []);

  const validateLocations = useCallback((): string | null => {
    if (!locationA || !locationB) {
      return 'Please select both locations to compare';
    }

    // Validate both locations are fully resolved with coordinates
    if (typeof locationA.lat !== 'number' || typeof locationA.lon !== 'number') {
      return 'Location A is not properly resolved. Please select a valid location.';
    }

    if (typeof locationB.lat !== 'number' || typeof locationB.lon !== 'number') {
      return 'Location B is not properly resolved. Please select a valid location.';
    }

    // Check if both locations are identical (same coordinates)
    const latDiff = Math.abs(locationA.lat - locationB.lat);
    const lonDiff = Math.abs(locationA.lon - locationB.lon);
    if (latDiff < 0.001 && lonDiff < 0.001) {
      return 'Both locations are the same. Please select different locations to compare.';
    }

    return null;
  }, [locationA, locationB]);

  const compareLocations = useCallback(async () => {
    const validationError = validateLocations();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoadingLive(true);
    setError(null);

    try {
      const [dataA, dataB] = await Promise.all([
        fetchLiveData(locationA!),
        fetchLiveData(locationB!),
      ]);

      setComparisonA(dataA);
      setComparisonB(dataB);
    } catch (err: any) {
      console.error('Comparison error:', err);
      setError(err.message || 'Failed to fetch comparison data. Please try again.');
    } finally {
      setIsLoadingLive(false);
    }
  }, [locationA, locationB, fetchLiveData, validateLocations]);

  const fetchHistoricalComparison = useCallback(async (days: number) => {
    if (!locationA || !locationB) return;

    setIsLoadingHistory(true);

    try {
      const [histA, histB] = await Promise.all([
        fetchHistoricalData(locationA, days),
        fetchHistoricalData(locationB, days),
      ]);

      setHistoricalA(histA);
      setHistoricalB(histB);
      setTimeRange(days.toString() as '7' | '30' | '90');
    } catch (err: any) {
      console.error('Historical fetch error:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [locationA, locationB, fetchHistoricalData]);

  const getInsights = useCallback(() => {
    if (!comparisonA || !comparisonB) return [];

    const insights: string[] = [];
    // Use full formatted location names for clarity
    const nameA = formatLocationDisplay(comparisonA.location);
    const nameB = formatLocationDisplay(comparisonB.location);

    // AQI comparison
    if (comparisonA.aqi.aqi < comparisonB.aqi.aqi) {
      insights.push(`${nameA} has better air quality (AQI ${comparisonA.aqi.aqi}) compared to ${nameB} (AQI ${comparisonB.aqi.aqi}).`);
    } else if (comparisonA.aqi.aqi > comparisonB.aqi.aqi) {
      insights.push(`${nameB} has better air quality (AQI ${comparisonB.aqi.aqi}) compared to ${nameA} (AQI ${comparisonA.aqi.aqi}).`);
    } else {
      insights.push(`Both locations have similar air quality (AQI ${comparisonA.aqi.aqi}).`);
    }

    // Temperature comparison
    const tempDiff = Math.abs(comparisonA.weather.temp - comparisonB.weather.temp);
    if (tempDiff > 5) {
      const warmer = comparisonA.weather.temp > comparisonB.weather.temp ? nameA : nameB;
      insights.push(`${warmer} is significantly warmer with a temperature difference of ${tempDiff.toFixed(1)}°C.`);
    }

    // PM2.5 health insight
    const pm25A = comparisonA.aqi.pm25;
    const pm25B = comparisonB.aqi.pm25;
    if (pm25A > 35 || pm25B > 35) {
      const unhealthy = pm25A > pm25B ? nameA : nameB;
      insights.push(`${unhealthy} has elevated PM2.5 levels that may affect sensitive groups.`);
    }

    // Humidity comparison
    if (comparisonA.weather.humidity > 80 || comparisonB.weather.humidity > 80) {
      const humid = comparisonA.weather.humidity > comparisonB.weather.humidity ? nameA : nameB;
      insights.push(`${humid} has high humidity which may feel uncomfortable.`);
    }

    return insights;
  }, [comparisonA, comparisonB]);

  const getHistoricalInsights = useCallback(() => {
    if (!historicalA || !historicalB || historicalA.data.length < 2 || historicalB.data.length < 2) {
      return [];
    }

    const insights: string[] = [];
    // Use full formatted location names for clarity
    const nameA = formatLocationDisplay(historicalA.location);
    const nameB = formatLocationDisplay(historicalB.location);

    // Calculate average AQI
    const avgAqiA = historicalA.data.reduce((sum, d) => sum + d.aqi, 0) / historicalA.data.length;
    const avgAqiB = historicalB.data.reduce((sum, d) => sum + d.aqi, 0) / historicalB.data.length;

    if (avgAqiA < avgAqiB) {
      insights.push(`Over the past ${timeRange} days, ${nameA} had better average air quality (${avgAqiA.toFixed(1)}) than ${nameB} (${avgAqiB.toFixed(1)}).`);
    } else if (avgAqiA > avgAqiB) {
      insights.push(`Over the past ${timeRange} days, ${nameB} had better average air quality (${avgAqiB.toFixed(1)}) than ${nameA} (${avgAqiA.toFixed(1)}).`);
    }

    // Trend analysis
    const trendA = historicalA.data[historicalA.data.length - 1].aqi - historicalA.data[0].aqi;
    const trendB = historicalB.data[historicalB.data.length - 1].aqi - historicalB.data[0].aqi;

    if (trendA > 0) {
      insights.push(`${nameA} shows worsening air quality trend over this period.`);
    } else if (trendA < 0) {
      insights.push(`${nameA} shows improving air quality trend over this period.`);
    }

    if (trendB > 0) {
      insights.push(`${nameB} shows worsening air quality trend over this period.`);
    } else if (trendB < 0) {
      insights.push(`${nameB} shows improving air quality trend over this period.`);
    }

    return insights;
  }, [historicalA, historicalB, timeRange]);

  return {
    locationA,
    locationB,
    setLocationA,
    setLocationB,
    comparisonA,
    comparisonB,
    historicalA,
    historicalB,
    isLoadingLive,
    isLoadingHistory,
    error,
    timeRange,
    searchLocations,
    debouncedSearch,
    compareLocations,
    fetchHistoricalComparison,
    getInsights,
    getHistoricalInsights,
    formatLocationDisplay,
  };
};
