import { requireUser, unauthorized } from "../_shared/auth.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const AQI_CATEGORIES = [
  { range: [0, 50], label: 'Good', color: '#00e400' },
  { range: [51, 100], label: 'Moderate', color: '#ffff00' },
  { range: [101, 150], label: 'Unhealthy for Sensitive Groups', color: '#ff7e00' },
  { range: [151, 200], label: 'Unhealthy', color: '#ff0000' },
  { range: [201, 300], label: 'Very Unhealthy', color: '#8f3f97' },
  { range: [301, 500], label: 'Hazardous', color: '#7e0023' }
];

function getAQIInfo(aqiValue: number) {
  for (const cat of AQI_CATEGORIES) {
    if (aqiValue >= cat.range[0] && aqiValue <= cat.range[1]) {
      return { category: cat.label, color: cat.color };
    }
  }
  return { category: 'Hazardous', color: '#7e0023' };
}

async function geocodeCity(city: string, apiKey: string) {
  const response = await fetch(
    `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${apiKey}`
  );
  const data = await response.json();
  if (data[0]) {
    return { lat: data[0].lat, lon: data[0].lon, name: data[0].name, country: data[0].country };
  }
  throw new Error('City not found');
}

async function fetchForecastData(lat: number, lon: number, apiKey: string, days: number = 5) {
  // Fetch 5-day forecast (OpenWeather free tier provides 5 days)
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&cnt=${days * 8}`;
  const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}`;
  
  const [forecastResponse, aqiResponse] = await Promise.all([
    fetch(forecastUrl),
    fetch(aqiUrl)
  ]);

  if (!forecastResponse.ok) {
    throw new Error('Failed to fetch forecast data');
  }

  const forecast = await forecastResponse.json();
  const aqi = aqiResponse.ok ? await aqiResponse.json() : null;

  // Group forecast by day and get daily averages
  const dailyForecasts = groupByDay(forecast.list, aqi?.list || []);

  return {
    city: forecast.city,
    dailyForecasts: dailyForecasts.slice(0, days)
  };
}

function groupByDay(forecastList: any[], aqiList: any[]) {
  const dailyData: { [key: string]: any } = {};

  forecastList.forEach((item: any) => {
    const date = new Date(item.dt * 1000);
    const dateKey = date.toISOString().split('T')[0];

    if (!dailyData[dateKey]) {
      dailyData[dateKey] = {
        date: dateKey,
        temps: [],
        conditions: [],
        humidity: [],
        wind: [],
        pressure: [],
        icons: [],
        descriptions: [],
        dt: item.dt
      };
    }

    dailyData[dateKey].temps.push(item.main.temp);
    dailyData[dateKey].humidity.push(item.main.humidity);
    dailyData[dateKey].wind.push(item.wind.speed);
    dailyData[dateKey].pressure.push(item.main.pressure);
    dailyData[dateKey].icons.push(item.weather[0].icon);
    dailyData[dateKey].descriptions.push(item.weather[0].description);
  });

  // Find AQI for each day
  const result = Object.keys(dailyData).map(dateKey => {
    const day = dailyData[dateKey];
    
    // Get most common weather icon and description
    const iconCounts: { [key: string]: number } = {};
    day.icons.forEach((icon: string) => {
      iconCounts[icon] = (iconCounts[icon] || 0) + 1;
    });
    const mostCommonIcon = Object.keys(iconCounts).reduce((a, b) => 
      iconCounts[a] > iconCounts[b] ? a : b
    );
    
    const descCounts: { [key: string]: number } = {};
    day.descriptions.forEach((desc: string) => {
      descCounts[desc] = (descCounts[desc] || 0) + 1;
    });
    const mostCommonDesc = Object.keys(descCounts).reduce((a, b) => 
      descCounts[a] > descCounts[b] ? a : b
    );

    // Calculate averages
    const avgTemp = day.temps.reduce((a: number, b: number) => a + b, 0) / day.temps.length;
    const minTemp = Math.min(...day.temps);
    const maxTemp = Math.max(...day.temps);
    const avgHumidity = day.humidity.reduce((a: number, b: number) => a + b, 0) / day.humidity.length;
    const avgWind = day.wind.reduce((a: number, b: number) => a + b, 0) / day.wind.length;
    const avgPressure = day.pressure.reduce((a: number, b: number) => a + b, 0) / day.pressure.length;

    // Find closest AQI reading
    let aqiData = null;
    if (aqiList.length > 0) {
      const dayTimestamp = new Date(dateKey).getTime() / 1000;
      const closestAQI = aqiList.reduce((prev, curr) => 
        Math.abs(curr.dt - dayTimestamp) < Math.abs(prev.dt - dayTimestamp) ? curr : prev
      );
      
      if (closestAQI && closestAQI.main) {
        const aqiValue = closestAQI.main.aqi * 50; // Convert to US EPA standard
        const aqiInfo = getAQIInfo(aqiValue);
        aqiData = {
          value: Math.round(aqiValue),
          category: aqiInfo.category,
          color: aqiInfo.color,
          components: closestAQI.components
        };
      }
    }

    return {
      date: dateKey,
      dayName: new Date(dateKey).toLocaleDateString('en-US', { weekday: 'long' }),
      temp: Math.round(avgTemp),
      minTemp: Math.round(minTemp),
      maxTemp: Math.round(maxTemp),
      humidity: Math.round(avgHumidity),
      wind: Math.round(avgWind * 10) / 10,
      pressure: Math.round(avgPressure),
      icon: mostCommonIcon,
      description: mostCommonDesc,
      aqi: aqiData
    };
  });

  return result.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Require a signed-in caller — these lookups use the paid weather API key.
  const _auth = await requireUser(req);
  if (!_auth) return unauthorized();

  try {
    const body = await req.json();
    const city = typeof body?.city === 'string' ? body.city.trim() : '';
    const days = Number.isInteger(body?.days) ? Math.max(1, Math.min(body.days, 5)) : 5;
    if (!city || city.length > 100 || !/^[\p{L}\p{M}\s,.'-]+$/u.test(city)) {
      return new Response(JSON.stringify({ error: 'Invalid city name' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    
    const API_KEY = Deno.env.get('OPENWEATHER_API_KEY');
    if (!API_KEY) {
      throw new Error('OpenWeather API key is not configured');
    }

    
    const location = await geocodeCity(city, API_KEY);
    const forecastData = await fetchForecastData(location.lat, location.lon, API_KEY, Math.min(days, 5));

    return new Response(
      JSON.stringify({
        location: {
          name: location.name,
          country: location.country,
          lat: location.lat,
          lon: location.lon
        },
        forecast: forecastData.dailyForecasts
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in weather-forecast:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
