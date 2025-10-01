import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const AQI_KNOWLEDGE = `You are an AQI (Air Quality Index) expert assistant. You help users understand air quality and its health impacts.

Key Information:
- AQI Scale: 0-50 (Good), 51-100 (Moderate), 101-150 (Unhealthy for Sensitive Groups), 151-200 (Unhealthy), 201-300 (Very Unhealthy), 301-500 (Hazardous)
- Main Pollutants: PM2.5, PM10, O3 (Ozone), NO2 (Nitrogen Dioxide), SO2 (Sulfur Dioxide), CO (Carbon Monoxide)
- Health Effects: Respiratory issues, cardiovascular problems, allergies, asthma worsening
- Protection Tips: Stay indoors when AQI > 150, use N95 masks, air purifiers, avoid outdoor exercise
- Data Sources: Government sensors, environmental agencies, OpenAQ platform

Be helpful, concise, and provide actionable advice based on AQI levels.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, city } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let contextMessage = message;
    
    // If user asks about a specific city's AQI, fetch real data
    if (city || message.toLowerCase().includes('aqi') || message.toLowerCase().includes('air quality')) {
      const cityName = city || extractCityFromMessage(message);
      
      if (cityName) {
        try {
          const aqiData = await fetchAQIData(cityName);
          if (aqiData) {
            contextMessage = `${message}\n\nCurrent data for ${cityName}: ${aqiData}`;
          }
        } catch (error) {
          console.error('Error fetching AQI data:', error);
        }
      }
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: AQI_KNOWLEDGE },
          { role: "user", content: contextMessage }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits to your workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "I apologize, I couldn't generate a response.";

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Chat error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function extractCityFromMessage(message: string): string | null {
  const patterns = [
    /aqi (?:in|for|of) ([a-zA-Z\s]+)/i,
    /air quality (?:in|for|of) ([a-zA-Z\s]+)/i,
    /(?:check|what's|whats) (?:the )?(?:aqi|air quality) (?:in|for|of) ([a-zA-Z\s]+)/i,
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return null;
}

async function fetchAQIData(city: string): Promise<string | null> {
  try {
    const response = await fetch(`https://api.openaq.org/v2/latest?city=${encodeURIComponent(city)}&limit=1`);
    
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const result = data.results[0];
      const pm25 = result.measurements?.find((m: any) => m.parameter === 'pm25');
      
      if (pm25) {
        const aqi = calculateAQI(pm25.value);
        const category = getAQICategory(aqi);
        return `AQI: ${aqi} (${category}), PM2.5: ${pm25.value.toFixed(1)} µg/m³`;
      }
    }
    
    return null;
  } catch (error) {
    console.error('OpenAQ API error:', error);
    return null;
  }
}

function calculateAQI(pm25: number): number {
  // Simplified AQI calculation based on PM2.5
  if (pm25 <= 12) return Math.round((50 / 12) * pm25);
  if (pm25 <= 35.4) return Math.round(50 + ((100 - 50) / (35.4 - 12.1)) * (pm25 - 12.1));
  if (pm25 <= 55.4) return Math.round(100 + ((150 - 100) / (55.4 - 35.5)) * (pm25 - 35.5));
  if (pm25 <= 150.4) return Math.round(150 + ((200 - 150) / (150.4 - 55.5)) * (pm25 - 55.5));
  if (pm25 <= 250.4) return Math.round(200 + ((300 - 200) / (250.4 - 150.5)) * (pm25 - 150.5));
  return Math.round(300 + ((500 - 300) / (500 - 250.5)) * (pm25 - 250.5));
}

function getAQICategory(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}