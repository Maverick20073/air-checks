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
    const { query, lat, lon } = await req.json();
    
    const OPENWEATHER_API_KEY = Deno.env.get('OPENWEATHER_API_KEY') || Deno.env.get('OPENWEATHERMAP_API_KEY');
    
    if (!OPENWEATHER_API_KEY) {
      console.error('OpenWeather API key not configured');
      return new Response(
        JSON.stringify({ error: 'Geocoding service not configured', locations: [] }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Reverse geocoding: lat/lon -> city name
    if (typeof lat === 'number' && typeof lon === 'number') {
      if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return new Response(
          JSON.stringify({ error: 'Invalid coordinates', locations: [] }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const reverseUrl = `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${OPENWEATHER_API_KEY}`;
      const response = await fetch(reverseUrl);
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        return new Response(
          JSON.stringify({ locations: [{ name: data[0].name, country: data[0].country, state: data[0].state, lat: data[0].lat, lon: data[0].lon }] }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ locations: [], error: 'Location not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Forward geocoding: query -> locations
    if (!query || typeof query !== 'string' || query.length < 2) {
      return new Response(
        JSON.stringify({ locations: [], error: 'Query must be at least 2 characters' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Sanitize input - only allow letters, spaces, commas, and common punctuation
    const sanitizedQuery = query.replace(/[^a-zA-Z\s,.''-]/g, '').slice(0, 100);

    
    // Use OpenWeather Geocoding API with limit of 10 to get more disambiguation options
    const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(sanitizedQuery)}&limit=10&appid=${OPENWEATHER_API_KEY}`;
    
    const response = await fetch(geoUrl);
    
    if (!response.ok) {
      console.error('Geocoding API error:', response.status);
      return new Response(
        JSON.stringify({ 
          locations: [], 
          error: 'Location not found. Please refine your search.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    
    if (!Array.isArray(data) || data.length === 0) {
      return new Response(
        JSON.stringify({ 
          locations: [], 
          error: 'Location not found. Please refine your search.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Format and deduplicate locations with full canonical format
    // Including country_code for proper disambiguation
    const seen = new Set<string>();
    const locations = data
      .filter((item: any) => {
        // Create a unique key based on name, country, state, and approximate coordinates
        // Round coordinates to 2 decimal places to avoid duplicate locations with minor coord differences
        const latRounded = Math.round(item.lat * 100) / 100;
        const lonRounded = Math.round(item.lon * 100) / 100;
        const key = `${item.name}-${item.country}-${item.state || ''}-${latRounded}-${lonRounded}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((item: any) => ({
        name: item.name,
        country: item.country, // ISO 3166-1 alpha-2 country code (e.g., "US", "IN", "GB")
        country_code: item.country, // Same as country from OpenWeather API
        state: item.state || undefined,
        lat: item.lat,
        lon: item.lon,
      }));


    return new Response(
      JSON.stringify({ locations }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Geocode error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Geocoding failed. Please try again.', 
        locations: [] 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
