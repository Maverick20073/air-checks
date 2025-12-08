import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Send, Globe, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { VoiceInput } from "./VoiceInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
  sources?: string[];
}

const quickQuestions = [
  { label: 'What is AQI?', query: 'What is AQI?' },
  { label: 'Hyderabad now', query: 'AQI and weather in Hyderabad now' },
  { label: 'PM2.5 health', query: 'Explain PM2.5 health effects' },
  { label: 'Delhi weather', query: 'Weather in Delhi now' },
];

// Intent detection
function detectIntent(question: string) {
  const q = question.toLowerCase();
  const wantsExplain = q.includes("what is") || q.includes("explain") || q.includes("meaning of");
  const hasAQI = q.includes("aqi") || q.includes("air quality") || q.includes("pollution");
  const hasWeather = q.includes("weather") || q.includes("temperature") || q.includes("wind") || q.includes("rain") || q.includes("humidity");
  const hasPM = q.includes("pm2.5") || q.includes("pm10") || q.includes("particulate");

  let type = "general";
  if (wantsExplain && (hasAQI || hasPM)) type = "explain-aqi";
  else if (hasAQI && hasWeather) type = "aqi-weather";
  else if (hasAQI) type = "aqi";
  else if (hasWeather) type = "weather";

  const words = q.split(/\s+/).filter(Boolean).length;
  let detail: 'short' | 'medium' | 'long' = "medium";
  if (words <= 6) detail = "short";
  else if (words <= 16) detail = "medium";
  else detail = "long";

  return { type, detail };
}

// Extract city from question
function extractCity(originalQuestion: string): string {
  const tokens = originalQuestion.trim().split(/\s+/);
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i].replace(/[?.,]/g, "");
    if (!t) continue;
    if (t.includes(",")) return t;
    if (t[0] === t[0].toUpperCase() && t.toLowerCase() !== t.toUpperCase() && t.length > 2) {
      return t;
    }
  }
  return "Hyderabad";
}

// Map OpenWeatherMap AQI to category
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

// Format AQI answer based on detail level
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
    return `In ${cityName}, the current air quality index is ${aqiNum} (${cat}).\nMain pollutants: PM2.5 ≈ ${pm25} µg/m³, PM10 ≈ ${pm10} µg/m³, O₃ ≈ ${o3} µg/m³.\nIf you feel irritation or breathing issues, reduce heavy outdoor activity and prefer a mask in traffic areas.`;
  }

  return `In ${cityName}, the current air quality index is ${aqiNum} (${cat}), meaning the air is ${cat.toLowerCase()} for most people.\nMeasured concentrations include roughly PM2.5 ${pm25} µg/m³ and PM10 ${pm10} µg/m³, along with gases like ozone (~${o3} µg/m³), nitrogen dioxide (~${no2} µg/m³), and carbon monoxide (~${co} µg/m³).\nFine particles (PM2.5) can reach deep into the lungs, so if you have asthma, heart or lung disease, or feel symptoms such as cough, wheeze, or chest tightness, limit long outdoor exertion and stay indoors when possible.`;
}

// Format Weather answer based on detail level
function formatWeatherAnswer(detail: string, cityName: string, weatherData: any): string {
  const temp = weatherData.main?.temp;
  const feels = weatherData.main?.feels_like;
  const hum = weatherData.main?.humidity;
  const wind = weatherData.wind?.speed;
  const cond = weatherData.weather?.[0]?.description;

  if (detail === "short") {
    return `Weather in ${cityName}: ${cond}, around ${temp}°C.`;
  }

  if (detail === "medium") {
    return `Weather in ${cityName}: ${cond}, temperature about ${temp}°C (feels like ${feels}°C), humidity near ${hum}% and wind speed around ${wind} m/s.\nOverall it is suitable for normal outdoor activity unless combined with very poor air quality.`;
  }

  return `Current weather in ${cityName} is ${cond}, with a temperature of about ${temp}°C and a "feels like" value around ${feels}°C, indicating how the combination of temperature, humidity, and wind feels on your skin.\nRelative humidity is close to ${hum}%, and wind speed is around ${wind} m/s, which slightly affects comfort and dispersion of pollutants.\nFor outdoor plans, check both this weather and the AQI: comfortable weather with poor air quality can still stress your lungs, especially during long or heavy exertion.`;
}

