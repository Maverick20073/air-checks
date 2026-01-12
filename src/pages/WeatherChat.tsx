import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Send, ArrowLeft, Bot, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  type: 'user' | 'ai';
  text: string;
}

// Convert messages to API format for conversation history
const convertToAPIFormat = (messages: Message[]) => {
  return messages
    .filter(msg => msg.type !== 'ai' || !msg.text.includes("Hi! I'm your")) // Skip initial greeting
    .map(msg => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.text
    }));
};

const WeatherChat = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([
    { 
      type: 'ai', 
      text: "Hi! I'm your Smart AI Assistant. Ask me anything about weather, air quality, or any general questions!\n\nTry asking:\n• \"What's the weather in Tokyo?\"\n• \"Explain quantum physics simply\"\n• \"What's 15% of 847?\"" 
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = "24px";
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    
    // Add user message to state
    const newUserMessage: Message = { type: 'user', text: userMessage };
    setMessages(prev => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      // Build conversation history including the new message
      const conversationHistory = [
        ...convertToAPIFormat(messages),
        { role: 'user', content: userMessage }
      ];

      console.log('Sending conversation with', conversationHistory.length, 'messages');

      const { data, error } = await supabase.functions.invoke('openweather-chat', {
        body: { messages: conversationHistory }
      });

      if (error) {
        // Handle rate limit and payment errors
        if (error.message?.includes('429') || error.message?.includes('Rate limit')) {
          throw new Error('Rate limit exceeded. Please wait a moment and try again.');
        }
        if (error.message?.includes('402') || error.message?.includes('credits')) {
          throw new Error('AI credits depleted. Please contact support.');
        }
        throw error;
      }

      if (data?.response) {
        setMessages(prev => [...prev, { type: 'ai', text: data.response }]);
      } else if (data?.error) {
        throw new Error(data.error);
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
        text: "Sorry, I couldn't process that request. Please try again." 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-layout">
      {/* Header */}
      <header className="chat-header">
        <button 
          onClick={() => navigate(-1)}
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <Bot className="w-4 h-4 text-primary-foreground" />
          </div>
          <h1>Smart AI Assistant</h1>
        </div>
      </header>

      {/* Messages */}
      <div className="chat-messages-container">
        <div className="chat-messages-inner">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`chat-message ${message.type === 'user' ? 'user' : 'ai'}`}
            >
              {message.type === 'ai' && (
                <div className="chat-message-avatar ai">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}
              <div className="chat-message-content whitespace-pre-wrap">
                {message.text}
              </div>
              {message.type === 'user' && (
                <div className="chat-message-avatar user">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}
          
          {/* Typing Indicator */}
          {isLoading && (
            <div className="chat-message ai">
              <div className="chat-message-avatar ai">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="chat-message-content">
                <div className="typing-indicator">
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="chat-input-container">
        <div className="chat-input-inner">
          <div className="chat-input-wrapper">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything..."
              disabled={isLoading}
              className="chat-input-field"
              rows={1}
            />
            <button 
              onClick={handleSend} 
              disabled={isLoading || !input.trim()}
              className="chat-send-button"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
};

export default WeatherChat;
