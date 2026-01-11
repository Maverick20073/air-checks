import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

/**
 * Edge function to verify reCAPTCHA v3 tokens server-side
 * Rejects submissions with low confidence scores (below threshold)
 */

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Minimum score threshold (0.0 - 1.0, higher = more likely human)
// 0.5 is Google's recommended threshold for most use cases
const SCORE_THRESHOLD = 0.5;

interface RecaptchaVerifyRequest {
  token: string;
  action?: string; // Optional action name for additional verification
}

interface GoogleRecaptchaResponse {
  success: boolean;
  score?: number;
  action?: string;
  challenge_ts?: string;
  hostname?: string;
  "error-codes"?: string[];
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { token, action }: RecaptchaVerifyRequest = await req.json();

    // Validate token presence
    if (!token) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "reCAPTCHA token is required" 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get secret key from environment (server-side only, never exposed to client)
    const secretKey = Deno.env.get("RECAPTCHA_SECRET_KEY");
    if (!secretKey) {
      console.error("RECAPTCHA_SECRET_KEY not configured");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "reCAPTCHA not configured on server" 
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify token with Google reCAPTCHA API
    const verifyResponse = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: secretKey,
        response: token,
      }),
    });

    const verifyResult: GoogleRecaptchaResponse = await verifyResponse.json();

    console.log("reCAPTCHA verification result:", {
      success: verifyResult.success,
      score: verifyResult.score,
      action: verifyResult.action,
    });

    // Check if verification was successful
    if (!verifyResult.success) {
      console.warn("reCAPTCHA verification failed:", verifyResult["error-codes"]);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "reCAPTCHA verification failed" 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check score threshold (v3 specific)
    const score = verifyResult.score ?? 0;
    if (score < SCORE_THRESHOLD) {
      console.warn(`Low reCAPTCHA score: ${score} (threshold: ${SCORE_THRESHOLD})`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Suspicious activity detected. Please try again.",
          score 
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Optionally verify the action matches (prevents token reuse across forms)
    if (action && verifyResult.action !== action) {
      console.warn(`Action mismatch: expected ${action}, got ${verifyResult.action}`);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Invalid reCAPTCHA action" 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verification successful
    return new Response(
      JSON.stringify({ 
        success: true, 
        score,
        message: "Verification successful" 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("reCAPTCHA verification error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: `Verification error: ${message}` 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
