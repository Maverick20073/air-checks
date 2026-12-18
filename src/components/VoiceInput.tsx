import { Button } from './ui/button';
import { Mic, MicOff } from 'lucide-react';
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition';

interface VoiceInputProps {
  onTranscript: (transcript: string) => void;
  language?: string;
  disabled?: boolean;
}

export const VoiceInput = ({ onTranscript, language = 'en', disabled = false }: VoiceInputProps) => {
  const { isListening, toggle } = useVoiceRecognition({
    onTranscript, language: language === 'hi' ? 'hi-IN' : 'en-US', disabled,
  });

  return (
    <Button
      type="button"
      size="icon"
      variant={isListening ? "destructive" : "outline"}
      onClick={toggle}
      disabled={disabled}
      aria-label={isListening ? 'Stop listening' : 'Start voice input'}
      aria-pressed={isListening}
      className="shrink-0"
    >
      {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
    </Button>
  );
};