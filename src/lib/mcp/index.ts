import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getAirQualityTool from "./tools/get-aqi";
import getWeatherTool from "./tools/get-weather";
import geocodeLocationTool from "./tools/geocode-location";
import listConversationsTool from "./tools/list-conversations";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "air-checks-mcp",
  title: "Air Checks",
  version: "0.1.0",
  instructions:
    "Tools for Air Checks: look up real-time air quality (AQI, PM2.5, PM10, NO2, O3, SO2, CO) and weather anywhere on Earth, geocode place names to coordinates, and access the signed-in user's saved AI conversations. Prefer geocode_location first when the user gives a place name.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [geocodeLocationTool, getWeatherTool, getAirQualityTool, listConversationsTool],
});
