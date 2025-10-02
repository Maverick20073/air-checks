import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Send, Globe } from "lucide-react";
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

const AQIChatbot = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { language, setLanguage } = useSettings();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: 1, 
      text: language === 'hi' 
        ? "नमस्ते! मैं आपका AI-संचालित AQI सहायक हूं। मुझसे वायु गुणवत्ता, स्वास्थ्य प्रभाव या किसी भी शहर के लिए वास्तविक समय AQI डेटा के बारे में पूछें!"
        : "Hello! I'm your AI-powered AQI Assistant. Ask me about air quality, health effects, or request real-time AQI data for any city!", 
      sender: 'bot' 
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    // Update welcome message when language changes
    setMessages([{
      id: 1,
      text: language === 'hi' 
        ? "नमस्ते! मैं आपका AI-संचालित AQI सहायक हूं। मुझसे वायु गुणवत्ता, स्वास्थ्य प्रभाव या किसी भी शहर के लिए वास्तविक समय AQI डेटा के बारे में पूछें!"
        : "Hello! I'm your AI-powered AQI Assistant. Ask me about air quality, health effects, or request real-time AQI data for any city!",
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

  const sendMessage = async (messageText?: string) => {
    const userText = messageText || inputValue.trim();
    if (!userText) return;

    appendMessage(userText, 'user');
    setInputValue("");
    setIsThinking(true);

    try {
      const { data, error } = await supabase.functions.invoke('aqi-chat', {
        body: { 
          message: userText,
          userId: user?.id,
          language: language
        }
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
          appendMessage(
            language === 'hi' 
              ? "मैं उच्च ट्रैफ़िक का अनुभव कर रहा हूं। कृपया एक क्षण प्रतीक्षा करें और पुनः प्रयास करें।"
              : "I'm experiencing high traffic. Please wait a moment and try again.", 
            'bot'
          );
        } else if (data.error.includes('Payment required')) {
          toast({
            title: "Credits Required",
            description: "AI credits are needed to continue.",
            variant: "destructive",
          });
          appendMessage(
            language === 'hi'
              ? "AI सुविधाओं के लिए क्रेडिट की आवश्यकता है। कृपया सहायता से संपर्क करें।"
              : "AI features require credits. Please contact support.", 
            'bot'
          );
        } else {
          appendMessage(
            language === 'hi'
              ? "मुझे एक समस्या का सामना करना पड़ा। कृपया पुनः प्रयास करें।"
              : "I encountered an issue. Please try again.", 
            'bot'
          );
        }
      } else {
        appendMessage(
          data.reply || (language === 'hi' ? "मैं प्रतिक्रिया उत्पन्न नहीं कर सका।" : "I couldn't generate a response."), 
          'bot',
          data.sources
        );
      }
    } catch (error) {
      console.error('Chat error:', error);
      appendMessage(
        language === 'hi'
          ? "क्षमा करें, मुझे एक त्रुटि का सामना करना पड़ा। कृपया पुनः प्रयास करें।"
          : "Sorry, I encountered an error. Please try again.", 
        'bot'
      );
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1 justify-center">
            <MessageCircle className="h-6 w-6 text-primary" />
            <CardTitle>
              {language === 'hi' ? 'AI AQI सहायक' : 'AI AQI Assistant'}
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
            ? 'वास्तविक AI द्वारा संचालित लाइव वायु गुणवत्ता डेटा के साथ'
            : 'Powered by real AI with live air quality data'}
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {/* Chat Box */}
        <div className="h-80 overflow-y-auto p-4 border-b border-border/30 bg-background/50">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground space-y-2">
              <MessageCircle className="h-12 w-12 opacity-50" />
              <p className="text-center">
                {language === 'hi'
                  ? 'मुझसे AQI स्तर, स्वास्थ्य प्रभाव या सुरक्षा युक्तियों के बारे में पूछें!'
                  : 'Ask me about AQI levels, health effects, or protection tips!'}
              </p>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <div key={message.id} className={`mb-4 flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] px-4 py-2 rounded-lg whitespace-pre-line ${
                    message.sender === 'user' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted text-muted-foreground'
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
            </>
          )}
          {isThinking && (
            <div className="mb-4 flex justify-start">
              <div className="bg-muted text-muted-foreground px-4 py-2 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="animate-pulse">
                    {language === 'hi' ? 'AI सोच रहा है...' : 'AI is thinking...'}
                  </div>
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
                ? "जैसे 'दिल्ली में AQI क्या है?' या 'प्रदूषण से कैसे बचें?'"
                : "Try 'What's the AQI in London?' or 'How to protect from pollution?'"}
              className="flex-1"
              disabled={isThinking}
            />
            <Button 
              onClick={() => sendMessage()} 
              disabled={isThinking || !inputValue.trim()}
              size="icon"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          {!user && (
            <p className="text-xs text-center text-muted-foreground">
              {language === 'hi'
                ? 'चैट इतिहास सहेजने और व्यक्तिगत सिफारिशें प्राप्त करने के लिए साइन इन करें'
                : 'Sign in to save chat history and get personalized recommendations'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default AQIChatbot;