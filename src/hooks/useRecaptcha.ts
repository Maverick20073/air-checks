import { useCallback, useEffect, useState } from 'react';

// reCAPTCHA v3 site key from environment (publishable, safe for client)
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

declare global {
  interface Window {
    grecaptcha: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

/**
 * Custom hook for Google reCAPTCHA v3 integration
 * Provides invisible, score-based spam protection without user challenges
 */
export function useRecaptcha() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isInvalidSiteKeyError = (err: unknown) => {
    return err instanceof Error && err.message.toLowerCase().includes('invalid site key');
  };

  // Load reCAPTCHA script on mount
  useEffect(() => {
    // Check if already loaded
    if (window.grecaptcha) {
      setIsLoaded(true);
      return;
    }

    // Check if script is already in DOM
    const existingScript = document.querySelector('script[src*="recaptcha"]');
    if (existingScript) {
      window.grecaptcha?.ready(() => setIsLoaded(true));
      return;
    }

    // Dynamically load reCAPTCHA v3 script
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      window.grecaptcha.ready(() => {
        setIsLoaded(true);
      });
    };

    script.onerror = () => {
      setError('Failed to load reCAPTCHA. Please refresh the page.');
    };

    document.head.appendChild(script);

    // Cleanup on unmount
    return () => {
      // Don't remove script as it might be used by other components
    };
  }, []);

  /**
   * Execute reCAPTCHA and get a token for server-side verification
   * @param action - The action name for analytics (e.g., 'contact_form', 'signup')
   * @returns Promise<string> - The reCAPTCHA token
   */
  const executeRecaptcha = useCallback(async (action: string): Promise<string> => {
    if (!RECAPTCHA_SITE_KEY) {
      throw new Error('reCAPTCHA site key not configured');
    }

    if (!isLoaded || !window.grecaptcha) {
      throw new Error('reCAPTCHA not loaded yet. Please try again.');
    }

    try {
      // Execute reCAPTCHA v3 with the specified action
      const token = await window.grecaptcha.execute(RECAPTCHA_SITE_KEY, { action });
      return token;
    } catch (err) {
      console.error('reCAPTCHA execution error:', err);

      if (isInvalidSiteKeyError(err)) {
        setError('Security verification is temporarily unavailable. You can continue signing in or creating your account.');
        throw new Error('RECAPTCHA_MISCONFIGURED');
      }

      throw new Error('reCAPTCHA verification failed. Please try again.');
    }
  }, [isLoaded]);

  return {
    executeRecaptcha,
    isLoaded,
    error,
    isEnabled: !!RECAPTCHA_SITE_KEY, // Check if reCAPTCHA is configured
  };
}
