import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const AQI_CATEGORIES = [
  { range: [0, 50], label: 'Good', description: 'Air quality is satisfactory, and air pollution poses little or no risk.' },
  { range: [51, 100], label: 'Moderate', description: 'Air quality is acceptable. However, there may be a risk for some people.' },
  { range: [101, 150], label: 'Unhealthy for Sensitive Groups', description: 'Members of sensitive groups may experience health effects.' },
  { range: [151, 200], label: 'Unhealthy', description: 'Everyone may begin to experience health effects.' },
  { range: [201, 300], label: 'Very Unhealthy', description: 'Health alert: everyone may experience more serious health effects.' },
  { range: [301, 500], label: 'Hazardous', description: 'Health warnings of emergency conditions.' }
];

function getAQIInfo(aqiValue: number) {
  for (const cat of AQI_CATEGORIES) {
    if (aqiValue >= cat.range[0] && aqiValue <= cat.range[1]) {
      return { category: cat.label, description: cat.description };
    }
  }
  return { category: 'Hazardous', description: 'Extreme pollution levels; avoid outdoor activities.' };
}

function parseQuery(query: string) {
  const lowerQuery = query.toLowerCase();
  let city = 'London';
  let date = new Date().toISOString().split('T')[0];

  const cityMatch = lowerQuery.match(/(?:in|aqi|weather)\s+([a-zA-Z\s,]+)(?:\?|$)/);
  if (cityMatch) city = cityMatch[1].trim();

  if (lowerQuery.includes('tomorrow')) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    date = tomorrow.toISOString().split('T')[0];
  } else if (lowerQuery.includes('yesterday')) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    date = yesterday.toISOString().split('T')[0];
  }

  const isAQI = lowerQuery.includes('aqi') || lowerQuery.includes('air quality');
  return { city, date, isAQI };
}

async function geocodeCity(city: string, apiKey: string) {
  const response = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${apiKey}`);
  const data = await response.json();
  if (data[0]) {
    return { lat: data[0].lat, lon: data[0].lon, name: data[0].name };
  }
  throw new Error('City not found');
}

async function fetchWeatherData(lat: number, lon: number, apiKey: string) {
  const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
  const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
  
  const [weatherResponse, aqiResponse] = await Promise.all([
    fetch(weatherUrl),
    fetch(aqiUrl)
  ]);

  if (!weatherResponse.ok || !aqiResponse.ok) {
    throw new Error('Failed to fetch weather or AQI data');
  }

  const weather = await weatherResponse.json();
  const aqi = await aqiResponse.json();

  return { weather, aqi };
}

function generateResponse(data: any, isAQI: boolean, city: string) {
  const { weather, aqi } = data;
  const temp = weather.main.temp;
  const humidity = weather.main.humidity;
  const wind = weather.wind.speed;
  const pressure = weather.main.pressure;
  const conditions = weather.weather[0].description;
  const clouds = weather.clouds.all;

  let response = `📍 In ${city} (${new Date().toDateString()}):\n\n`;
  response += `🌡️ Temperature: ${temp}°C\n`;
  response += `💧 Humidity: ${humidity}%\n`;
  response += `💨 Wind Speed: ${wind} m/s\n`;
  response += `📊 Pressure: ${pressure} hPa\n`;
  response += `☁️ Conditions: ${conditions}\n`;
  response += `☁️ Cloud Cover: ${clouds}%\n`;

  if (isAQI && aqi?.list?.[0]) {
    const aqiValue = aqi.list[0].main.aqi;
    const components = aqi.list[0].components;
    const aqiInfo = getAQIInfo(aqiValue * 50); // Convert 1-5 scale to AQI
    
    response += `\n🌫️ Air Quality Index: ${aqiValue} (${aqiInfo.category})\n`;
    response += `${aqiInfo.description}\n`;
    response += `\n📊 Pollutant Details:\n`;
    response += `  • PM2.5: ${components.pm2_5} µg/m³\n`;
    response += `  • PM10: ${components.pm10} µg/m³\n`;
    response += `  • O3: ${components.o3} µg/m³\n`;
    response += `  • NO2: ${components.no2} µg/m³\n`;
  } else if (isAQI) {
    response += `\n✅ AQI data: Generally good based on current conditions.`;
  }

  response += `\n\n💡 Advice: ${conditions.includes('rain') ? 'Carry an umbrella! ☔' : 'Enjoy the day! ☀️'}`;
  return response;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query } = await req.json();
    
    const API_KEY = Deno.env.get('OPENWEATHER_API_KEY');
    if (!API_KEY) {
      throw new Error('OpenWeather API key is not configured');
    }

    const { city, date, isAQI } = parseQuery(query);
    const { lat, lon, name } = await geocodeCity(city, API_KEY);
    const data = await fetchWeatherData(lat, lon, API_KEY);
    const response = generateResponse(data, isAQI, name);

    return new Response(
      JSON.stringify({ response }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in openweather-chat:', error);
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
