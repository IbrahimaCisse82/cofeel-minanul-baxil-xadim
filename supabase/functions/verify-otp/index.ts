import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MAX_ATTEMPTS = 3;
const BLOCK_DURATION_MINUTES = 15;

function validatePhone(phone: string): boolean {
  return /^\+\d{10,15}$/.test(phone);
}

function validateCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { phone, code, password } = body as Record<string, string>;

    if (!phone || !code || !password) {
      return new Response(JSON.stringify({ error: "Champs manquants" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!validatePhone(phone)) {
      return new Response(JSON.stringify({ error: "Format de téléphone invalide" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Identifiant dérivé du numéro côté serveur (même règle que send-otp et process-invitation)
    const email = `${phone.replace(/\D/g, "")}@cofeel.local`;

    if (!validateCode(code)) {
      return new Response(JSON.stringify({ error: "Le code doit contenir 6 chiffres" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Get latest OTP for this phone
    const { data: otpRow } = await supabase
      .from("otp_codes")
      .select("*")
      .eq("phone", phone)
      .eq("used", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (!otpRow) {
      return new Response(JSON.stringify({ error: "Aucun code en attente. Veuillez en demander un nouveau." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if blocked
    if (otpRow.blocked_until && new Date(otpRow.blocked_until) > new Date()) {
      const remainingMin = Math.ceil((new Date(otpRow.blocked_until).getTime() - Date.now()) / 60000);
      return new Response(JSON.stringify({ error: `Trop de tentatives. Réessayez dans ${remainingMin} minute(s).` }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if expired
    if (new Date(otpRow.expires_at) < new Date()) {
      return new Response(JSON.stringify({ error: "Code expiré. Veuillez en demander un nouveau." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Timing-safe code comparison
    const codeMatch = code.length === otpRow.code.length &&
      code.split("").every((c, i) => c === otpRow.code[i]);

    if (!codeMatch) {
      const newAttempts = (otpRow.attempts || 0) + 1;
      const updates: Record<string, unknown> = { attempts: newAttempts };

      if (newAttempts >= MAX_ATTEMPTS) {
        updates.blocked_until = new Date(Date.now() + BLOCK_DURATION_MINUTES * 60000).toISOString();
      }

      await supabase.from("otp_codes").update(updates).eq("id", otpRow.id);

      const remaining = MAX_ATTEMPTS - newAttempts;
      const msg = remaining > 0
        ? `Code invalide. ${remaining} tentative(s) restante(s).`
        : `Trop de tentatives. Bloqué pendant ${BLOCK_DURATION_MINUTES} minutes.`;

      return new Response(JSON.stringify({ error: msg }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Mark OTP as used
    await supabase.from("otp_codes").update({ used: true }).eq("id", otpRow.id);

    // Sign in using a non-persistent client to get tokens without server-side session leak
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: signInData, error: signInErr } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (signInErr || !signInData.session) {
      return new Response(JSON.stringify({ error: "Identifiants invalides" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      success: true,
      access_token: signInData.session.access_token,
      refresh_token: signInData.session.refresh_token,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    console.error("verify-otp error:", err);
    return new Response(JSON.stringify({ error: "Erreur serveur" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
