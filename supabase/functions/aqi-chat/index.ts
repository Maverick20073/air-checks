import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const OPENWEATHER_KEY = Deno.env.get('OPENWEATHER_API_KEY');

function detectIntent(question: string) {
  const q = question.toLowerCase();
  const wantsExplain = q.includes("what is") || q.includes("explain") || q.includes("meaning of");
  const hasAQI = q.includes("aqi") || q.includes("air quality");
  const hasWeather = q.includes("weather") || q.includes("temperature") || q.includes("wind") || q.includes("humidity") || q.includes("rain");
  
  let type = "general";
  if (wantsExplain && hasAQI) type = "explain-aqi";
  else if (hasAQI && hasWeather) type = "aqi-weather";
  else if (hasAQI) type = "aqi";
  else if (hasWeather) type = "weather";

  const words = q.split(/\s+/).filter(Boolean).length;
  let detail = "medium";
  if (words <= 6) detail = "short";
  else if (words <= 16) detail = "medium";
  else detail = "long";
  
  return { type, detail };
}

function extractCity(originalQuestion: string): string {
  const tokens = originalQuestion.trim().split(/\s+/);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i].replace(/[?.,]/g, "");
    if (!t) continue;
    if (t.includes(",")) return t;
    if (t[0] === t[0].toUpperCase() && t.toLowerCase() !== t.toUpperCase()) return t;
  }
  return "Hyderabad";
}

async function geocodeCity(city: string) {
  const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${OPENWEATHER_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Geocoding failed");
  const data = await res.json();
  if (!data || !data.length) throw new Error("City not found");
  return { lat: data[0].lat, lon: data[0].lon, name: data[0].name };
}

async function fetchWeather(lat: number, lon: number) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_KEY}&units=metric`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather fetch failed");
  return res.json();
}

async function fetchAQI(lat: number, lon: number) {
  const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("AQI fetch failed");
  return res.json();
}

function mapOWMAqiCategory(aqiNum: number): string {
  switch (aqiNum) {
    case 1: return "Good";
    case 2: return "Fair";
    case 3: return "Moderate";
    case 4: return "Poor";
    case 5: return "Very Poor";
    default: return "Unknown";
  }
}

function formatAQIAnswer(detail: string, cityName: string, aqiNum: number, components: any): string {
  const cat = mapOWMAqiCategory(aqiNum);
  const pm25 = components.pm2_5?.toFixed(1);
  const pm10 = components.pm10?.toFixed(1);
  const o3 = components.o3?.toFixed(1);
  const no2 = components.no2?.toFixed(1);
  const co = components.co?.toFixed(1);

  if (detail === "short") {
    return `Current AQI in ${cityName} is ${aqiNum} (${cat}).`;
  }
  if (detail === "medium") {
    return `In ${cityName}, current AQI is ${aqiNum} (${cat}). Main pollutants: PM2.5 ≈ ${pm25} µg/m³, PM10 ≈ ${pm10} µg/m³, O₃ ≈ ${o3} µg/m³. Limit long heavy outdoor activity if you feel irritation or breathing issues.`;
  }
  return `In ${cityName}, the AQI is ${aqiNum} (${cat}). Fine particles (PM2.5 ≈ ${pm25} µg/m³) and coarse particles (PM10 ≈ ${pm10} µg/m³), plus gases like ozone (~${o3} µg/m³), nitrogen dioxide (~${no2} µg/m³), and carbon monoxide (~${co} µg/m³) shape the health impact. Sensitive people should minimise long outdoor exertion, use a good mask in traffic, and stay indoors when possible if symptoms appear.`;
}

function formatWeatherAnswer(detail: string, cityName: string, weatherData: any): string {
  const temp = weatherData.main?.temp;
  const feels = weatherData.main?.feels_like;
  const hum = weatherData.main?.humidity;
  const wind = weatherData.wind?.speed;
  const cond = weatherData.weather && weatherData.weather[0]?.description;

  if (detail === "short") {
    return `Weather in ${cityName}: ${cond}, around ${temp}°C.`;
  }
  if (detail === "medium") {
    return `Weather in ${cityName}: ${cond}, about ${temp}°C (feels like ${feels}°C), humidity near ${hum}% and wind around ${wind} m/s.`;
  }
  return `Current weather in ${cityName} is ${cond}, about ${temp}°C (feels like ${feels}°C), with humidity near ${hum}% and wind speed around ${wind} m/s. This combination affects comfort and how quickly pollutants disperse, so always consider both AQI and weather before long outdoor activity.`;
}

function formatExplainAQI(detail: string): string {
  if (detail === "short") {
    return "AQI is a number that shows how polluted the air is and how risky it is for health.";
  }
  if (detail === "medium") {
    return "AQI (Air Quality Index) converts pollution levels like PM2.5, PM10 and ozone into a simple scale from clean to hazardous, so people quickly know when air is safe or risky.";
  }
  return "AQI (Air Quality Index) turns measured pollutants such as PM2.5, PM10, ozone, nitrogen dioxide, sulphur dioxide and carbon monoxide into a single number and category like Good, Moderate or Unhealthy. The highest pollutant sub‑index becomes the overall AQI, which lines up with health advice about when to limit outdoor exposure, especially for children, older adults and people with heart or lung disease.";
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

  try {
    const { question } = await req.json();
    
    if (!question || !question.trim()) {
      return new Response(
        JSON.stringify({ answer: "Please type a question about AQI or weather." }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { type, detail } = detectIntent(question);
    console.log(`Intent detected: type=${type}, detail=${detail}`);

    if (type === "general") {
      const answer = detail === "short" 
        ? 'This assistant specialises in AQI and weather. Try "What is AQI?" or "AQI in Hyderabad now?".'
        : 'This assistant is focused on air quality and weather. Ask about AQI in a city, current weather, or explanations like "What is PM2.5?".';
      return new Response(
        JSON.stringify({ answer }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (type === "explain-aqi") {
      return new Response(
        JSON.stringify({ answer: formatExplainAQI(detail) }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const city = extractCity(question);
    console.log(`Extracted city: ${city}`);
    
    const loc = await geocodeCity(city);
    console.log(`Geocoded location: ${loc.name} (${loc.lat}, ${loc.lon})`);

    let weatherData = null;
    let aqiData = null;
    
    if (type === "aqi" || type === "aqi-weather") {
      aqiData = await fetchAQI(loc.lat, loc.lon);
    }
    if (type === "weather" || type === "aqi-weather") {
      weatherData = await fetchWeather(loc.lat, loc.lon);
    }

    let finalAnswer: string;
    if (type === "aqi") {
      const aqi = aqiData.list[0].main.aqi;
      const comps = aqiData.list[0].components;
      finalAnswer = formatAQIAnswer(detail, loc.name, aqi, comps);
    } else if (type === "weather") {
      finalAnswer = formatWeatherAnswer(detail, loc.name, weatherData);
    } else {
      const aqi = aqiData.list[0].main.aqi;
      const comps = aqiData.list[0].components;
      const part1 = formatAQIAnswer(detail, loc.name, aqi, comps);
      const part2 = formatWeatherAnswer(detail, loc.name, weatherData);
      finalAnswer = `${part1}\n\n${part2}`;
    }

    return new Response(
      JSON.stringify({ answer: finalAnswer }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ answer: "Error fetching data. Please check the city name and try again." }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
