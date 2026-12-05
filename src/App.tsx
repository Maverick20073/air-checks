import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { SettingsProvider } from "./contexts/SettingsContext";
import { AuthProvider } from "./contexts/AuthContext";
import "./i18n"; // Initialize i18n
import Index from "./pages/Index";
import About from "./pages/About";
import Alerts from "./pages/Alerts";
import AIAssistant from "./pages/AIAssistant";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";
import Contact from "./pages/Contact";
import VoiceAssistant from "./pages/VoiceAssistant";
import WeatherChat from "./pages/WeatherChat";
import Forecast from "./pages/Forecast";
import WeatherDashboard from "./pages/WeatherDashboard";
import MapView from "./pages/MapView";
import LocationComparison from "./pages/LocationComparison";
import NotFound from "./pages/NotFound";
import OAuthConsent from "./pages/OAuthConsent";
import ResetPassword from "./pages/ResetPassword";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <BrowserRouter>
        <AuthProvider>
          <SettingsProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <Routes>
              <Route path="/" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/home" element={<Index />} />
              <Route path="/about" element={<About />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/ai" element={<AIAssistant />} />
              <Route path="/voice-assistant" element={<VoiceAssistant />} />
              <Route path="/weather-chat" element={<WeatherChat />} />
              <Route path="/forecast" element={<Forecast />} />
              <Route path="/dashboard" element={<WeatherDashboard />} />
              <Route path="/map" element={<MapView />} />
              <Route path="/compare" element={<LocationComparison />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
              </Routes>
            </TooltipProvider>
          </SettingsProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
