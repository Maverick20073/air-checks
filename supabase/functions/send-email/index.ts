import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  to?: string;
  subject?: string;
  body?: string;
  // Self-report mode: server builds the email from these fields only.
  type?: "aqi_report";
  city?: string;
  aqi?: string | number;
  station?: string;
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
    const payload: EmailRequest = await req.json();
    const json = (obj: unknown, status: number) =>
      new Response(JSON.stringify(obj), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    let recipient: string;
    let subject: string;
    let body: string;

    if (payload.type === "aqi_report") {
      // Signed-in users may only receive a server-built AQI report at their own address.
      // Content is not caller-controlled free text, so this cannot relay arbitrary mail.
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) return json({ error: 'Unauthorized' }, 401);
      const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
      const { data, error } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
      if (error || !data?.user?.email) return json({ error: 'Unauthorized' }, 401);

      const city = String(payload.city ?? "").replace(/[^\p{L}\p{N} ,.'-]/gu, "").slice(0, 80).trim();
      const aqi = String(payload.aqi ?? "N/A").replace(/[^0-9A-Za-z/]/g, "").slice(0, 6) || "N/A";
      const station = String(payload.station ?? "").replace(/[^\p{L}\p{N} ,.'()-]/gu, "").slice(0, 120).trim();
      if (!city) return json({ error: 'Missing city' }, 400);

      recipient = data.user.email;
      subject = `AQI Report for ${city}`;
      body = aqi === "N/A"
        ? `AQI data for "${city}" is not available right now.`
        : `AQI for ${city}: ${aqi}\nStation: ${station || 'N/A'}`;
    } else {
      // Free-text messages may only go to the server-controlled contact address.
      if (!payload.to || !PUBLIC_ALLOWED_RECIPIENTS.has(payload.to)) {
        return json({ error: 'Unauthorized recipient' }, 401);
      }
      if (!payload.subject || !payload.body) return json({ error: 'Missing required fields: subject, body' }, 400);
      if (payload.subject.length > 200) return json({ error: 'Subject too long (max 200 characters)' }, 400);
      if (payload.body.length > 5000) return json({ error: 'Message too long (max 5000 characters)' }, 400);
      recipient = payload.to;
      subject = payload.subject;
      body = payload.body;
    }

    if (!isValidEmail(recipient)) return json({ error: 'Invalid email address' }, 400);

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY not configured');
    }
    const resend = new Resend(RESEND_API_KEY);

    const safeSubject = escapeHtml(subject);
    const safeBody = escapeHtml(body).replace(/\n/g, '<br>');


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
