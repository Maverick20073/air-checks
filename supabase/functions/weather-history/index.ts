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
    const body = await req.json();
    const { lat, lon, days = 7 } = body;
    
    // MANDATORY: Use only lat/lon for API calls, never city names
    if (typeof lat !== 'number' || typeof lon !== 'number') {
      throw new Error('Latitude and longitude are required. Do not use city names.');
    }

    // Validate coordinate ranges
    if (lat < -90 || lat > 90) {
      throw new Error('Invalid latitude. Must be between -90 and 90.');
    }
    if (lon < -180 || lon > 180) {
      throw new Error('Invalid longitude. Must be between -180 and 180.');
    }

    const apiKey = Deno.env.get('OPENWEATHER_API_KEY');
    if (!apiKey) {
      throw new Error('OpenWeather API key not configured');
    }

    console.log(`Fetching historical data for coordinates: ${lat}, ${lon}, ${days} days`);

    // Get current timestamp and calculate past timestamps
    const currentTime = Math.floor(Date.now() / 1000);
    const historicalData = [];

    // Fetch historical AQI data (OpenWeather allows historical air pollution data)
    // We'll fetch data for the past 'days' at 24-hour intervals
    for (let i = days - 1; i >= 0; i--) {
      const timestamp = currentTime - (i * 24 * 60 * 60); // Go back i days
      
      try {
        // Use lat/lon directly - NEVER use city names
        const aqiResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/air_pollution/history?lat=${lat}&lon=${lon}&start=${timestamp - 3600}&end=${timestamp}&appid=${apiKey}`
        );

        if (aqiResponse.ok) {
          const aqiData = await aqiResponse.json();
          if (aqiData.list && aqiData.list.length > 0) {
            const pollution = aqiData.list[0];
            
            // For each day, also get a weather snapshot
            // Use lat/lon directly - NEVER use city names
            const weatherResponse = await fetch(
              `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
            );
            
            let weatherInfo = null;
            if (weatherResponse.ok) {
              weatherInfo = await weatherResponse.json();
            }

            historicalData.push({
              timestamp,
              date: new Date(timestamp * 1000).toISOString(),
              aqi: pollution.main.aqi,
              components: pollution.components,
              weather: weatherInfo ? {
                temp: weatherInfo.main.temp,
                humidity: weatherInfo.main.humidity,
                pressure: weatherInfo.main.pressure,
                description: weatherInfo.weather[0].description,
              } : null,
            });
          }
        }
      } catch (error) {
        console.error(`Error fetching data for timestamp ${timestamp}:`, error);
      }
    }

    // Also fetch 5-day forecast for future trends
    // Use lat/lon directly - NEVER use city names
    const forecastResponse = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
    );

    let forecastData = [];
    if (forecastResponse.ok) {
      const forecast = await forecastResponse.json();
      
      // Group forecast by day and get daily averages
      const dailyForecasts = new Map();
      forecast.list.forEach((item: any) => {
        const date = item.dt_txt.split(' ')[0];
        if (!dailyForecasts.has(date)) {
          dailyForecasts.set(date, []);
        }
        dailyForecasts.get(date).push(item);
      });

      // Calculate daily averages
      forecastData = Array.from(dailyForecasts.entries()).map(([date, items]: [string, any[]]) => {
        const temps = items.map((i: any) => i.main.temp);
        const humidity = items.map((i: any) => i.main.humidity);
        const pressure = items.map((i: any) => i.main.pressure);
        
        return {
          date,
          temp: temps.reduce((a, b) => a + b, 0) / temps.length,
          humidity: humidity.reduce((a, b) => a + b, 0) / humidity.length,
          pressure: pressure.reduce((a, b) => a + b, 0) / pressure.length,
          description: items[0].weather[0].description,
        };
      });
    }

    console.log(`Successfully fetched ${historicalData.length} historical records and ${forecastData.length} forecast days for coordinates: ${lat}, ${lon}`);

    return new Response(
      JSON.stringify({
        coordinates: { lat, lon },
        historical: historicalData,
        forecast: forecastData,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in weather-history function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
