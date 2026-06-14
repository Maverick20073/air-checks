import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limiting: 20 requests per hour per IP
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 20;
const RATE_WINDOW = 60 * 60 * 1000;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_WINDOW });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

// Extract location from user message with improved patterns
function extractLocation(message: string): { city?: string; country?: string; state?: string } | null {
  const lowerMessage = message.toLowerCase();
  
  // Common patterns for location queries - expanded for better detection
  const patterns = [
    // Direct location mentions
    /(?:weather|air quality|aqi|temperature|pollution|forecast|conditions?|climate)\s+(?:in|for|at|of)\s+([a-zA-Z\s,'-]+?)(?:\?|$|\.|\!|today|tomorrow|now|right now)/i,
    /(?:in|for|at)\s+([a-zA-Z\s,'-]+?)(?:\s+(?:weather|air quality|aqi|temperature|pollution|forecast|conditions?))/i,
    /(?:how(?:'s| is))\s+(?:the\s+)?(?:weather|air|aqi|pollution)\s+(?:in|at|like in)\s+([a-zA-Z\s,'-]+?)(?:\?|$|\.|\!)/i,
    /(?:what(?:'s| is))\s+(?:the\s+)?(?:weather|air quality|aqi|temperature|pollution)\s+(?:in|at|like in|of)\s+([a-zA-Z\s,'-]+?)(?:\?|$|\.|\!)/i,
    /([a-zA-Z\s,'-]+?)\s+(?:weather|air quality|aqi|forecast|pollution|temperature)/i,
    // "Tell me about X" patterns
    /(?:tell me about|show me|get|check)\s+(?:the\s+)?(?:weather|air quality|aqi|pollution)\s+(?:in|for|at|of)\s+([a-zA-Z\s,'-]+?)(?:\?|$|\.|\!)/i,
    // Direct city/country names with context
    /(?:is it|will it|does it)\s+\w+\s+(?:in|at)\s+([a-zA-Z\s,'-]+?)(?:\?|$|\.|\!)/i,
    // Location at end of sentence
    /(?:weather|temperature|pollution|aqi)\s+(?:conditions?\s+)?(?:report\s+)?(?:for|in)\s+([a-zA-Z\s,'-]+?)$/i,
    // Simple "city weather" or "weather city"
    /^([a-zA-Z][a-zA-Z\s,'-]{2,30})\s+(?:weather|aqi|pollution|temperature)$/i,
    /^(?:weather|aqi|pollution|temperature)\s+([a-zA-Z][a-zA-Z\s,'-]{2,30})$/i,
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      let locationStr = match[1].trim();
      // Clean up trailing words that aren't part of location
      locationStr = locationStr.replace(/\s+(today|tomorrow|now|right now|please|thanks)$/i, '').trim();
      
      if (locationStr.length < 2) continue;
      
      const locationParts = locationStr.split(/,\s*/);
      if (locationParts.length >= 2) {
        return { 
          city: locationParts[0].trim(), 
          state: locationParts.length > 2 ? locationParts[1].trim() : undefined,
          country: locationParts[locationParts.length - 1].trim() 
        };
      }
      return { city: locationParts[0].trim() };
    }
  }
  
  return null;
}

// Check if message is asking about weather/AQI
function isWeatherOrAQIQuery(message: string): boolean {
  const keywords = [
    'weather', 'temperature', 'temp', 'forecast', 'rain', 'sunny', 'cloudy', 'snow',
    'air quality', 'aqi', 'pollution', 'pm2.5', 'pm10', 'smog', 'ozone',
    'humidity', 'wind', 'pressure', 'visibility', 'uv', 'heat index',
    'breathe', 'outdoor', 'health', 'mask', 'allergies'
  ];
  
  const lowerMessage = message.toLowerCase();
  return keywords.some(keyword => lowerMessage.includes(keyword));
}

// Fetch weather data from OpenWeatherMap
async function fetchWeatherData(city: string, apiKey: string) {
  try {
    // First get coordinates
    const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${apiKey}`;
    console.log('Fetching geo data for:', city);
    
    const geoResponse = await fetch(geoUrl);
    const geoData = await geoResponse.json();
    
    if (!geoData || geoData.length === 0) {
      console.log('Location not found:', city);
      return null;
    }
    
    const { lat, lon, name, country, state } = geoData[0];
    console.log(`Found location: ${name}, ${state || ''} ${country} at ${lat}, ${lon}`);
    
    // Fetch weather data
    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
    const weatherResponse = await fetch(weatherUrl);
    const weatherData = await weatherResponse.json();
    
    // Fetch AQI data
    const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
    const aqiResponse = await fetch(aqiUrl);
    const aqiData = await aqiResponse.json();
    
    // Fetch 5-day forecast
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&cnt=8`;
    const forecastResponse = await fetch(forecastUrl);
    const forecastData = await forecastResponse.json();
    
    return {
      location: { name, country, state, lat, lon },
      weather: weatherData,
      aqi: aqiData,
      forecast: forecastData
    };
  } catch (error) {
    console.error('Error fetching weather data:', error);
    return null;
  }
}

// Get AQI description
function getAQIDescription(aqi: number): { level: string; description: string; health: string } {
  const levels = [
    { level: 'Good', description: 'Air quality is satisfactory', health: 'Air quality is ideal for most activities.' },
    { level: 'Fair', description: 'Air quality is acceptable', health: 'Sensitive individuals should limit prolonged outdoor exertion.' },
    { level: 'Moderate', description: 'May cause issues for sensitive groups', health: 'People with respiratory issues should reduce outdoor activities.' },
    { level: 'Poor', description: 'Health effects possible for everyone', health: 'Everyone should reduce prolonged outdoor exertion.' },
    { level: 'Very Poor', description: 'Health alert: significant risk', health: 'Avoid outdoor activities. Stay indoors with air filtration.' }
  ];
  return levels[Math.min(aqi - 1, 4)] || levels[0];
}

// Format weather context for AI
function formatWeatherContext(data: any): string {
  const { location, weather, aqi, forecast } = data;
  const aqiIndex = aqi?.list?.[0]?.main?.aqi || 'N/A';
  const aqiInfo = typeof aqiIndex === 'number' ? getAQIDescription(aqiIndex) : null;
  const components = aqi?.list?.[0]?.components || {};
  
  let context = `
📍 LOCATION DATA FOR: ${location.name}${location.state ? `, ${location.state}` : ''}, ${location.country}
Coordinates: ${location.lat.toFixed(4)}°N, ${location.lon.toFixed(4)}°E

🌤️ CURRENT WEATHER:
- Conditions: ${weather.weather?.[0]?.description || 'N/A'} (${weather.weather?.[0]?.main || 'N/A'})
- Temperature: ${weather.main?.temp?.toFixed(1) || 'N/A'}°C (Feels like: ${weather.main?.feels_like?.toFixed(1) || 'N/A'}°C)
- High/Low: ${weather.main?.temp_max?.toFixed(1) || 'N/A'}°C / ${weather.main?.temp_min?.toFixed(1) || 'N/A'}°C
- Humidity: ${weather.main?.humidity || 'N/A'}%
- Wind: ${weather.wind?.speed || 'N/A'} m/s (${((weather.wind?.speed || 0) * 3.6).toFixed(1)} km/h)
- Pressure: ${weather.main?.pressure || 'N/A'} hPa
- Visibility: ${weather.visibility ? (weather.visibility / 1000).toFixed(1) : 'N/A'} km
- Clouds: ${weather.clouds?.all || 0}%

🌬️ AIR QUALITY INDEX (AQI): ${aqiIndex}${aqiInfo ? ` - ${aqiInfo.level}` : ''}
${aqiInfo ? `Status: ${aqiInfo.description}` : ''}
${aqiInfo ? `Health Advisory: ${aqiInfo.health}` : ''}

📊 POLLUTANT LEVELS:
- PM2.5: ${components.pm2_5?.toFixed(1) || 'N/A'} µg/m³
- PM10: ${components.pm10?.toFixed(1) || 'N/A'} µg/m³
- Ozone (O₃): ${components.o3?.toFixed(1) || 'N/A'} µg/m³
- Nitrogen Dioxide (NO₂): ${components.no2?.toFixed(1) || 'N/A'} µg/m³
- Sulfur Dioxide (SO₂): ${components.so2?.toFixed(1) || 'N/A'} µg/m³
- Carbon Monoxide (CO): ${components.co?.toFixed(1) || 'N/A'} µg/m³`;

  // Add forecast if available
  if (forecast?.list && forecast.list.length > 0) {
    context += `\n\n📅 UPCOMING FORECAST:`;
    forecast.list.slice(0, 4).forEach((item: any) => {
      const time = new Date(item.dt * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      context += `\n- ${time}: ${item.main?.temp?.toFixed(1)}°C, ${item.weather?.[0]?.description}`;
    });
  }

  return context;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  // Require authenticated caller — these endpoints consume paid AI/API quotas.
  const _authHeader = req.headers.get("Authorization");
  if (!_authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
  try {
    const { createClient: _createClient } = await import("https://esm.sh/@supabase/supabase-js@2.45.0");
    const _sb = _createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: _u, error: _e } = await _sb.auth.getUser(_authHeader.replace("Bearer ", ""));
    if (_e || !_u?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  } catch {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
  }

  const ip = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
  if (isRateLimited(ip)) {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
      { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { message, browsing = true } = await req.json();
    console.log('Received message:', message, 'Browsing enabled:', browsing);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const OPENWEATHER_API_KEY = Deno.env.get('OPENWEATHER_API_KEY') || Deno.env.get('OPENWEATHERMAP_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    let weatherContext = '';
    let systemPrompt = `You are an expert environmental and weather AI assistant. You provide accurate, helpful information about weather conditions, air quality, health recommendations, and environmental data for any location worldwide.

When providing weather/AQI information:
- Be conversational but informative
- Include health recommendations based on conditions
- Suggest appropriate activities or precautions
- Use emojis to make responses visually appealing
- If data is unavailable, explain why and offer alternatives`;

    // Check if this is a weather/AQI query and try to extract location
    if (isWeatherOrAQIQuery(message)) {
      const location = extractLocation(message);
      
      if (location && location.city && OPENWEATHER_API_KEY) {
        console.log('Detected weather query for location:', location);
        
        const searchCity = location.state 
          ? `${location.city}, ${location.state}, ${location.country || ''}`
          : location.country 
            ? `${location.city}, ${location.country}`
            : location.city;
            
        const weatherData = await fetchWeatherData(searchCity, OPENWEATHER_API_KEY);
        
        if (weatherData) {
          weatherContext = formatWeatherContext(weatherData);
          console.log('Weather data fetched successfully');
          
          systemPrompt = `You are an expert environmental and weather AI assistant. You have access to real-time weather and air quality data.

REAL-TIME DATA:
${weatherContext}

INSTRUCTIONS:
- Use the real-time data above to answer the user's question
- Be conversational, friendly, and helpful
- Include specific numbers and data from the provided information
- Provide health recommendations based on current AQI levels
- Suggest appropriate outdoor activities based on conditions
- Use emojis to make your response engaging
- If asked about forecasts, use the upcoming forecast data
- Compare conditions to typical/comfortable ranges when relevant`;
        }
      } else if (!OPENWEATHER_API_KEY) {
        console.log('OpenWeather API key not configured');
      }
    }

    // Perform web search if browsing is enabled and no weather data
    if (browsing && !weatherContext) {
      console.log('Performing web search for:', message);
      try {
        const searchQuery = encodeURIComponent(message);
        const searchResponse = await fetch(`https://api.duckduckgo.com/?q=${searchQuery}&format=json`);
        const searchData = await searchResponse.json();
        
        let webInfo = "";
        if (searchData.AbstractText) {
          webInfo = searchData.AbstractText;
        } else if (searchData.RelatedTopics && searchData.RelatedTopics.length > 0) {
          const topics = searchData.RelatedTopics.slice(0, 3);
          for (const topic of topics) {
            if (topic.Text) {
              webInfo += topic.Text + " ";
            }
          }
        }
        
        if (webInfo) {
          console.log('Web search result found');
          systemPrompt += `\n\nADDITIONAL WEB CONTEXT:\n${webInfo.trim()}`;
        }
      } catch (searchError) {
        console.error('Web search failed:', searchError);
      }
    }

    // Call Lovable AI
    console.log('Calling Lovable AI gateway...');
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: 2000
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI gateway error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Payment required. Please add credits to your workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error('AI gateway error');
    }

    const aiData = await aiResponse.json();
    const reply = aiData.choices[0].message.content;
    
    console.log('AI response generated successfully');

    return new Response(
      JSON.stringify({ reply }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in gpt-assistant function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});