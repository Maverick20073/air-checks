import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { weatherData, aqiData, userQuery } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const aiPrompt = `You are a professional weather and air quality assistant. Provide a clear, concise, and helpful analysis.

Weather Data:
- Condition: ${weatherData.weather?.main?.description || 'N/A'}
- Temperature: ${weatherData.weather?.main?.temp || 'N/A'}°C
- Humidity: ${weatherData.weather?.main?.humidity || 'N/A'}%
- Wind Speed: ${weatherData.weather?.wind?.speed || 'N/A'} m/s
- Pressure: ${weatherData.weather?.main?.pressure || 'N/A'} hPa
- Location: ${weatherData.weather?.name || 'Unknown'}

Air Quality Index: ${aqiData.aqi?.list?.[0]?.main?.aqi || 'N/A'}
AQI Components: ${JSON.stringify(aqiData.aqi?.list?.[0]?.components || {})}

User Query: ${userQuery || 'Provide a general weather and air quality summary'}

Please provide a professional, easy-to-understand summary that includes health recommendations based on the current conditions.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are a helpful weather and air quality assistant.' },
          { role: 'user', content: aiPrompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;

    return new Response(
      JSON.stringify({ response: aiResponse }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in weather-ai-chat:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
