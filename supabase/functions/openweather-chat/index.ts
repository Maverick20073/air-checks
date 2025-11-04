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
  const lowerQuery = query.toLowerCase().replace(/[.,!?;:]/g, '');
  const words = lowerQuery.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  let city = 'London';
  let date = new Date().toISOString().split('T')[0];

  const cityMatch = lowerQuery.match(/(?:in|aqi|weather)\s+([a-zA-Z\s,]+?)(?:\s+(tomorrow|yesterday|today)|$|\?)/i);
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
  const isExplain = lowerQuery.includes('explain') || lowerQuery.includes('what is') || 
                     lowerQuery.includes('components') || lowerQuery.includes('how') || 
                     lowerQuery.includes('why');

  let responseTier: 'short' | 'medium' | 'long' = 'medium';
  if (lowerQuery.startsWith('short:')) {
    responseTier = 'short';
    query = query.substring(6).trim();
  } else if (lowerQuery.startsWith('medium:')) {
    responseTier = 'medium';
    query = query.substring(7).trim();
  } else if (lowerQuery.startsWith('long:')) {
    responseTier = 'long';
    query = query.substring(5).trim();
  } else {
    if (wordCount <= 4 && !isExplain) responseTier = 'short';
    else if (wordCount > 10 || isExplain) responseTier = 'long';
    else responseTier = 'medium';
  }

  return { city, date, isAQI, isExplain, responseTier, originalQuery: query };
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

