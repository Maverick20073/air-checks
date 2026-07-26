import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "get_weather",
  title: "Get current weather",
  description:
    "Get current weather conditions (temperature in Celsius, humidity, wind in m/s, conditions) for a location by latitude and longitude.",
  inputSchema: {
    lat: z.number().min(-90).max(90).describe("Latitude"),
    lon: z.number().min(-180).max(180).describe("Longitude"),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ lat, lon }) => {
    const apiKey = process.env.OPENWEATHER_API_KEY ?? process.env.OPENWEATHERMAP_API_KEY;
    if (!apiKey) {
      return { content: [{ type: "text", text: "Weather service not configured." }], isError: true };
    }
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      return { content: [{ type: "text", text: `Failed to fetch weather: ${res.status}` }], isError: true };
    }
    const data = await res.json();
    const result = {
      location: { name: data.name, country: data.sys?.country, lat, lon },
      temperature_c: data.main?.temp,
      feels_like_c: data.main?.feels_like,
      humidity: data.main?.humidity,
      pressure_hpa: data.main?.pressure,
      wind_ms: data.wind?.speed,
      wind_deg: data.wind?.deg,
      conditions: data.weather?.[0]?.description,
      timestamp: new Date((data.dt ?? 0) * 1000).toISOString(),
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
    };
  },
});