// Format explanation for AQI
function formatExplainAQI(detail: string): string {
  if (detail === "short") {
    return "AQI (Air Quality Index) is a single number that shows how polluted the air is and how risky it is for health.";
  }
  if (detail === "medium") {
    return "AQI (Air Quality Index) converts pollution levels (like PM2.5, PM10, ozone, nitrogen dioxide, and others) into a scale from clean to hazardous.\nLow AQI means cleaner air and low health risk, while higher AQI indicates dirtier air and increasing risk, especially for children, the elderly, and people with heart or lung disease.";
  }
  return "AQI (Air Quality Index) is a standardized scale that translates measured air pollutants, such as fine particles (PM2.5), coarse particles (PM10), ozone, nitrogen dioxide, sulphur dioxide, and carbon monoxide, into a simple number and category like Good, Moderate, or Unhealthy.\nEach pollutant is first converted to a sub‑index using official breakpoints, and the highest of these becomes the overall AQI, which aligns with health guidance.\nThis allows people to quickly understand when air is clean enough for outdoor activities and when to reduce exposure, use masks, or stay indoors, especially for sensitive groups such as children, pregnant women, and people with asthma or heart problems.";
}

const AQIChatbot = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { language, setLanguage } = useSettings();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: 1, 
      text: language === 'hi' 
        ? "नमस्ते! मुझसे AQI, मौसम, या किसी भी शहर के वायु गुणवत्ता डेटा के बारे में पूछें!"
        : "Hello! Ask me about AQI, weather, or air quality data for any city, country, or state worldwide!", 
      sender: 'bot' 
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    setMessages([{
      id: 1,
      text: language === 'hi' 
        ? "नमस्ते! मुझसे AQI, मौसम, या किसी भी शहर के वायु गुणवत्ता डेटा के बारे में पूछें!"
        : "Hello! Ask me about AQI, weather, or air quality data for any city, country, or state worldwide!",
      sender: 'bot'
    }]);
  }, [language]);

  const appendMessage = (text: string, sender: 'user' | 'bot', sources?: string[]) => {
    const newMessage: Message = {
      id: Date.now(),
      text,
      sender,
      sources
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleQuestion = async (question: string): Promise<string> => {
    const { type, detail } = detectIntent(question);
    
    if (type === "general") {
      if (detail === "short") {
        return language === 'hi' 
          ? "यह सहायक AQI और मौसम पर केंद्रित है। 'AQI क्या है?' या 'हैदराबाद में AQI' जैसे प्रश्न पूछें।"
          : "This assistant is focused on AQI and weather. Try asking something like 'What is AQI?' or 'AQI in Hyderabad now'.";
      }
      return language === 'hi'
        ? "यह सहायक वायु गुणवत्ता और मौसम प्रश्नों के लिए विशेषज्ञ है। आप किसी शहर में AQI, वर्तमान मौसम, या 'PM2.5 क्या है?' जैसे स्पष्टीकरण पूछ सकते हैं।"
        : "This assistant is specialized for air quality and weather questions. You can ask about AQI in a city, current weather, or explanations like 'What is PM2.5?'.";
    }

    if (type === "explain-aqi") {
      return formatExplainAQI(detail);
    }

    const city = extractCity(question);
    
    try {
      // Use geocode-location to get coordinates
      const { data: geoData, error: geoError } = await supabase.functions.invoke('geocode-location', {
        body: { query: city }
      });

      if (geoError || !geoData?.results?.length) {
        throw new Error("City not found");
      }

      const { lat, lon, name: cityName } = geoData.results[0];

      // Fetch environmental data
      const { data, error } = await supabase.functions.invoke('fetch-environmental-data', {
        body: { lat, lon, city: cityName, type }
      });

      if (error) throw error;

      const { weather, aqi } = data;

      if (type === "aqi" && aqi?.list?.[0]) {
        const aqiNum = aqi.list[0].main.aqi;
        const comps = aqi.list[0].components;
        return formatAQIAnswer(detail, cityName || city, aqiNum, comps);
      } else if (type === "weather" && weather) {
        return formatWeatherAnswer(detail, cityName || city, weather);
      } else if (type === "aqi-weather" && aqi?.list?.[0] && weather) {
        const aqiNum = aqi.list[0].main.aqi;
        const comps = aqi.list[0].components;
        const part1 = formatAQIAnswer(detail, cityName || city, aqiNum, comps);
        const part2 = formatWeatherAnswer(detail, cityName || city, weather);
        return part1 + "\n\n" + part2;
      }

      throw new Error("Could not fetch data for this location");
    } catch (err) {
      console.error('Error fetching data:', err);
      return language === 'hi'
        ? `क्षमा करें, "${city}" के लिए डेटा प्राप्त करने में समस्या हुई। कृपया शहर का नाम सही लिखें और पुनः प्रयास करें।`
        : `Sorry, I couldn't fetch data for "${city}". Please check the city name and try again.`;
    }
  };

  const sendMessage = async (messageText?: string) => {
    const userText = messageText || inputValue.trim();
    if (!userText) return;

    appendMessage(userText, 'user');
    setInputValue("");
    setIsThinking(true);

    try {
      const answer = await handleQuestion(userText);
      appendMessage(answer, 'bot');
    } catch (error) {
      console.error('Chat error:', error);
      appendMessage(
        language === 'hi'
          ? "क्षमा करें, मुझे एक त्रुटि का सामना करना पड़ा। कृपया पुनः प्रयास करें।"
          : "Sorry, I encountered an error. Please try again.", 
        'bot'
      );
      toast({
        title: "Error",
        description: "Failed to process your question.",
        variant: "destructive",
      });
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isThinking) {
      sendMessage();
    }
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader className="text-center pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1 justify-center">
            <MessageCircle className="h-6 w-6 text-primary" />
            <CardTitle>
              {language === 'hi' ? 'AQI और मौसम AI सहायक' : 'AQI & Weather AI Assistant'}
            </CardTitle>
          </div>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-[100px]">
              <Globe className="h-4 w-4 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">EN</SelectItem>
              <SelectItem value="hi">हि</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-muted-foreground text-sm">
          {language === 'hi' 
            ? 'किसी भी शहर, देश या राज्य के लिए वास्तविक AQI और मौसम डेटा प्राप्त करें'
            : 'Get real AQI and weather data for any city, country, or state worldwide'}
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {/* Quick action pills */}
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {quickQuestions.map((q) => (
            <button
              key={q.label}
              onClick={() => sendMessage(q.query)}
              disabled={isThinking}
              className="text-xs px-3 py-1.5 rounded-full bg-background border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors disabled:opacity-50"
            >
              {q.label}
            </button>
          ))}
        </div>

        {/* Chat Box */}
        <div className="h-80 overflow-y-auto p-4 border-y border-border/30 bg-background/50">
          {messages.map((message) => (
            <div key={message.id} className={`mb-4 flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] px-4 py-2 rounded-xl whitespace-pre-line text-sm leading-relaxed ${
                message.sender === 'user' 
                  ? 'bg-primary text-primary-foreground rounded-br-sm' 
                  : 'bg-muted text-foreground rounded-bl-sm'
              }`}>
                {message.text}
                {message.sources && message.sources.length > 0 && (
                  <p className="text-xs mt-2 opacity-70 border-t pt-2">
                    📚 {message.sources.join(', ')}
                  </p>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
          {isThinking && (
            <div className="mb-4 flex justify-start">
              <div className="bg-muted text-muted-foreground px-4 py-2 rounded-xl rounded-bl-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">
                  {language === 'hi' ? 'डेटा प्राप्त कर रहा हूं...' : 'Analysing & fetching data...'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Chat Input */}
        <div className="p-4">
          <div className="flex gap-2 mb-2">
            <VoiceInput 
              onTranscript={(transcript) => sendMessage(transcript)}
              language={language}
            />
            <Input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={language === 'hi'
                ? "जैसे 'मुंबई में AQI' या 'लंदन का मौसम'"
                : "Try 'AQI in Mumbai' or 'Weather in London now'"}
              className="flex-1 rounded-full"
              disabled={isThinking}
            />
            <Button 
              onClick={() => sendMessage()} 
              disabled={isThinking || !inputValue.trim()}
              size="icon"
              className="rounded-full"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-center text-muted-foreground">
            {language === 'hi'
              ? 'उदाहरण: "AQI क्या है?", "दिल्ली में AQI", "न्यूयॉर्क का मौसम"'
              : 'Examples: "What is AQI?", "AQI in Delhi now", "Weather in New York"'}
          </p>
          {!user && (
            <p className="text-xs text-center text-muted-foreground mt-1">
              {language === 'hi'
                ? 'चैट इतिहास सहेजने के लिए साइन इन करें'
                : 'Sign in to save chat history'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default AQIChatbot;
