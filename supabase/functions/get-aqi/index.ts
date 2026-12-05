import { requireUser, unauthorized } from "../_shared/auth.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Require a signed-in caller — these lookups use the paid weather API key.
  const _auth = await requireUser(req);
  if (!_auth) return unauthorized();

  try {
    const { city, lat, lon } = await req.json();
    
    if (!city && (!lat || !lon)) {
      return new Response(
        JSON.stringify({ error: 'City or coordinates (lat, lon) are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const WAQI_TOKEN = Deno.env.get('WAQI_TOKEN');
    const OPENWEATHER_API_KEY = Deno.env.get('OPENWEATHER_API_KEY');
    
    if (!WAQI_TOKEN) {
      throw new Error('WAQI_TOKEN not configured');
    }

    
    // Fetch AQI data from WAQI
    let aqiValue: number | string = "N/A";
    let stationName = "Not found";
    let aqiUrl = '';
    
    if (city) {
      const waqiUrl = `https://api.waqi.info/search/?token=${WAQI_TOKEN}&keyword=${encodeURIComponent(city)}`;
      const aqiResponse = await fetch(waqiUrl);
      const aqiData = await aqiResponse.json();
      

      if (aqiData.status === "ok" && aqiData.data && aqiData.data.length > 0) {
        const station = aqiData.data[0].station;
        aqiValue = aqiData.data[0].aqi;
        stationName = station.name;
        aqiUrl = `https://aqicn.org/city/${station.url}/`;
      } else {
        aqiUrl = `https://aqicn.org/search/${encodeURIComponent(city)}/`;
      }
    }

    // Fetch weather data from OpenWeather if API key is available
    let weatherData = null;
    if (OPENWEATHER_API_KEY) {
      try {
        let weatherUrl = '';
        if (lat && lon) {
          weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`;
        } else if (city) {
          weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${OPENWEATHER_API_KEY}`;
        }
        
        if (weatherUrl) {
          const weatherResponse = await fetch(weatherUrl);
          const data = await weatherResponse.json();
          
          if (data.cod === 200) {
            weatherData = {
              temp: data.main.temp,
              feels_like: data.main.feels_like,
              humidity: data.main.humidity,
              pressure: data.main.pressure,
              description: data.weather[0].description,
              main: data.weather[0].main,
              wind_speed: data.wind.speed,
            };
            console.log('Weather data fetched successfully');
          }
        }
      } catch (error) {
        console.error('Failed to fetch weather data:', error);
      }
    }

    const result = {
      city: city || `${lat},${lon}`,
      aqi: aqiValue,
      url: aqiUrl,
      station: stationName,
      weather: weatherData
    };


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
