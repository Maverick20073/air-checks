import { useState, useEffect } from "react";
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
    try {
      if ('speechSynthesis' in window && text) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.lang = 'en-US';
        
        utterance.onerror = (event) => {
          console.error('Speech synthesis error:', event);
        };
        
        window.speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error('Error in speak function:', error);
    }
  };

  // Cleanup speech synthesis on unmount
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleAskAI = async () => {
    if (!query.trim()) {
      toast({
        title: "Empty Query",
        description: "Please enter a question about the weather.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    const userMessage = query;
    setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
    setQuery("");

    try {
      // Get location from browser
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Geolocation is not supported by your browser"));
          return;
        }
        
        const timeoutId = setTimeout(() => {
          reject(new Error("Location request timed out"));
        }, 10000);
        
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(timeoutId);
            resolve(pos);
          },
          (err) => {
            clearTimeout(timeoutId);
            reject(new Error("Unable to retrieve your location. Please enable location permissions."));
          }
        );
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

      if (envError) {
        console.error("Environmental data error:", envError);
        throw new Error("Failed to fetch weather data. Please try again.");
      }

      if (!envData) {
        throw new Error("No environmental data received");
      }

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

      if (aiError) {
        console.error("AI chat error:", aiError);
        throw new Error("Failed to get AI response. Please try again.");
      }

      if (!aiData || !aiData.response) {
        throw new Error("No response from AI assistant");
      }

      const aiResponse = aiData.response;
      setMessages(prev => [...prev, { type: 'ai', text: aiResponse }]);
      
      // Speak the AI response
      try {
        speak(aiResponse);
      } catch (speechError) {
        console.error("Speech synthesis error:", speechError);
        // Don't fail the whole request if speech fails
      }

    } catch (error: any) {
      console.error("Error in handleAskAI:", error);
      const errorMessage = error.message || "An unexpected error occurred. Please try again.";
      
      setMessages(prev => [...prev, { 
        type: 'ai', 
        text: `Sorry, I encountered an error: ${errorMessage}` 
      }]);
      
      toast({
        title: "Error",
        description: errorMessage,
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
