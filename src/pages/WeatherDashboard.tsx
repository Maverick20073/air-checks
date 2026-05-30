import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import HistoricalChart from "@/components/HistoricalChart";
import PageLayout from "@/components/layout/PageLayout";
import BottomNav from "@/components/layout/BottomNav";
import SEO from "@/components/SEO";
import { 
  Cloud, 
  CloudRain, 
  CloudSnow, 
  CloudDrizzle, 
  CloudFog, 
  Sun, 
  CloudLightning,
  Search,
  MapPin,
  Settings as SettingsIcon,
  Send,
  Loader2,
  BarChart3
} from "lucide-react";

interface Message {
  type: 'user' | 'ai';
  text: string;
}

const WeatherDashboard = () => {
  const [activeSection, setActiveSection] = useState<'weather' | 'aqi' | 'ai' | 'history'>('weather');
  const [showSettings, setShowSettings] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [currentCity, setCurrentCity] = useState('London');
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [isCelsius, setIsCelsius] = useState(true);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [aqiData, setAqiData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { type: 'ai', text: "Hi! I'm your weather AI assistant. Ask me anything about weather, forecasts, or air quality!" }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const saved = localStorage.getItem('weatherSettings');
    if (saved) {
      const settings = JSON.parse(saved);
      setIsCelsius(settings.isCelsius !== false);
    }
    fetchWeather();
  }, []);

  const getWeatherIcon = (main: string) => {
    const icons: Record<string, any> = {
      Clear: Sun,
      Clouds: Cloud,
      Rain: CloudRain,
      Snow: CloudSnow,
      Thunderstorm: CloudLightning,
      Drizzle: CloudDrizzle,
      Mist: CloudFog,
      Fog: CloudFog,
    };
    return icons[main] || Cloud;
  };

  const fetchWeather = async (city = currentCity) => {
    if (!city) return;
    setLoading(true);
    
    try {
      const { data: geoData, error: geoError } = await supabase.functions.invoke('get-aqi', {
        body: { city }
      });

      if (geoError) throw geoError;

      setWeatherData(geoData.weather);
      setAqiData(geoData.aqi);
      setCurrentCity(city);
      
      if (geoData.weather?.coord) {
        setCurrentCoords({
          lat: geoData.weather.coord.lat,
          lon: geoData.weather.coord.lon
        });
      }
      
      toast({
        title: "Weather updated",
        description: `Showing data for ${city}`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to fetch weather data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Error",
        description: "Geolocation is not supported by your browser",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          const response = await supabase.functions.invoke('geocode-location', {
            body: { lat: latitude, lon: longitude }
          });
          const data = response.data;
          if (data?.locations?.length > 0) {
            const city = data.locations[0].name;
            setCityInput(city);
            fetchWeather(city);
          }
        } catch (error) {
          toast({
            title: "Error",
            description: "Failed to get location name",
            variant: "destructive",
          });
        }
      },
      (error) => {
        toast({
          title: "Location Error",
          description: error.message,
          variant: "destructive",
        });
      }
    );
  };

  const handleSearch = () => {
    if (cityInput.trim()) {
      fetchWeather(cityInput.trim());
    }
  };

  const saveSettings = () => {
    localStorage.setItem('weatherSettings', JSON.stringify({ isCelsius }));
    toast({
      title: "Settings saved",
      description: "Your preferences have been saved",
    });
  };

  const sendMessage = async () => {
    if (!chatInput.trim()) return;
    
    const userMessage = chatInput.trim();
    setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
    setChatInput('');
    setChatLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('weather-ai-chat', {
        body: {
          weatherData: { weather: weatherData },
          aqiData: { aqi: aqiData },
          userQuery: userMessage
        }
      });

      if (error) throw error;

      setMessages(prev => [...prev, { 
        type: 'ai', 
        text: data.response || "I couldn't process that request. Please try again." 
      }]);
    } catch (error: any) {
      setMessages(prev => [...prev, { 
        type: 'ai', 
        text: `Sorry, I encountered an error: ${error.message}` 
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([{ type: 'ai', text: "Chat cleared. How can I help you with weather information?" }]);
  };

  const getAQILevel = (aqi: number) => {
    const levels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
    return levels[aqi - 1] || 'Unknown';
  };

  const getAQIClass = (aqi: number) => {
    const classes = ['aqi-good', 'aqi-moderate', 'aqi-unhealthy', 'aqi-very-unhealthy', 'aqi-hazardous'];
    return classes[Math.min(aqi - 1, 4)] || 'aqi-good';
  };

  const WeatherIcon = weatherData ? getWeatherIcon(weatherData.weather?.[0]?.main) : Cloud;

  return (
    <>
      <SEO
        title="Weather & Environmental Dashboard — AirCheckNow"
        description="Detailed live weather, AQI, and environmental insights for any city. Track conditions, history, and chat with the AI weather assistant."
        path="/dashboard"
      />
      <PageLayout showFooter={false} fullWidth className="pb-20 md:pb-0">
        <div className="min-h-[calc(100vh-4rem)] weather-gradient">
          <div className="container mx-auto max-w-6xl px-4 py-6">
            <h1 className="sr-only">Weather and Environmental Dashboard</h1>
            {/* Section Navigation */}
            <div className="bg-background/10 backdrop-blur-sm rounded-xl p-2 mb-6">
              <div className="flex flex-wrap gap-2 justify-center">
                <Button 
                  variant={activeSection === 'weather' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveSection('weather')}
                  className="text-white hover:text-white"
                >
                  <Cloud className="h-4 w-4 mr-1.5" />
                  Weather
                </Button>
                <Button 
                  variant={activeSection === 'aqi' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveSection('aqi')}
                  className="text-white hover:text-white"
                >
                  AQI
                </Button>
                <Button 
                  variant={activeSection === 'ai' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveSection('ai')}
                  className="text-white hover:text-white"
                >
                  AI Chat
                </Button>
                <Button 
                  variant={activeSection === 'history' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveSection('history')}
                  className="text-white hover:text-white"
                >
                  <BarChart3 className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSettings(!showSettings)}
                  className="text-white hover:text-white"
                >
                  <SettingsIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Settings Panel */}
            {showSettings && (
              <Card className="glass-card mb-6 p-6 animate-fade-in">
                <h2 className="text-xl font-semibold text-white mb-4">Settings</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="celsius" className="text-white">Use Celsius</Label>
                    <Switch 
                      id="celsius"
                      checked={isCelsius} 
                      onCheckedChange={setIsCelsius}
                    />
                  </div>
                  <Button onClick={saveSettings} className="w-full">
                    Save Settings
                  </Button>
                </div>
              </Card>
            )}

            {/* Weather Section */}
            {activeSection === 'weather' && (
              <Card className="glass-card p-6 mb-6">
                <h2 className="text-2xl font-bold text-white mb-4">Current Weather</h2>
                <div className="flex gap-2 mb-4 flex-wrap">
                  <Input
                    type="text"
                    placeholder="Enter city..."
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    className="flex-1 min-w-[200px] bg-white/90"
                  />
                  <Button onClick={handleSearch} disabled={loading} size="icon">
                    <Search className="h-4 w-4" />
                  </Button>
                  <Button onClick={getCurrentLocation} variant="secondary" disabled={loading} size="icon">
                    <MapPin className="h-4 w-4" />
                  </Button>
                </div>
                
                {loading ? (
                  <div className="text-center text-white py-12">
                    <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" />
                    <p>Loading weather data...</p>
                  </div>
                ) : weatherData ? (
                  <div className="text-center text-white animate-fade-in">
                    <WeatherIcon className="h-20 w-20 mx-auto mb-4" />
                    <h3 className="text-4xl sm:text-5xl font-bold mb-2">
                      {Math.round(weatherData.main?.temp)}°{isCelsius ? 'C' : 'F'}
                    </h3>
                    <p className="text-lg mb-4 capitalize">{weatherData.weather?.[0]?.description}</p>
                    <div className="grid grid-cols-3 gap-3 mt-6">
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">Humidity</p>
                        <p className="text-base font-semibold">{weatherData.main?.humidity}%</p>
                      </div>
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">Wind</p>
                        <p className="text-base font-semibold">{weatherData.wind?.speed} m/s</p>
                      </div>
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">Pressure</p>
                        <p className="text-base font-semibold">{weatherData.main?.pressure} hPa</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-white py-12">Enter a city to get started</p>
                )}
              </Card>
            )}

            {/* AQI Section */}
            {activeSection === 'aqi' && (
              <Card className="glass-card p-6 mb-6">
                <h2 className="text-2xl font-bold text-white mb-4">Air Quality Index</h2>
                {loading ? (
                  <div className="text-center text-white py-12">
                    <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" />
                    <p>Loading AQI data...</p>
                  </div>
                ) : aqiData ? (
                  <div className="text-center text-white animate-fade-in">
                    <div className={`aqi-badge text-xl mb-6 ${getAQIClass(aqiData.list?.[0]?.main?.aqi)}`}>
                      AQI: {aqiData.list?.[0]?.main?.aqi} - {getAQILevel(aqiData.list?.[0]?.main?.aqi)}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">PM2.5</p>
                        <p className="text-base font-semibold">{aqiData.list?.[0]?.components?.pm2_5} µg/m³</p>
                      </div>
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">PM10</p>
                        <p className="text-base font-semibold">{aqiData.list?.[0]?.components?.pm10} µg/m³</p>
                      </div>
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">O3</p>
                        <p className="text-base font-semibold">{aqiData.list?.[0]?.components?.o3} µg/m³</p>
                      </div>
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">NO2</p>
                        <p className="text-base font-semibold">{aqiData.list?.[0]?.components?.no2} µg/m³</p>
                      </div>
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">CO</p>
                        <p className="text-base font-semibold">{aqiData.list?.[0]?.components?.co} µg/m³</p>
                      </div>
                      <div className="glass-card p-3">
                        <p className="text-xs opacity-80">SO2</p>
                        <p className="text-base font-semibold">{aqiData.list?.[0]?.components?.so2} µg/m³</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-white py-12">Loading AQI data...</p>
                )}
              </Card>
            )}

            {/* Historical Data Section */}
            {activeSection === 'history' && (
              <div className="mb-6">
                <HistoricalChart 
                  city={currentCity} 
                  lat={currentCoords?.lat}
                  lon={currentCoords?.lon}
                />
              </div>
            )}

            {/* AI Assistant Section */}
            {activeSection === 'ai' && (
              <Card className="glass-card p-6 mb-6">
                <h2 className="text-xl font-bold text-white mb-2">AI Weather Assistant</h2>
                <p className="text-white/80 text-sm mb-4">Ask about weather, forecasts, or AQI tips!</p>
                
                <ScrollArea 
                  className="h-72 sm:h-96 rounded-lg p-4 bg-white/10 mb-4"
                  ref={chatContainerRef}
                >
                  <div className="space-y-2">
                    {messages.map((message, index) => (
                      <div 
                        key={index}
                        className={`chat-bubble ${message.type === 'user' ? 'user-bubble' : 'ai-bubble'} animate-fade-in`}
                      >
                        <strong>{message.type === 'user' ? 'You' : 'AI'}:</strong> {message.text}
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="ai-bubble animate-fade-in flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Thinking...</span>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Type your message..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && !chatLoading && sendMessage()}
                    className="flex-1 bg-white/90"
                    disabled={chatLoading}
                  />
                  <Button onClick={sendMessage} disabled={chatLoading} size="icon">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
                
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={clearChat}
                  className="mt-2 text-white hover:text-white"
                >
                  Clear Chat
                </Button>
              </Card>
            )}
          </div>
        </div>
      </PageLayout>
      
      <BottomNav />
    </>
  );
};

export default WeatherDashboard;
