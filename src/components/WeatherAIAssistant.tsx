import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Mic, Send } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Message {
  type: 'user' | 'ai';
  text: string;
}

export const WeatherAIAssistant = () => {
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const { toast } = useToast();

  const handleStartListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      toast({
        title: "Not Supported",
        description: "Voice recognition is not supported in your browser.",
        variant: "destructive",
      });
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      setListening(false);
    };

    recognition.onerror = () => {
      setListening(false);
      toast({
        title: "Error",
        description: "Voice recognition failed. Please try again.",
        variant: "destructive",
      });
    };

    recognition.onend = () => setListening(false);
    
    recognition.start();
    setListening(true);
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleAskAI = async () => {
    if (!query.trim()) return;

    setLoading(true);
    const userMessage = query;
    setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
    setQuery("");

    try {
      // Get location from browser
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Geolocation not supported"));
        }
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      // Fetch weather and AQI data
      const today = new Date();
      const startDate = new Date(today.getFullYear(), 0, 1);
      const formattedStartDate = startDate.toISOString().split("T")[0].replace(/-/g, "");
      const formattedEndDate = today.toISOString().split("T")[0].replace(/-/g, "");

      const { data: envData, error: envError } = await supabase.functions.invoke(
        "fetch-environmental-data",
        {
          body: {
            lat,
            lon,
            startDate: formattedStartDate,
            endDate: formattedEndDate,
          },
        }
      );

      if (envError) throw envError;

      // Call AI for analysis
      const { data: aiData, error: aiError } = await supabase.functions.invoke(
        "weather-ai-chat",
        {
          body: {
            weatherData: envData,
            aqiData: envData,
            userQuery: userMessage,
          },
        }
      );

      if (aiError) throw aiError;

      const aiResponse = aiData.response;
      setMessages(prev => [...prev, { type: 'ai', text: aiResponse }]);
      
      // Speak the AI response
      speak(aiResponse);

    } catch (error: any) {
      console.error("Error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to get AI response.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAskAI();
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>AI Weather & AQI Assistant</CardTitle>
        <CardDescription>
          Ask about weather, air quality, science, or health recommendations
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ScrollArea className="h-[400px] w-full rounded-md border p-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Start a conversation by asking about the weather!
              </p>
            ) : (
              messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      msg.type === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>

        <div className="flex gap-2">
          <Input
            placeholder="Ask about weather, AQI, science, or health..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
            className="flex-1"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={handleStartListening}
            disabled={listening || loading}
          >
            <Mic className={`h-4 w-4 ${listening ? 'text-destructive' : ''}`} />
          </Button>
          <Button
            onClick={handleAskAI}
            disabled={loading || !query.trim()}
            size="icon"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        
        {listening && (
          <p className="text-sm text-muted-foreground animate-pulse">
            Listening...
          </p>
        )}
      </CardContent>
    </Card>
  );
};
