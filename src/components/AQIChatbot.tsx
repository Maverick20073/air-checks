import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

const AQIChatbot = () => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: 1, 
      text: "Hello! I'm your AI-powered AQI Assistant. Ask me about air quality, health effects, or request real-time AQI data for any city!", 
      sender: 'bot' 
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const appendMessage = (text: string, sender: 'user' | 'bot') => {
    const newMessage: Message = {
      id: Date.now(),
      text,
      sender
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const sendMessage = async () => {
    const userText = inputValue.trim();
    if (!userText) return;

    appendMessage(userText, 'user');
    setInputValue("");
    setIsThinking(true);

    try {
      const { data, error } = await supabase.functions.invoke('aqi-chat', {
        body: { message: userText }
      });

      if (error) {
        console.error('Function error:', error);
        throw error;
      }

      if (data?.error) {
        if (data.error.includes('Rate limit')) {
          toast({
            title: "Rate Limit Exceeded",
            description: "Please wait a moment before sending another message.",
            variant: "destructive",
          });
          appendMessage("I'm experiencing high traffic. Please wait a moment and try again.", 'bot');
        } else if (data.error.includes('Payment required')) {
          toast({
            title: "Credits Required",
            description: "AI credits are needed to continue.",
            variant: "destructive",
          });
          appendMessage("AI features require credits. Please contact support.", 'bot');
        } else {
          appendMessage("I encountered an issue. Please try again.", 'bot');
        }
      } else {
        appendMessage(data.reply || "I couldn't generate a response.", 'bot');
      }
    } catch (error) {
      console.error('Chat error:', error);
      appendMessage("Sorry, I encountered an error. Please try again.", 'bot');
      toast({
        title: "Connection Error",
        description: "Failed to connect to AI assistant.",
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
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <MessageCircle className="h-6 w-6 text-primary" />
          AI AQI Assistant
        </CardTitle>
        <p className="text-muted-foreground">Powered by real AI with live air quality data</p>
      </CardHeader>
      <CardContent className="p-0">
        {/* Chat Box */}
        <div className="h-80 overflow-y-auto p-4 border-b border-border/30 bg-background/50">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground space-y-2">
              <MessageCircle className="h-12 w-12 opacity-50" />
              <p className="text-center">Ask me about AQI levels, health effects, or protection tips!</p>
            </div>
          ) : (
            messages.map((message) => (
              <div key={message.id} className={`mb-4 flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] px-4 py-2 rounded-lg whitespace-pre-line ${
                  message.sender === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {message.text}
                </div>
              </div>
            ))
          )}
          {isThinking && (
            <div className="mb-4 flex justify-start">
              <div className="bg-muted text-muted-foreground px-4 py-2 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="animate-pulse">AI is thinking...</div>
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Chat Input */}
        <div className="p-4 flex gap-2">
          <Input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Try 'What's the AQI in London?' or 'How to protect from pollution?'"
            className="flex-1"
            disabled={isThinking}
          />
          <Button 
            onClick={sendMessage} 
            disabled={isThinking || !inputValue.trim()}
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AQIChatbot;