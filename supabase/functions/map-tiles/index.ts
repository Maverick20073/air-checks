// Proxies OpenWeatherMap tile requests so the API key stays server-side.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ALLOWED_LAYERS = new Set([
  "clouds_new",
  "precipitation_new",
  "temp_new",
  "wind_new",
  "pm2_5",
  "no2",
  "so2",
  "ozone",
]);

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    // Path format: /map-tiles/{layer}/{z}/{x}/{y}
    const parts = url.pathname.split("/").filter(Boolean);
    // Drop the function-name segment ("map-tiles") if present
    const idx = parts.indexOf("map-tiles");
    const rel = idx >= 0 ? parts.slice(idx + 1) : parts;

    if (rel.length !== 4) {
      return new Response("Bad request", { status: 400, headers: corsHeaders });
    }

    const [layer, zStr, xStr, yStr] = rel;
    const z = Number(zStr);
    const x = Number(xStr);
    const y = Number(yStr);

    if (
      !ALLOWED_LAYERS.has(layer) ||
      !Number.isInteger(z) || !Number.isInteger(x) || !Number.isInteger(y) ||
      z < 0 || z > 12 || x < 0 || y < 0
    ) {
      return new Response("Invalid tile request", { status: 400, headers: corsHeaders });
    }

    const apiKey = Deno.env.get("OPENWEATHER_API_KEY");
    if (!apiKey) {
      return new Response("Server not configured", { status: 500, headers: corsHeaders });
    }

    const upstream = `https://tile.openweathermap.org/map/${layer}/${z}/${x}/${y}.png?appid=${apiKey}`;
    const resp = await fetch(upstream);

    if (!resp.ok) {
      return new Response("Tile fetch failed", { status: resp.status, headers: corsHeaders });
    }

    return new Response(resp.body, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": resp.headers.get("Content-Type") ?? "image/png",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e) {
    console.error("map-tiles error:", e);
    return new Response("Internal error", { status: 500, headers: corsHeaders });
  }
});