function generateTieredResponse(data: any, isAQI: boolean, isExplain: boolean, city: string, tier: 'short' | 'medium' | 'long') {
  const { weather, aqi } = data;
  const temp = weather.main.temp;
  const humidity = weather.main.humidity;
  const wind = weather.wind.speed;
  const pressure = weather.main.pressure;
  const conditions = weather.weather[0].description;
  const clouds = weather.clouds.all;
  const windDir = weather.wind.deg ? getWindDirection(weather.wind.deg) : 'variable';

  let response = `📍 In ${city} on ${new Date().toDateString()}:`;

  if (tier === 'short') {
    // 1-2 sentences, core facts
    if (isExplain) {
      response = isAQI 
        ? '🌫️ AQI measures air pollution levels from 0-500; good is under 50. Higher values indicate more harmful pollution.'
        : '🌤️ Weather is the short-term state of the atmosphere, like temperature and precipitation today.';
    } else if (isAQI && aqi?.list?.[0]) {
      const aqiValue = aqi.list[0].main.aqi * 50;
      const aqiInfo = getAQIInfo(aqiValue);
      response = `🌫️ AQI: ${aqiValue.toFixed(0)} (${aqiInfo.category}). ${aqiInfo.description.split('.')[0]}.`;
    } else {
      response = `🌤️ ${conditions}, ${temp}°C with ${humidity}% humidity.`;
    }
  } else if (tier === 'medium') {
    // Bullet points, key details
    response += '\n\n🌡️ Temperature: ' + temp.toFixed(1) + '°C\n';
    response += '☁️ Conditions: ' + conditions + '\n';
    response += '💧 Humidity: ' + humidity + '%\n';
    
    if (isAQI && aqi?.list?.[0]) {
      const aqiValue = aqi.list[0].main.aqi * 50;
      const components = aqi.list[0].components;
      const aqiInfo = getAQIInfo(aqiValue);
      response += '\n🌫️ AQI: ' + aqiValue.toFixed(0) + ' (' + aqiInfo.category + ')\n';
      response += '  ' + aqiInfo.description.split('.')[0] + '.\n';
      response += '\n📊 Key Pollutants:\n';
      response += '  • PM2.5: ' + components.pm2_5.toFixed(1) + ' µg/m³\n';
      response += '  • PM10: ' + components.pm10.toFixed(1) + ' µg/m³\n';
    } else {
      response += '💨 Wind: ' + wind.toFixed(1) + ' m/s from ' + windDir + '\n';
      response += '📊 Pressure: ' + pressure + ' hPa';
    }
  } else { // long
    // Full breakdown with explanations
    response += '\n\n📋 **Detailed Weather Analysis:**\n\n';
    response += '1. 🌡️ **Temperature**: ' + temp.toFixed(1) + '°C\n';
    response += '   Influenced by solar radiation and cloud cover.\n\n';
    
    response += '2. 💧 **Humidity**: ' + humidity + '%\n';
    response += '   Air feels ' + (humidity > 70 ? 'muggy and heavy' : humidity > 40 ? 'comfortable' : 'dry') + '.\n\n';
    
    response += '3. 🌧️ **Precipitation**: ' + (conditions.includes('rain') ? 'Rain expected' : 'None anticipated') + '\n';
    response += '   Current conditions: ' + conditions + '.\n\n';
    
    response += '4. 💨 **Wind**: ' + wind.toFixed(1) + ' m/s from ' + windDir + '\n';
    response += '   ' + (wind > 10 ? 'Strong winds expected' : wind > 5 ? 'Moderate breeze' : 'Light winds') + '.\n\n';
    
    response += '5. 📊 **Pressure**: ' + pressure + ' hPa\n';
    response += '   ' + (pressure > 1013 ? 'High (stable weather)' : 'Low (potentially unsettled)') + '.\n\n';
    
    response += '6. ☁️ **Cloud Cover**: ' + clouds + '%\n';
    response += '   Sky is ' + (clouds > 75 ? 'mostly cloudy' : clouds > 25 ? 'partly cloudy' : 'mostly clear') + '.\n\n';
    
    response += '7. 👁️ **Visibility**: ' + (weather.visibility ? (weather.visibility / 1000).toFixed(1) + ' km' : 'Good') + '\n\n';

    if (isAQI && aqi?.list?.[0]) {
      const aqiValue = aqi.list[0].main.aqi * 50;
      const components = aqi.list[0].components;
      const aqiInfo = getAQIInfo(aqiValue);
      
      response += '🌫️ **Air Quality Details:**\n';
      response += 'AQI: ' + aqiValue.toFixed(0) + ' (' + aqiInfo.category + ')\n';
      response += aqiInfo.description + '\n\n';
      response += '📊 **Pollutant Breakdown:**\n';
      response += '  • PM2.5: ' + components.pm2_5.toFixed(1) + ' µg/m³ (fine particles)\n';
      response += '  • PM10: ' + components.pm10.toFixed(1) + ' µg/m³ (coarse particles)\n';
      response += '  • O3: ' + components.o3.toFixed(1) + ' µg/m³ (ozone)\n';
      response += '  • NO2: ' + components.no2.toFixed(1) + ' µg/m³ (nitrogen dioxide)\n';
      response += '  • CO: ' + components.co.toFixed(1) + ' µg/m³ (carbon monoxide)\n\n';
    }

    response += '🎓 **Weather vs Climate:**\n';
    response += 'Weather is short-term atmospheric conditions (today\'s forecast).\n';
    response += 'Climate is long-term averages and patterns (seasonal norms).\n\n';
    
    response += '💡 **Recommendations:**\n';
    if (conditions.includes('rain')) {
      response += '☔ Umbrella needed. Stay dry!\n';
    } else if (temp > 30) {
      response += '🌞 Hot day ahead. Stay hydrated and use sun protection.\n';
    } else if (temp < 5) {
      response += '🧥 Cold weather. Dress warmly!\n';
    } else {
      response += '✨ Nice conditions. Enjoy your day!\n';
    }

    if (isAQI && aqi?.list?.[0]) {
      const aqiValue = aqi.list[0].main.aqi * 50;
      if (aqiValue > 150) {
        response += '😷 High pollution. Sensitive groups should limit outdoor activities.\n';
      } else if (aqiValue > 100) {
        response += '⚠️ Moderate pollution. Sensitive individuals may be affected.\n';
      }
    }

    if (isExplain) {
      response = '👨‍🏫 **Expert Explanation:**\n\nWeather represents the atmosphere\'s current state at a specific location and time.\n\n' + response;
    }
  }

  return { response, tier };
}

function getWindDirection(degrees: number): string {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(degrees / 22.5) % 16;
  return directions[index];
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

    const { city, date, isAQI, isExplain, responseTier } = parseQuery(query);
    console.log('Parsed query:', { city, isAQI, isExplain, responseTier });
    
    const { lat, lon, name } = await geocodeCity(city, API_KEY);
    const data = await fetchWeatherData(lat, lon, API_KEY);
    const { response, tier } = generateTieredResponse(data, isAQI, isExplain, name, responseTier);

    return new Response(
      JSON.stringify({ response, tier }),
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
