import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Allowed origins for redirect URLs - prevents open redirect attacks
const ALLOWED_ORIGINS = [
  "https://id-preview--5598b268-9adf-42f1-aca5-e792bd431794.lovable.app",
  "http://localhost:5173",
  "http://localhost:8080",
  "http://localhost:8081",
];

// Input validation schema
const requestSchema = z.object({
  email: z.string().email("Invalid email format").max(255, "Email too long"),
  redirectUrl: z.string().url("Invalid URL format").refine(
    (url) => {
      try {
        const urlObj = new URL(url);
        return ALLOWED_ORIGINS.some(origin => url.startsWith(origin));
      } catch {
        return false;
      }
    },
    { message: "Redirect URL not allowed" }
  ),
});

// Simple in-memory rate limiting (resets on function cold start)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(email: string): boolean {
  const now = Date.now();
  const normalizedEmail = email.toLowerCase().trim();
  const limit = rateLimitMap.get(normalizedEmail);
  
  if (!limit || now > limit.resetAt) {
    rateLimitMap.set(normalizedEmail, { count: 1, resetAt: now + 60000 }); // 1 minute window
    return true;
  }
  
  if (limit.count >= 3) { // Max 3 requests per minute per email
    return false;
  }
  
  limit.count++;
  return true;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    
    // Validate input with Zod
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      console.log("Validation failed:", validationResult.error.issues);
      return new Response(
        JSON.stringify({ error: "Invalid request" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const { email, redirectUrl } = validationResult.data;

    // Check rate limit
    if (!checkRateLimit(email)) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please try again later." }),
        {
          status: 429,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Create Supabase admin client to generate reset link
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Generate password reset link
    const { data, error: linkError } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email: email,
      options: {
        redirectTo: redirectUrl,
      },
    });

    // For security, always return success even if user doesn't exist
    // This prevents email enumeration attacks
    if (linkError) {
      console.log("Link generation result:", linkError.message);
      // If user not found, silently return success (don't reveal if email exists)
      if (linkError.message?.includes("not found")) {
        return new Response(
          JSON.stringify({ success: true, message: "If the email exists, a reset link has been sent" }),
          {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          }
        );
      }
      // For other errors, return generic message
      return new Response(
        JSON.stringify({ success: true, message: "If the email exists, a reset link has been sent" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const resetLink = data.properties?.action_link;

    if (!resetLink) {
      // Return success anyway for security
      return new Response(
        JSON.stringify({ success: true, message: "If the email exists, a reset link has been sent" }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Send email via Resend
    const emailResponse = await resend.emails.send({
      from: "Bodestat <onboarding@resend.dev>",
      to: [email],
      subject: "Restablecer tu contraseña - Bodestat",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #10b981; margin: 0;">Bodestat</h1>
          </div>
          
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 16px; padding: 30px; text-align: center; margin-bottom: 30px;">
            <h2 style="color: white; margin: 0 0 10px 0;">Restablecer Contraseña</h2>
            <p style="color: rgba(255,255,255,0.9); margin: 0;">Hemos recibido tu solicitud para restablecer tu contraseña</p>
          </div>
          
          <p>Hola,</p>
          <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta de Bodestat asociada a este correo electrónico.</p>
          <p>Haz clic en el botón de abajo para crear una nueva contraseña:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 14px 32px; text-decoration: none; border-radius: 12px; font-weight: 600; display: inline-block; font-size: 16px;">
              Restablecer Contraseña
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px;">Este enlace expirará en 1 hora por razones de seguridad.</p>
          <p style="color: #666; font-size: 14px;">Si no solicitaste restablecer tu contraseña, puedes ignorar este correo. Tu contraseña permanecerá igual.</p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          
          <p style="color: #999; font-size: 12px; text-align: center;">
            © ${new Date().getFullYear()} Bodestat. Todos los derechos reservados.<br>
            Este es un correo automático, por favor no respondas.
          </p>
        </body>
        </html>
      `,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ success: true, message: "Reset email sent" }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-reset-password function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
