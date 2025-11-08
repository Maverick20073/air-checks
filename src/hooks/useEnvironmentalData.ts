import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface EnvironmentalData {
  weather: {
    main: {
      temp: number;
      feels_like: number;
      humidity: number;
      pressure: number;
    };
    weather: Array<{
      main: string;
      description: string;
    }>;
    wind: {
      speed: number;
    };
    name: string;
  };
  aqi: {
    list: Array<{
      main: {
        aqi: number;
      };
      components: {
        co: number;
        no: number;
        no2: number;
        o3: number;
        so2: number;
        pm2_5: number;
        pm10: number;
        nh3: number;
      };
    }>;
  };
  nasa: {
    T2M?: Record<string, number>;
    PRECTOTCORR?: Record<string, number>;
    RH2M?: Record<string, number>;
  };
  co2Url: string;
  timestamp: string;
}

export const useEnvironmentalData = (lat: number, lon: number) => {
  const [data, setData] = useState<EnvironmentalData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Calculate date range for NASA data (last 30 days)
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      
      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}${month}${day}`;
      };

      const { data: result, error: functionError } = await supabase.functions.invoke(
        'fetch-environmental-data',
        {
          body: {
            lat,
            lon,
            startDate: formatDate(startDate),
            endDate: formatDate(endDate),
          },
        }
      );

      if (functionError) {
        throw functionError;
      }

      setData(result);
    } catch (err: any) {
      console.error('Error fetching environmental data:', err);
      setError(err.message || 'Failed to fetch environmental data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Refresh data every 5 minutes
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [lat, lon]);

  return { data, isLoading, error, refetch: fetchData };
};
