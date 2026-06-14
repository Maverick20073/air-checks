import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EnvironmentalDataRequest {
  lat: number;
  lon: number;
  startDate?: string;
  endDate?: string;
}

const handler = async (req: Request): Promise<Response> => {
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

  try {
    const { lat, lon, startDate = '20250101', endDate = '20251005' }: EnvironmentalDataRequest = await req.json();
    
    const owmApiKey = Deno.env.get('OPENWEATHER_API_KEY');
    
    if (!owmApiKey) {
      throw new Error('OpenWeatherMap API key not configured');
    }

    console.log(`Fetching environmental data for lat: ${lat}, lon: ${lon}`);

    // 1. Fetch Current Weather from OpenWeatherMap
    let weatherData = null;
    try {
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${owmApiKey}`;
      const weatherResponse = await fetch(weatherUrl);
      const data = await weatherResponse.json();
      
      if (data.cod && data.cod !== 200) {
        console.error('Weather API error:', data.message);
      } else {
        weatherData = data;
        console.log('Weather data fetched successfully');
      }
    } catch (error) {
      console.error('Failed to fetch weather data:', error);
    }

    // 2. Fetch AQI from OpenWeatherMap
    let aqiData = null;
    try {
      const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${owmApiKey}`;
      const aqiResponse = await fetch(aqiUrl);
      const data = await aqiResponse.json();
      
      if (data.cod && data.cod !== 200) {
        console.error('AQI API error:', data.message);
      } else {
        aqiData = data;
        console.log('AQI data fetched successfully');
      }
    } catch (error) {
      console.error('Failed to fetch AQI data:', error);
    }

    // 3. Fetch NASA POWER Climate Data
    const nasaPowerUrl = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR,RH2M&community=AG&longitude=${lon}&latitude=${lat}&start=${startDate}&end=${endDate}&format=JSON`;
    const nasaResponse = await fetch(nasaPowerUrl);
    const nasaData = await nasaResponse.json();
    console.log('NASA POWER data fetched');

    // 4. Fetch OWID CO2 Data (just the URL for now, parsing CSV in frontend is more practical)
    const co2Url = "https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-data.csv";
    console.log('CO2 data URL provided');

    return new Response(
      JSON.stringify({
        weather: weatherData,
        aqi: aqiData,
        nasa: nasaData?.properties?.parameter || {},
        co2Url: co2Url,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error('Error fetching environmental data:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );
  }
};

serve(handler);
