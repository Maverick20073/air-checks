import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "geocode_location",
  title: "Geocode a place name",
  description:
    "Resolve a free-form place name (city, region, country) into latitude/longitude coordinates. Use before get_weather or get_air_quality when only a name is known.",
  inputSchema: {
    query: z.string().min(1).describe("Place name to search, e.g. 'Mumbai' or 'Paris, France'"),
    limit: z.number().int().min(1).max(5).default(1).describe("Max results"),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
  handler: async ({ query, limit }) => {
    const apiKey = process.env.OPENWEATHER_API_KEY ?? process.env.OPENWEATHERMAP_API_KEY;
    if (!apiKey) {
      return { content: [{ type: "text", text: "Geocoding service not configured." }], isError: true };
    }
    const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=${limit}&appid=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      return { content: [{ type: "text", text: `Failed to geocode: ${res.status}` }], isError: true };
    }
    const data = await res.json();
    const results = (Array.isArray(data) ? data : []).map((r: any) => ({
      name: r.name,
      state: r.state,
      country: r.country,
      lat: r.lat,
      lon: r.lon,
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(results, null, 2) }],
      structuredContent: { results },
    };
  },
});
