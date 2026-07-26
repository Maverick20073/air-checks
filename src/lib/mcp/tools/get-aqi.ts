import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "get_air_quality",
  title: "Get air quality",
  description:
    "Get current air quality (AQI, PM2.5, PM10, NO2, O3, SO2, CO) and safety score for a location by latitude and longitude.",
  inputSchema: {
    lat: z.number().min(-90).max(90).describe("Latitude"),
    lon: z.number().min(-180).max(180).describe("Longitude"),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ lat, lon }) => {
    const apiKey = process.env.OPENWEATHER_API_KEY ?? process.env.OPENWEATHERMAP_API_KEY;
    if (!apiKey) {
      return { content: [{ type: "text", text: "Air quality service not configured." }], isError: true };
    }
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      return { content: [{ type: "text", text: `Failed to fetch air quality: ${res.status}` }], isError: true };
    }
    const data = await res.json();
    const item = data?.list?.[0];
    if (!item) {
      return { content: [{ type: "text", text: "No air quality data available for that location." }], isError: true };
    }
    const result = {
      aqi: item.main?.aqi,
      pollutants: item.components,
      timestamp: new Date((item.dt ?? 0) * 1000).toISOString(),
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
    };
  },
});
