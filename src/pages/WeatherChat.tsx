import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import BackButton from "@/components/BackButton";

interface Message {
  type: 'user' | 'ai';
  text: string;
}

const WeatherChat = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([
    { 
      type: 'ai', 
      text: "Hi! I'm your adaptive AQI & Weather AI. Ask simply for short answers, or explain for details.\n\nExamples:\n• 'Weather today' (short)\n• 'AQI in Mumbai' (medium)\n• 'Explain air quality components' (long)\n\nTip: Prefix with 'short:', 'medium:', or 'long:' to override automatic response length!" 
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('openweather-chat', {
        body: { query: userMessage }
      });

      if (error) throw error;

      if (data?.response) {
        let responseText = data.response;
        if (data.tier) {
          responseText += `\n\n📏 Response tier: ${data.tier}`;
        }
        setMessages(prev => [...prev, { type: 'ai', text: responseText }]);
      } else {
        throw new Error('No response from AI');
      }
    } catch (error: any) {
      console.error("Error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to get response. Please try again.",
        variant: "destructive"
      });
      setMessages(prev => [...prev, { 
        type: 'ai', 
        text: `Sorry, I couldn't process that request: ${error.message}. Try another city like 'London' or 'New York'.` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background/95 to-background/90 p-4 transition-all duration-300">
      <div className="container max-w-4xl mx-auto">
        <div className="mb-6">
          <BackButton onClick={() => navigate(-1)} />
        </div>

        <h1 className="text-3xl font-bold text-center mb-6 text-foreground transition-colors duration-300">
          🌤️ AQI & Weather AI Assistant
        </h1>

        <Card className="shadow-elegant transition-all duration-300">
          <ScrollArea 
            className="h-[60vh] p-4" 
            ref={scrollAreaRef}
          >
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-lg whitespace-pre-line transition-all duration-300 ${
                      message.type === 'user'
                        ? 'bg-primary text-primary-foreground ml-auto shadow-sm'
                        : 'bg-muted text-foreground shadow-sm'
                    }`}
                  >
                    {message.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex items-center gap-2 text-primary transition-colors duration-300">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI is thinking...</span>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-4 border-t transition-colors duration-300 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="E.g., 'Weather in Paris', 'Explain AQI', 'short: AQI Mumbai', 'long: Climate vs Weather'"
              disabled={isLoading}
              className="flex-1 transition-all duration-300"
            />
            <Button 
              onClick={handleSend} 
              disabled={isLoading || !input.trim()}
              size="icon"
              className="transition-all duration-300"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default WeatherChat;
