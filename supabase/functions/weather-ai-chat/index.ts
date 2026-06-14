import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limiting: 20 requests per hour per IP
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 20;
const RATE_WINDOW = 60 * 60 * 1000; // 1 hour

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
    const { weatherData, aqiData, userQuery } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      console.error('LOVABLE_API_KEY is not configured');
      throw new Error('AI service is not configured');
    }

    // Validate input data
    if (!weatherData || !aqiData) {
      throw new Error('Missing weather or AQI data');
    }

    // Prepare the user query with context
    const contextMessage = `You are an expert weather and air quality assistant. Analyze the following data and respond to the user's question:

Weather Data:
- Location: ${weatherData.weather?.name || 'Unknown'}
- Conditions: ${weatherData.weather?.weather?.[0]?.description || 'N/A'}
- Temperature: ${weatherData.weather?.main?.temp || 'N/A'}°C
- Humidity: ${weatherData.weather?.main?.humidity || 'N/A'}%
- Wind Speed: ${weatherData.weather?.wind?.speed || 'N/A'} m/s
- Pressure: ${weatherData.weather?.main?.pressure || 'N/A'} hPa

Air Quality Data:
- AQI Level: ${aqiData.aqi?.list?.[0]?.main?.aqi || 'N/A'}
- PM2.5: ${aqiData.aqi?.list?.[0]?.components?.pm2_5 || 'N/A'} µg/m³
- PM10: ${aqiData.aqi?.list?.[0]?.components?.pm10 || 'N/A'} µg/m³
- O3: ${aqiData.aqi?.list?.[0]?.components?.o3 || 'N/A'} µg/m³
- NO2: ${aqiData.aqi?.list?.[0]?.components?.no2 || 'N/A'} µg/m³
- CO: ${aqiData.aqi?.list?.[0]?.components?.co || 'N/A'} µg/m³

User Question: ${userQuery || 'Provide a general weather and air quality summary with health recommendations.'}

Please provide a clear, professional analysis with health recommendations based on the current conditions.`;

    console.log('Calling Lovable AI gateway...');
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'user', content: contextMessage }
        ],
        max_tokens: 1000
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again in a moment.');
      } else if (response.status === 402) {
        throw new Error('AI service requires payment. Please contact support.');
      } else {
        throw new Error(`AI service error: ${response.status}`);
      }
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error('Invalid AI response structure:', data);
      throw new Error('Invalid response from AI service');
    }
    
    const aiResponse = data.choices[0].message.content;
    
    if (!aiResponse) {
      throw new Error('Empty response from AI service');
    }

    console.log('AI response generated successfully');
    return new Response(
      JSON.stringify({ response: aiResponse }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in weather-ai-chat:', error);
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
