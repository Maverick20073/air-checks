import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { VoiceInput } from "@/components/VoiceInput";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

const AIAssistant = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { language } = useSettings();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const appendMessage = (text: string, sender: 'user' | 'bot') => {
    const newMessage: Message = {
      id: Date.now(),
      text,
      sender
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const sendMessage = async (messageText?: string) => {
    const userText = messageText || inputValue.trim();
    if (!userText || isThinking) return;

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
    <div className="min-h-screen" style={{ backgroundColor: '#eff6ff' }}>
      {/* Navigation */}
      <nav className="w-full px-4 py-3 flex justify-center gap-10 shadow-lg" style={{ backgroundColor: '#1f2937' }}>
        <a className="text-white font-bold hover:text-yellow-400 transition" href="/">Home</a>
        <a className="text-white font-bold hover:text-yellow-400 transition" href="/about">About</a>
        <a className="text-white font-bold hover:text-yellow-400 transition" href="/ai">AI Assistant</a>
        <a className="text-white font-bold hover:text-yellow-400 transition" href="/contact">Contact</a>
      </nav>

      {/* Back Button and Chat Interface */}
      <div className="mx-auto max-w-4xl mt-10 px-4">
        <Button 
          className="mb-6 px-5 py-2 rounded-lg text-white hover:bg-yellow-500 transition"
          style={{ backgroundColor: '#374151' }}
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        
        {/* Chat Interface */}
        <div className="bg-white shadow-xl rounded-xl overflow-hidden">
          <div 
            className="overflow-y-auto p-6" 
            style={{ height: '60vh' }}
            id="chat-messages"
          >
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500">
                <p className="text-lg">Start a conversation with the AI assistant...</p>
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <div 
                    key={message.id} 
                    className={`mb-2 p-3 rounded-lg w-fit max-w-lg ${
                      message.sender === 'user' 
                        ? 'ml-auto text-gray-800' 
                        : 'mr-auto text-gray-800'
                    }`}
                    style={{ 
                      backgroundColor: message.sender === 'user' ? '#dbeafe' : '#f3f4f6'
                    }}
                  >
                    {message.text}
                  </div>
                ))}
                {isThinking && (
                  <div className="mb-2 p-3 rounded-lg w-fit max-w-lg mr-auto text-gray-800" style={{ backgroundColor: '#f3f4f6' }}>
                    <div className="flex items-center gap-2">
                      <span>AI is thinking</span>
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#2563eb' }}></div>
                        <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#2563eb', animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: '#2563eb', animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>
          <div className="flex border-t border-gray-200">
            <input 
              id="chat-input" 
              className="flex-1 p-4 text-lg outline-none" 
              placeholder="Type your message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isThinking}
            />
            <button 
              className="text-white px-6 py-4 hover:bg-blue-800 transition"
              style={{ backgroundColor: '#2563eb' }}
              onClick={() => sendMessage()}
              disabled={isThinking || !inputValue.trim()}
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
