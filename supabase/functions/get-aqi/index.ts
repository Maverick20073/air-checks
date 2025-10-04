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
    const { city } = await req.json();
    
    if (!city) {
      return new Response(
        JSON.stringify({ error: 'City parameter is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const WAQI_TOKEN = Deno.env.get('WAQI_TOKEN');
    if (!WAQI_TOKEN) {
      throw new Error('WAQI_TOKEN not configured');
    }

    console.log('Fetching AQI data for city:', city);
    
    const url = `https://api.waqi.info/search/?token=${WAQI_TOKEN}&keyword=${encodeURIComponent(city)}`;
    const response = await fetch(url);
    const data = await response.json();
    
    console.log('WAQI API response:', JSON.stringify(data));

    let result;
    if (data.status === "ok" && data.data && data.data.length > 0) {
      const station = data.data[0].station;
      const aqi = data.data[0].aqi;
      const browserUrl = `https://aqicn.org/city/${station.url}/`;
      
      result = {
        city,
        aqi,
        url: browserUrl,
        station: station.name
      };
    } else {
      result = {
        city,
        aqi: "N/A",
        url: `https://aqicn.org/search/${encodeURIComponent(city)}/`,
        station: "Not found"
      };
    }

    console.log('Returning result:', result);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in get-aqi function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
