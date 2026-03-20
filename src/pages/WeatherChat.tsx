import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Send, ArrowLeft, Bot, User, Plus, Mic, MicOff, Paperclip } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  type: 'user' | 'ai';
  text: string;
  files?: string[];
}

// Convert messages to API format for conversation history
const convertToAPIFormat = (messages: Message[]) => {
  return messages
    .filter(msg => msg.type !== 'ai' || !msg.text.includes("Hi! I'm your")) // Skip initial greeting
    .map(msg => ({
      role: msg.type === 'user' ? 'user' : 'assistant',
      content: msg.files?.length 
        ? `${msg.text}\n[Uploaded files: ${msg.files.join(", ")}]`
        : msg.text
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
  const [isListening, setIsListening] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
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

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';
      recognitionRef.current.maxAlternatives = 1;

      let hasProcessedResult = false;

      recognitionRef.current.onresult = (event: any) => {
        if (hasProcessedResult) return;
        hasProcessedResult = true;
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        hasProcessedResult = false;
        setIsListening(false);
        toast({
          title: "Microphone Error",
          description: "Could not access microphone. Please check permissions.",
          variant: "destructive"
        });
      };

      recognitionRef.current.onend = () => {
        hasProcessedResult = false;
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [toast]);

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    const fileNames = Array.from(files).map(f => f.name);
    setUploadedFiles(prev => [...prev, ...fileNames]);
    
    toast({
      title: "Files Attached",
      description: `${fileNames.length} file(s) ready to send`
    });

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Toggle microphone
  const toggleMicrophone = () => {
    if (!recognitionRef.current) {
      toast({
        title: "Not Supported",
        description: "Speech recognition is not supported in your browser.",
        variant: "destructive"
      });
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !uploadedFiles.length) || isLoading) return;

    const userMessage = input.trim() || (uploadedFiles.length ? "Please analyze these files" : "");
    const currentFiles = [...uploadedFiles];
    setInput("");
    setUploadedFiles([]);
    
    // Add user message to state with files
    const newUserMessage: Message = { 
      type: 'user', 
      text: userMessage,
      files: currentFiles.length ? currentFiles : undefined
    };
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
                {message.files && message.files.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {message.files.map((file, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 bg-background/50 text-xs rounded">
                        <Paperclip className="w-3 h-3" />
                        {file}
                      </span>
                    ))}
                  </div>
                )}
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
          {/* Uploaded files preview */}
          {uploadedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2 px-1">
              {uploadedFiles.map((file, idx) => (
                <span 
                  key={idx} 
                  className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-xs rounded-full"
                >
                  <Paperclip className="w-3 h-3" />
                  {file}
                  <button
                    onClick={() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))}
                    className="ml-1 hover:text-destructive"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          
          <div className="chat-input-wrapper">
            {/* File upload button */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              multiple
              accept="image/*,.pdf,.txt,.doc,.docx"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Attach files"
            >
              <Plus className="w-5 h-5" />
            </button>

            {/* Microphone button */}
            <button
              onClick={toggleMicrophone}
              disabled={isLoading}
              className={`p-2 rounded-full transition-colors ${
                isListening 
                  ? 'bg-destructive text-destructive-foreground animate-pulse' 
                  : 'hover:bg-muted text-muted-foreground hover:text-foreground'
              }`}
              aria-label={isListening ? "Stop listening" : "Start voice input"}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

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
              disabled={isLoading || (!input.trim() && !uploadedFiles.length)}
              className="chat-send-button"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground text-center mt-2">
            {isListening ? "🎤 Listening..." : "Press Enter to send, Shift+Enter for new line"}
          </p>
        </div>
      </div>
    </div>
  );
};

export default WeatherChat;
