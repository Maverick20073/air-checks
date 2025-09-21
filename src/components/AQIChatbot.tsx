import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Send } from "lucide-react";

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

const AQIChatbot = () => {
  const [messages, setMessages] = useState<Message[]>([]);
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

    // Simulate AI response with AQI-related responses
    setTimeout(() => {
      const responses = [
        "The Air Quality Index (AQI) is a scale from 0-500 that measures air pollution levels.",
        "Good AQI (0-50) means air quality is satisfactory with little to no health risk.",
        "Moderate AQI (51-100) may cause minor breathing discomfort for sensitive individuals.",
        "Unhealthy for Sensitive Groups (101-150) may cause breathing problems for people with lung disease.",
        "Stay indoors when AQI exceeds 200 and avoid outdoor activities.",
        "PM2.5 particles are the most dangerous as they can penetrate deep into lungs.",
        "Check your local AQI before planning outdoor activities, especially exercise.",
        "N95 masks can help filter out harmful particles when AQI is high.",
        "Air purifiers with HEPA filters are effective for indoor air quality improvement.",
        "Children and elderly people are more sensitive to air pollution effects."
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      appendMessage(randomResponse, 'bot');
      setIsThinking(false);
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <MessageCircle className="h-6 w-6 text-primary" />
          AQI Assistant Chatbot
        </CardTitle>
        <p className="text-muted-foreground">Ask me anything about air quality and health recommendations</p>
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
                <div className={`max-w-[75%] px-4 py-2 rounded-lg ${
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
                  <div className="animate-pulse">Thinking...</div>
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
            placeholder="Ask about AQI, pollution, health effects..."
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