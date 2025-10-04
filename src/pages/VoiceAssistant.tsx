import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mic, Send, Mail } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const VoiceAssistant = () => {
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [aqiResult, setAqiResult] = useState<{
    city: string;
    aqi: string;
    url: string;
    station?: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const navigate = useNavigate();

  // Voice Recognition
  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech Recognition not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    
    setIsListening(true);
    recognition.start();

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setCity(transcript);
      setIsListening(false);
      toast.success(`Heard: ${transcript}`);
    };

    recognition.onerror = () => {
      setIsListening(false);
      toast.error('Error recognizing voice. Please try again.');
    };

    recognition.onend = () => {
      setIsListening(false);
    };
  };

  // Text to Speech
  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Fetch AQI
  const getAQI = async () => {
    if (!city.trim()) {
      toast.error('Please enter a city name.');
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('get-aqi', {
        body: { city: city.trim() }
      });

      if (error) throw error;

      setAqiResult(data);
      
      if (data.aqi === "N/A") {
        speak(`Air quality data for ${data.city} is not available.`);
        toast.info(`AQI data for "${data.city}" not available.`);
      } else {
        speak(`The current air quality index for ${data.city} is ${data.aqi}.`);
        toast.success(`AQI for ${data.city}: ${data.aqi}`);
      }
    } catch (error: any) {
      console.error('Error fetching AQI:', error);
      toast.error('Failed to fetch AQI data');
    } finally {
      setIsLoading(false);
    }
  };

  // Send Email
  const sendMail = async () => {
    if (!email.trim()) {
      toast.error('Please enter an email address.');
      return;
    }

    if (!aqiResult) {
      toast.error('Please fetch AQI first.');
      return;
    }

    setIsLoading(true);
    try {
      const resultText = aqiResult.aqi === "N/A" 
        ? `AQI data for "${aqiResult.city}" not available.\nView more: ${aqiResult.url}`
        : `AQI for ${aqiResult.city}: ${aqiResult.aqi}\nStation: ${aqiResult.station || 'N/A'}\nView more: ${aqiResult.url}`;

      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to: email.trim(),
          subject: `AQI Report for ${aqiResult.city}`,
          body: resultText
        }
      });

      if (error) throw error;

      if (data.status === 'sent') {
        toast.success('Email sent successfully!');
        setEmail('');
      } else {
        throw new Error(data.error || 'Failed to send email');
      }
    } catch (error: any) {
      console.error('Error sending email:', error);
      toast.error(`Failed to send email: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#eff6ff' }}>
      {/* Navigation */}
      <nav className="w-full px-4 py-3 flex justify-center gap-10 shadow-lg" style={{ backgroundColor: '#1f2937' }}>
        <a className="text-white font-bold hover:text-yellow-400 transition cursor-pointer" onClick={() => navigate('/')}>Home</a>
        <a className="text-white font-bold hover:text-yellow-400 transition cursor-pointer" onClick={() => navigate('/about')}>About</a>
        <a className="text-white font-bold hover:text-yellow-400 transition cursor-pointer" onClick={() => navigate('/ai')}>AI Assistant</a>
        <a className="text-white font-bold hover:text-yellow-400 transition cursor-pointer" onClick={() => navigate('/voice-assistant')}>Voice Assistant</a>
        <a className="text-white font-bold hover:text-yellow-400 transition cursor-pointer" onClick={() => navigate('/contact')}>Contact</a>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-md">
        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl text-center">AQI Voice Assistant</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* City Input with Voice */}
            <div className="space-y-2">
              <Input
                type="text"
                placeholder="Enter city name or use microphone"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && getAQI()}
              />
              <div className="flex gap-2">
                <Button 
                  onClick={getAQI} 
                  disabled={isLoading}
                  className="flex-1"
                  style={{ backgroundColor: '#2563eb' }}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Get AQI
                </Button>
                <Button 
                  onClick={startVoice} 
                  disabled={isListening}
                  variant="outline"
                  className={isListening ? 'animate-pulse' : ''}
                >
                  <Mic className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* AQI Result */}
            {aqiResult && (
              <Card className="bg-blue-50">
                <CardContent className="pt-4">
                  <div className="space-y-2">
                    <p className="font-semibold">
                      {aqiResult.aqi === "N/A" 
                        ? `AQI data for "${aqiResult.city}" not available.`
                        : `AQI for ${aqiResult.city}: ${aqiResult.aqi}`
                      }
                    </p>
                    {aqiResult.station && aqiResult.aqi !== "N/A" && (
                      <p className="text-sm text-gray-600">Station: {aqiResult.station}</p>
                    )}
                    <a 
                      href={aqiResult.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm block"
                    >
                      View Original Data →
                    </a>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Email Section */}
            <div className="space-y-2 pt-4 border-t">
              <Input
                type="email"
                placeholder="Send AQI to this email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button 
                onClick={sendMail} 
                disabled={isLoading || !aqiResult}
                className="w-full"
                variant="outline"
              >
                <Mail className="h-4 w-4 mr-2" />
                Send to Email
              </Button>
            </div>

            {/* Sign In Link */}
            <div className="text-center pt-4">
              <Button 
                variant="link" 
                onClick={() => navigate('/auth')}
                className="text-sm"
              >
                Sign In for more features →
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VoiceAssistant;
