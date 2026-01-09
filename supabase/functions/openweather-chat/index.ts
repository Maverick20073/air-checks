import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function geocodeCity(city: string, apiKey: string) {
  const response = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${apiKey}`);
  const data = await response.json();
  if (data[0]) {
    return { lat: data[0].lat, lon: data[0].lon, name: data[0].name, country: data[0].country };
  }
  return null;
}

async function fetchWeatherData(lat: number, lon: number, apiKey: string) {
  const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
  const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
  
  const [weatherResponse, aqiResponse] = await Promise.all([
    fetch(weatherUrl),
    fetch(aqiUrl)
  ]);

  const weather = weatherResponse.ok ? await weatherResponse.json() : null;
  const aqi = aqiResponse.ok ? await aqiResponse.json() : null;

  return { weather, aqi };
}

function extractCityFromQuery(query: string): string | null {
  const lowerQuery = query.toLowerCase();
  
  // Common patterns to extract city names
  const patterns = [
    /(?:weather|aqi|air quality|temperature|forecast)\s+(?:in|for|at)\s+([a-zA-Z\s]+?)(?:\?|$|today|tomorrow|now)/i,
    /(?:in|for|at)\s+([a-zA-Z\s]+?)(?:\s+(?:weather|aqi|temperature|forecast)|$|\?)/i,
    /(?:how(?:'s| is) (?:the )?(?:weather|aqi|air))\s+(?:in|at)\s+([a-zA-Z\s]+)/i,
  ];
  
  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  
  return null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query } = await req.json();
    
    const OPENWEATHER_API_KEY = Deno.env.get('OPENWEATHER_API_KEY');
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Try to extract city and fetch weather data if a city is mentioned
    let weatherContext = '';
    const extractedCity = extractCityFromQuery(query);
    
    if (extractedCity && OPENWEATHER_API_KEY) {
      try {
        const geoData = await geocodeCity(extractedCity, OPENWEATHER_API_KEY);
        if (geoData) {
          const { weather, aqi } = await fetchWeatherData(geoData.lat, geoData.lon, OPENWEATHER_API_KEY);
          
          if (weather) {
            weatherContext = `\n\nCurrent weather data for ${geoData.name}, ${geoData.country}:
- Temperature: ${weather.main.temp}°C (feels like ${weather.main.feels_like}°C)
- Conditions: ${weather.weather[0].description}
- Humidity: ${weather.main.humidity}%
- Wind: ${weather.wind.speed} m/s
- Pressure: ${weather.main.pressure} hPa
- Visibility: ${weather.visibility ? (weather.visibility / 1000).toFixed(1) + ' km' : 'N/A'}`;
          }
          
          if (aqi?.list?.[0]) {
            const aqiData = aqi.list[0];
            const aqiLevel = aqiData.main.aqi;
            const aqiLabels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
            weatherContext += `\n\nAir Quality Index: ${aqiLevel} (${aqiLabels[aqiLevel - 1] || 'Unknown'})
- PM2.5: ${aqiData.components.pm2_5} µg/m³
- PM10: ${aqiData.components.pm10} µg/m³
- O3 (Ozone): ${aqiData.components.o3} µg/m³
- NO2: ${aqiData.components.no2} µg/m³
- CO: ${aqiData.components.co} µg/m³`;
          }
        }
      } catch (e) {
        console.log('Could not fetch weather data:', e);
      }
    }

    // Build the AI prompt with context
    const systemPrompt = `You are a friendly and knowledgeable AI assistant specialized in weather, air quality (AQI), and environmental health. You help users understand:
- Current weather conditions and forecasts
- Air Quality Index (AQI) readings and what they mean for health
- How weather and pollution affect outdoor activities, health, and daily life
- Climate and environmental topics

Guidelines:
- Be conversational, helpful, and concise
- Use emojis sparingly to make responses engaging (🌤️ ☀️ 🌧️ 💨 🌫️)
- If weather/AQI data is provided, use it to give specific, accurate answers
- If no specific location is mentioned, you can ask which city they want to know about
- Provide health recommendations when discussing poor air quality
- Keep responses focused and avoid unnecessary filler

${weatherContext ? `You have access to the following real-time data:${weatherContext}` : 'No specific weather data was requested. Answer based on your general knowledge or ask which city the user wants information about.'}`;

    // Call Lovable AI Gateway
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query }
        ],
        max_tokens: 1000,
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits depleted. Please add credits to continue.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await aiResponse.text();
      console.error('AI Gateway error:', aiResponse.status, errorText);
      throw new Error('Failed to get AI response');
    }

    const aiData = await aiResponse.json();
    const response = aiData.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';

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
