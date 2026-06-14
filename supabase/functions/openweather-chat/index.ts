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
    const { query, messages: conversationHistory } = await req.json();
    
    const OPENWEATHER_API_KEY = Deno.env.get('OPENWEATHER_API_KEY');
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Get the latest user message (either from query or last message in history)
    const latestQuery = query || (conversationHistory?.length > 0 
      ? conversationHistory[conversationHistory.length - 1]?.content 
      : '');

    // Try to extract city and fetch weather data if a city is mentioned
    let weatherContext = '';
    const extractedCity = extractCityFromQuery(latestQuery);
    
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

    // Build the AI prompt with context - now supports general knowledge too
    const systemPrompt = `You are a smart and friendly AI assistant integrated into a weather monitoring website. You can answer weather-related questions AND general knowledge questions. You should remember conversation context and continue topics naturally.

Your primary expertise includes:
- Current weather conditions and forecasts
- Air Quality Index (AQI) readings and what they mean for health
- How weather and pollution affect outdoor activities, health, and daily life
- Climate and environmental topics

But you can also help with:
- General knowledge questions
- Explanations and learning
- Calculations and conversions
- Creative tasks and brainstorming
- Any other questions the user might have

Guidelines:
- Be conversational, helpful, and concise
- Remember and reference previous messages in the conversation
- Use emojis sparingly to make responses engaging (🌤️ ☀️ 🌧️ 💨 🌫️ 💡 ✨)
- If weather/AQI data is provided, use it to give specific, accurate answers
- If the user asks about weather without specifying a location, ask which city they want to know about
- Provide health recommendations when discussing poor air quality
- Keep responses focused and avoid unnecessary filler
- Be natural and personable

${weatherContext ? `You have access to the following real-time data:${weatherContext}` : ''}`;

    // Build messages array with conversation history
    const aiMessages: Array<{ role: string; content: string }> = [
      { role: 'system', content: systemPrompt }
    ];

    // Add conversation history if provided
    if (conversationHistory && Array.isArray(conversationHistory)) {
      for (const msg of conversationHistory) {
        if (msg.role && msg.content) {
          aiMessages.push({
            role: msg.role === 'ai' ? 'assistant' : msg.role,
            content: msg.content
          });
        }
      }
    } else if (query) {
      // Fallback: just add the single query
      aiMessages.push({ role: 'user', content: query });
    }

    console.log('Sending messages to AI:', aiMessages.length, 'messages');

    // Call Lovable AI Gateway
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: aiMessages,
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
