import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

const Index = () => {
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
        "Check your local AQI before planning outdoor activities, especially exercise."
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Navbar */}
      <nav className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm border-b border-border/30">
        <div className="container mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="font-bold text-xl text-primary">Air Check</div>
            <div className="flex gap-6 items-center">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">Home</a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">AQI Info</a>
              <Button variant="outline" size="sm">Get Updates</Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <section className="text-center mb-12">
            <div className="mb-6">
              <h1 className="text-4xl font-bold text-foreground mb-2">Welcome to Air Check</h1>
              <h2 className="text-xl text-muted-foreground mb-4">Track AQI & Air Quality Anytime</h2>
            </div>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Get instant air quality insights and ask our AI chatbot about AQI levels, pollution effects, and health recommendations.
            </p>
          </section>

          {/* Chat Interface */}
          <section className="mb-12">
            <h3 className="text-2xl font-semibold text-center mb-6">Live AQI Chatbot</h3>
            <Card className="max-w-2xl mx-auto">
              <CardContent className="p-0">
                {/* Chat Box */}
                <div className="h-80 overflow-y-auto p-4 border-b border-border/30 bg-background/50">
                  {messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      Ask me anything about air quality and AQI!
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
                        Thinking...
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
                    placeholder="Ask about AQI..."
                    className="flex-1"
                    disabled={isThinking}
                  />
                  <Button onClick={sendMessage} disabled={isThinking || !inputValue.trim()}>
                    Send
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Subscribe Section */}
          <section className="mb-12">
            <Card className="max-w-2xl mx-auto">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">Stay Updated</CardTitle>
                <p className="text-muted-foreground">Get AQI alerts straight to your inbox</p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input type="text" placeholder="Your name" />
                  <Input type="email" placeholder="Email address" />
                  <Button className="w-full">Subscribe</Button>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 py-8 bg-background/50">
        <div className="container mx-auto px-4 text-center">
          <div className="flex justify-center gap-4 text-sm text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
            <span>•</span>
            <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;