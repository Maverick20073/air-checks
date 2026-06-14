import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  to?: string;
  subject: string;
  body: string;
}

// Recipients that may be addressed without authentication (server-controlled list).
const PUBLIC_ALLOWED_RECIPIENTS = new Set<string>([
  "contact@airchecknow.com",
]);

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to: requestedTo, subject, body }: EmailRequest = await req.json();

    if (!subject || !body) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: subject, body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (subject.length > 200) {
      return new Response(
        JSON.stringify({ error: 'Subject too long (max 200 characters)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (body.length > 5000) {
      return new Response(
        JSON.stringify({ error: 'Message too long (max 5000 characters)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Determine the authoritative recipient server-side. Never trust a
    // client-supplied `to` except when it matches a server allowlist.
    let recipient: string | null = null;

    const authHeader = req.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
      );
      const token = authHeader.replace("Bearer ", "");
      const { data, error } = await supabase.auth.getUser(token);
      if (!error && data?.user?.email) {
        // Authenticated callers can only email themselves.
        recipient = data.user.email;
      }
    }

    if (!recipient) {
      // Unauthenticated requests may only target server-whitelisted addresses.
      if (requestedTo && PUBLIC_ALLOWED_RECIPIENTS.has(requestedTo)) {
        recipient = requestedTo;
      } else {
        return new Response(
          JSON.stringify({ error: 'Unauthorized recipient' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (!isValidEmail(recipient)) {
      return new Response(
        JSON.stringify({ error: 'Invalid email address' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY not configured');
    }
    const resend = new Resend(RESEND_API_KEY);

    const safeSubject = escapeHtml(subject);
    const safeBody = escapeHtml(body).replace(/\n/g, '<br>');

    console.log('Sending email to:', recipient);

    const emailResponse = await resend.emails.send({
      from: "AQI Monitor <onboarding@resend.dev>",
      to: [recipient],
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #333;">${safeSubject}</h2>
          <div style="margin-top: 20px; line-height: 1.6;">${safeBody}</div>
          <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
          <p style="color: #666; font-size: 12px; margin-top: 20px;">
            This email was sent from AQI Monitor
          </p>
        </div>
      `,
    });

    return new Response(
      JSON.stringify({ status: "sent", data: emailResponse }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-email function:", error);
    return new Response(
      JSON.stringify({ status: "failed", error: 'Failed to send email' }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
