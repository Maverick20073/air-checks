import { supabase } from "@/integrations/supabase/client";

/**
 * Verify a reCAPTCHA token server-side via edge function
 * @param token - The reCAPTCHA token from client-side execution
 * @param action - Optional action name for additional verification
 * @returns Promise with verification result
 */
export async function verifyRecaptchaToken(
  token: string,
  action?: string
): Promise<{ success: boolean; error?: string; score?: number }> {
  try {
    const { data, error } = await supabase.functions.invoke("verify-recaptcha", {
      body: { token, action },
    });

    if (error) {
      console.error("reCAPTCHA verification error:", error);
      return { 
        success: false, 
        error: "Unable to verify. Please try again." 
      };
    }

    return data;
  } catch (err) {
    console.error("reCAPTCHA verification failed:", err);
    return { 
      success: false, 
      error: "Verification service unavailable. Please try again." 
    };
  }
}
