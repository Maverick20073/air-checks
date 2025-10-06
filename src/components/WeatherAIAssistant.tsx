import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Mic, MicOff, Send } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface Message {
  type: 'user' | 'ai';
  text: string;
}

export const WeatherAIAssistant = () => {
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [continuousMode, setContinuousMode] = useState(false);
  const { toast } = useToast();
  const recognitionRef = useRef<any>(null);
  const isProcessingRef = useRef(false);

  // Setup continuous voice recognition
  useEffect(() => {
    if (!('webkitSpeechRecognition' in window)) {
      return;
    }

    recognitionRef.current = new (window as any).webkitSpeechRecognition();
    recognitionRef.current.lang = 'en-US';
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;

    recognitionRef.current.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      console.log('Voice input received:', transcript);
      setQuery(transcript);
      
      if (continuousMode && !isProcessingRef.current) {
        // Auto-process in continuous mode
        handleAskAI(transcript);
      }
    };

    recognitionRef.current.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setListening(false);
      
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        toast({
          title: "Voice Error",
          description: "Voice recognition failed. Please try again.",
          variant: "destructive",
        });
      }
    };

    recognitionRef.current.onend = () => {
      setListening(false);
      
      // Auto-restart in continuous mode if not processing
      if (continuousMode && !isProcessingRef.current && !loading) {
        setTimeout(() => {
          if (continuousMode && recognitionRef.current) {
            try {
              recognitionRef.current.start();
              setListening(true);
            } catch (err) {
              console.error('Failed to restart recognition:', err);
            }
          }
        }, 500);
      }
    };

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [continuousMode, loading]);

  // Start/stop continuous listening based on mode
  useEffect(() => {
    if (continuousMode && !listening && !loading && recognitionRef.current) {
      try {
        recognitionRef.current.start();
        setListening(true);
        toast({
          title: "Listening Started",
          description: "Speak your question about the weather.",
        });
      } catch (err) {
        console.error('Failed to start recognition:', err);
      }
    } else if (!continuousMode && listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
  }, [continuousMode]);

  const handleStartListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      toast({
        title: "Not Supported",
        description: "Voice recognition is not supported in your browser.",
        variant: "destructive",
      });
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.start();
        setListening(true);
      }
    } catch (err) {
      console.error('Failed to start recognition:', err);
      toast({
        title: "Error",
        description: "Failed to start voice recognition.",
        variant: "destructive",
      });
    }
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

  const handleAskAI = async (voiceQuery?: string) => {
    const questionText = voiceQuery || query;
    
    if (!questionText.trim()) {
      toast({
        title: "Empty Query",
        description: "Please enter a question about the weather.",
        variant: "destructive",
      });
      return;
    }

    isProcessingRef.current = true;
    setLoading(true);
    const userMessage = questionText;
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
      isProcessingRef.current = false;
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
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div className="flex items-center space-x-2">
            <Switch
              id="continuous-mode"
              checked={continuousMode}
              onCheckedChange={setContinuousMode}
              disabled={loading}
            />
            <Label htmlFor="continuous-mode" className="cursor-pointer">
              Continuous Voice Mode
            </Label>
          </div>
          {continuousMode && listening && (
            <span className="text-sm text-primary animate-pulse">
              🎤 Listening...
            </span>
          )}
        </div>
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
            disabled={loading || continuousMode}
          >
            {listening ? (
              <Mic className="h-4 w-4 text-destructive animate-pulse" />
            ) : (
              <MicOff className="h-4 w-4" />
            )}
          </Button>
          <Button
            onClick={() => handleAskAI()}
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
        
        {!continuousMode && listening && (
          <p className="text-sm text-muted-foreground animate-pulse">
            🎤 Listening... (Manual mode)
          </p>
        )}
        
        {continuousMode && (
          <p className="text-xs text-muted-foreground">
            💡 Tip: Speak your question and it will be processed automatically
          </p>
        )}
      </CardContent>
    </Card>
  );
};
