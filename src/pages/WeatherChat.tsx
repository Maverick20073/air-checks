import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
    <div className="lovable-ai-dashboard">
      <div className="chat-container">
        {/* Header */}
        <div className="flex items-center gap-4 p-4 border-b border-border bg-background">
          <BackButton onClick={() => navigate(-1)} />
          <h1 className="text-xl font-bold text-foreground">
            🌤️ AQI & Weather AI Assistant
          </h1>
        </div>

        {/* Messages */}
        <div className="chat-messages" ref={scrollAreaRef}>
          <div className="max-w-4xl mx-auto space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg whitespace-pre-line transition-all duration-300 ${
                    message.type === 'user'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted text-foreground shadow-sm'
                  }`}
                >
                  {message.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex items-center gap-2 text-primary">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>AI is thinking...</span>
              </div>
            )}
          </div>
        </div>

        {/* Input */}
        <div className="chat-input">
          <div className="max-w-4xl mx-auto flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="E.g., 'Weather in Paris', 'Explain AQI', 'short: AQI Mumbai'"
              disabled={isLoading}
              className="flex-1"
            />
            <Button 
              onClick={handleSend} 
              disabled={isLoading || !input.trim()}
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WeatherChat;
