import { useEffect, useRef, useState } from 'react';
import { toast } from '@/hooks/use-toast';

// Keep one recognition instance per language, independent of render callbacks.
export function useVoiceRecognition({ onTranscript, language = 'en-US', disabled = false }: {
  onTranscript: (text: string) => void;
  language?: string;
  disabled?: boolean;
}) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<any>(null);
  const activeRef = useRef(false);
  const callbackRef = useRef(onTranscript);
  callbackRef.current = onTranscript;

  const reportError = (code: string) => {
    if (code === 'aborted') return;
    const descriptions: Record<string, string> = {
      'not-allowed': 'Allow microphone access in your browser’s site settings, then try again.',
      'service-not-allowed': 'Your browser has blocked speech recognition. Check site permissions or try Chrome or Edge.',
      'audio-capture': 'No working microphone was found. Connect a microphone and check your device settings.',
      'no-speech': 'No speech was detected. Tap the microphone and speak again.',
      'network': 'Speech recognition could not connect. Check your internet connection and try again.',
      'language-not-supported': 'This speech language is not supported by your browser.',
    };
    toast({ title: 'Voice input error', description: descriptions[code] ?? 'Could not start voice input. Please try again.', variant: 'destructive' });
  };

  useEffect(() => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) return;
    const recognition = new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    const delivered = new Set<number>();
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      if (!activeRef.current) return;
      const finalParts: string[] = [];
      const interimParts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          if (!delivered.has(i)) {
            delivered.add(i);
            finalParts.push(result[0].transcript.trim());
          }
        } else {
          interimParts.push(result[0].transcript);
        }
      }
      setInterimTranscript(interimParts.join(' '));
      const text = finalParts.filter(Boolean).join(' ');
      if (text) callbackRef.current(text);
    };
    recognition.onerror = (event: any) => {
      activeRef.current = false;
      setIsListening(false);
      setInterimTranscript('');
      reportError(event.error);
    };
    recognition.onend = () => {
      activeRef.current = false;
      setIsListening(false);
      setInterimTranscript('');
    };
    recognition.__resetDelivered = () => delivered.clear();
    return () => {
      recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
      activeRef.current = false;
    };
  }, [language]);

  const cancel = () => {
    // Discard late results after a message is sent or the input becomes disabled.
    if (activeRef.current) recognitionRef.current?.abort();
    activeRef.current = false;
    setIsListening(false);
    setInterimTranscript('');
  };

  useEffect(() => {
    if (disabled) cancel();
  }, [disabled]);

  const toggle = () => {
    if (disabled) return;
    const recognition = recognitionRef.current;
    if (!recognition) {
      toast({ title: 'Voice input unavailable', description: 'Your browser does not support speech recognition. Try Chrome or Edge, or type your message.', variant: 'destructive' });
      return;
    }
    try {
      if (activeRef.current) {
        recognition.stop();
      } else {
        recognition.__resetDelivered();
        activeRef.current = true;
        setInterimTranscript('');
        recognition.start();
        setIsListening(true);
      }
    } catch (error) {
      activeRef.current = false;
      setIsListening(false);
      reportError(error instanceof DOMException && error.name === 'NotAllowedError' ? 'not-allowed' : 'start-failed');
    }
  };

  return { isListening, interimTranscript, toggle, cancel };
}