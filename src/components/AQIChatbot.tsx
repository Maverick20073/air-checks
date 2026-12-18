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
}

const quickQuestions = [
  { label: 'What is AQI?', query: 'What is AQI?' },
  { label: 'Hyderabad now', query: 'AQI and weather in Hyderabad now' },
  { label: 'PM2.5 health', query: 'Explain PM2.5 health effects' },
  { label: 'Delhi weather', query: 'Weather in Delhi now' },
];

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

  const appendMessage = (text: string, sender: 'user' | 'bot') => {
    const newMessage: Message = {
      id: Date.now(),
      text,
      sender
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleQuestion = async (question: string): Promise<string> => {
    // Call the aqi-chat edge function
    const { data, error } = await supabase.functions.invoke('aqi-chat', {
      body: { question }
    });

    if (error) {
      console.error('Error calling aqi-chat:', error);
      throw error;
    }

    return data?.answer || "Sorry, I couldn't process your question.";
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
              disabled={isThinking}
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
