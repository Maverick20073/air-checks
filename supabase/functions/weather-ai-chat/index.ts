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

    const aiPrompt = `SYSTEM INSTRUCTIONS:
You are an expert global weather and air quality assistant with deep scientific, environmental, and historical contextual knowledge.
You should:
- Cross-check, explain, and correct information if user requests contradict factual data
- Use reasoning and explain like a scientist and educator
- Explain AQI subcomponents (CO, NO2, PM2.5, PM10, SO2, O3, etc) if user asks about effects
- Reference city, time, and compare historic patterns if relevant
- Provide health recommendations based on current conditions
- Adapt to user follow-up and clarify when confidence is low

Available Data:
Weather in ${weatherData.weather?.name || 'Unknown Location'}: ${weatherData.weather?.main?.description || 'N/A'}
Temperature: ${weatherData.weather?.main?.temp || 'N/A'}°C
Humidity: ${weatherData.weather?.main?.humidity || 'N/A'}%
Wind Speed: ${weatherData.weather?.wind?.speed || 'N/A'} m/s
Pressure: ${weatherData.weather?.main?.pressure || 'N/A'} hPa

Air Quality Index: ${aqiData.aqi?.list?.[0]?.main?.aqi || 'N/A'}
AQI Components: ${JSON.stringify(aqiData.aqi?.list?.[0]?.components || {})}

User Query: ${userQuery || 'Provide a general weather and air quality summary with health recommendations'}

Please provide a professional, clear, and easy-to-understand analysis.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are the world\'s most advanced weather and AQI assistant with expert scientific knowledge.' },
          { role: 'user', content: aiPrompt }
        ],
        temperature: 0.4,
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
