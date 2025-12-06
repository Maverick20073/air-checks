import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { X, Send, Sparkles, Loader2, MessageSquare, Plus, Trash2, MapPin } from "lucide-react";
import { useTheme } from "next-themes";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'assistant';
  created_at: string;
}

interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

const AIAssistant = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  // Load conversations on mount
  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user]);

  // Load messages when conversation changes
  useEffect(() => {
    if (currentConversationId) {
      loadMessages(currentConversationId);
    } else {
      setMessages([]);
    }
  }, [currentConversationId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [inputValue]);

  const loadConversations = async () => {
    const { data, error } = await supabase
      .from('ai_conversations')
      .select('*')
      .order('updated_at', { ascending: false });
    
    if (error) {
      console.error('Error loading conversations:', error);
    } else {
      setConversations(data || []);
    }
  };

  const loadMessages = async (conversationId: string) => {
    const { data, error } = await supabase
      .from('ai_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    
    if (error) {
      console.error('Error loading messages:', error);
    } else {
      const typedMessages: Message[] = (data || []).map(msg => ({
        id: msg.id,
        content: msg.content,
        sender: msg.sender as 'user' | 'assistant',
        created_at: msg.created_at
      }));
      setMessages(typedMessages);
    }
  };

  const createNewConversation = async (firstMessage: string): Promise<string | null> => {
    if (!user) return null;
    
    const title = firstMessage.slice(0, 50) + (firstMessage.length > 50 ? '...' : '');
    
    const { data, error } = await supabase
      .from('ai_conversations')
      .insert({
        user_id: user.id,
        title
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error creating conversation:', error);
      return null;
    }
    
    setConversations(prev => [data, ...prev]);
    return data.id;
  };

  const saveMessage = async (conversationId: string, content: string, sender: 'user' | 'assistant'): Promise<Message | null> => {
    const { data, error } = await supabase
      .from('ai_messages')
      .insert({
        conversation_id: conversationId,
        content,
        sender
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error saving message:', error);
      return null;
    }
    
    return {
      id: data.id,
      content: data.content,
      sender: data.sender as 'user' | 'assistant',
      created_at: data.created_at
    };
  };

  const updateConversationTimestamp = async (conversationId: string) => {
    await supabase
      .from('ai_conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);
  };

  const deleteConversation = async (conversationId: string) => {
    const { error } = await supabase
      .from('ai_conversations')
      .delete()
      .eq('id', conversationId);
    
    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete conversation",
        variant: "destructive",
      });
    } else {
      setConversations(prev => prev.filter(c => c.id !== conversationId));
      if (currentConversationId === conversationId) {
        setCurrentConversationId(null);
        setMessages([]);
      }
    }
  };

  const startNewChat = () => {
    setCurrentConversationId(null);
    setMessages([]);
    setShowSidebar(false);
  };

  const selectConversation = (conversationId: string) => {
    setCurrentConversationId(conversationId);
    setShowSidebar(false);
  };

  const sendMessage = async () => {
    const userText = inputValue.trim();
    if (!userText || isThinking) return;

    // For non-logged in users, just show a message
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to save your conversation history.",
      });
    }

    let conversationId = currentConversationId;
    
    // Create new conversation if needed
    if (!conversationId && user) {
      conversationId = await createNewConversation(userText);
      if (conversationId) {
        setCurrentConversationId(conversationId);
      }
    }

    // Add user message to UI immediately
    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      content: userText,
      sender: 'user',
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsThinking(true);

    // Save user message to database
    if (conversationId && user) {
      const savedUserMsg = await saveMessage(conversationId, userText, 'user');
      if (savedUserMsg) {
        setMessages(prev => prev.map(m => m.id === userMessage.id ? savedUserMsg : m));
      }
    }

    try {
      const { data, error } = await supabase.functions.invoke('gpt-assistant', {
        body: { 
          message: userText,
          browsing: true
        }
      });

      if (error) throw error;

      let replyText = "I couldn't generate a response.";
      
      if (data?.error) {
        if (data.error.includes('Rate limit')) {
          toast({
            title: "Rate Limit Exceeded",
            description: "Please wait a moment before sending another message.",
            variant: "destructive",
          });
          replyText = "I'm experiencing high traffic right now. Please wait a moment and try again.";
        } else if (data.error.includes('Payment required')) {
          toast({
            title: "Credits Required",
            description: "AI credits are needed to continue.",
            variant: "destructive",
          });
          replyText = "AI features require credits. Please check your account settings.";
        } else {
          replyText = "I encountered an issue processing your request. Please try again.";
        }
      } else {
        replyText = data.reply || replyText;
      }

      // Add assistant message to UI
      const assistantMessage: Message = {
        id: `temp-assistant-${Date.now()}`,
        content: replyText,
        sender: 'assistant',
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, assistantMessage]);

      // Save assistant message to database
      if (conversationId && user) {
        const savedAssistantMsg = await saveMessage(conversationId, replyText, 'assistant');
        if (savedAssistantMsg) {
          setMessages(prev => prev.map(m => m.id === assistantMessage.id ? savedAssistantMsg : m));
        }
        await updateConversationTimestamp(conversationId);
        await loadConversations();
      }
    } catch (error) {
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        content: "Sorry, I encountered an error. Please try again.",
        sender: 'assistant',
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
      toast({
        title: "Connection Error",
        description: "Failed to connect to AI assistant.",
        variant: "destructive",
      });
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (authLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex bg-background">
      {/* Mobile Sidebar Overlay */}
      {showSidebar && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-50 w-72 
        bg-card border-r transform transition-transform duration-200 ease-in-out
        ${showSidebar ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="flex flex-col h-full">
          <div className="p-4 border-b">
            <Button 
              onClick={startNewChat} 
              className="w-full justify-start gap-2"
              variant="outline"
            >
              <Plus className="w-4 h-4" />
              New Chat
            </Button>
          </div>
          
          <ScrollArea className="flex-1 p-2">
            {user ? (
              conversations.length > 0 ? (
                <div className="space-y-1">
                  {conversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`
                        group flex items-center gap-2 p-3 rounded-lg cursor-pointer
                        hover:bg-accent transition-colors
                        ${currentConversationId === conv.id ? 'bg-accent' : ''}
                      `}
                      onClick={() => selectConversation(conv.id)}
                    >
                      <MessageSquare className="w-4 h-4 shrink-0 text-muted-foreground" />
                      <span className="flex-1 truncate text-sm">{conv.title}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteConversation(conv.id);
                        }}
                      >
                        <Trash2 className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground p-4">
                  No conversations yet
                </p>
              )
            ) : (
              <div className="p-4 text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  Sign in to save your conversations
                </p>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => navigate('/auth')}
                >
                  Sign In
                </Button>
              </div>
            )}
          </ScrollArea>
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="sticky top-0 z-10 flex items-center justify-between px-4 md:px-6 py-4 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setShowSidebar(true)}
            >
              <MessageSquare className="w-5 h-5" />
            </Button>
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-semibold text-foreground">AI Assistant</h1>
              <p className="text-xs text-muted-foreground">Powered by advanced AI</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/')}
            className="hover:bg-accent"
          >
            <X className="w-5 h-5" />
          </Button>
        </header>

        {/* Chat Area */}
        <ScrollArea className="flex-1 px-4 md:px-6">
          <div className="max-w-3xl mx-auto py-8 space-y-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-primary/10">
                  <Sparkles className="w-10 h-10 text-primary" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold text-foreground">How can I help you today?</h2>
                  <p className="text-muted-foreground max-w-md">
                    Ask me anything about air quality, weather, health recommendations, or get personalized insights.
                  </p>
                </div>
                
                {/* Location Search */}
                <div className="w-full max-w-md space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    <span>Quick location search</span>
                  </div>
                  <LocationAutocomplete
                    onSelect={(location) => {
                      const query = `What's the weather and air quality in ${location.name}, ${location.country}?`;
                      setInputValue(query);
                    }}
                    placeholder="Search any city, state, or country..."
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 w-full max-w-2xl">
                  {[
                    "What's the weather in New York?",
                    "Air quality in Tokyo, Japan",
                    "Health tips for high pollution days",
                    "Compare weather: London vs Paris"
                  ].map((suggestion, i) => (
                    <Button
                      key={i}
                      variant="outline"
                      className="h-auto py-3 px-4 text-left justify-start whitespace-normal"
                      onClick={() => setInputValue(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 ${
                        message.sender === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    </div>
                  </div>
                ))}
                {isThinking && (
                  <div className="flex justify-start animate-fade-in">
                    <div className="max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-4 bg-muted">
                      <div className="flex items-center gap-1.5">
                        <span 
                          className="w-2 h-2 rounded-full bg-primary/70 animate-bounce" 
                          style={{ animationDelay: '0ms', animationDuration: '600ms' }}
                        />
                        <span 
                          className="w-2 h-2 rounded-full bg-primary/70 animate-bounce" 
                          style={{ animationDelay: '150ms', animationDuration: '600ms' }}
                        />
                        <span 
                          className="w-2 h-2 rounded-full bg-primary/70 animate-bounce" 
                          style={{ animationDelay: '300ms', animationDuration: '600ms' }}
                        />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="sticky bottom-0 border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
          <div className="max-w-3xl mx-auto px-4 md:px-6 py-4">
            <div className="flex items-end gap-2">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message... (Shift + Enter for new line)"
                className="min-h-[52px] max-h-[200px] resize-none"
                disabled={isThinking}
              />
              <Button
                onClick={sendMessage}
                disabled={isThinking || !inputValue.trim()}
                size="icon"
                className="h-[52px] w-[52px] shrink-0"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              AI can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;