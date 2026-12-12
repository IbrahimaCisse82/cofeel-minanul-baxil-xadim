import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/twilio";
const MAX_SENDS_PER_HOUR = 5;

// Simple input validation
function validatePhone(phone: string): boolean {
  return /^\+\d{10,15}$/.test(phone);
}

/** L'identifiant de connexion est dérivé du numéro côté serveur : le code OTP part
 *  donc forcément vers le numéro du compte (jamais vers un numéro choisi par le client). */
function phoneToEmail(phone: string): string {
  return `${phone.replace(/\D/g, "")}@cofeel.local`;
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

    const { phone, password } = body as Record<string, string>;

    if (!phone || !password) {
      return new Response(JSON.stringify({ error: "phone and password required" }), {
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

    const email = phoneToEmail(phone);

    if (password.length < 6 || password.length > 128) {
      return new Response(JSON.stringify({ error: "Mot de passe invalide" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Look up user by email via profiles (indexed) — avoids listUsers() which
    // loads the ENTIRE auth.users table and breaks at scale.
    const { data: profileRow, error: profileLookupErr } = await supabase
      .from("profiles")
      .select("user_id, active")
      .eq("email", email)
      .maybeSingle();

    if (profileLookupErr || !profileRow) {
      return new Response(JSON.stringify({ error: "Identifiants invalides" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify password using admin API - verifyUser doesn't exist, so we use
    // a scoped client that won't leak sessions server-side
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const verifyClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: signInErr } = await verifyClient.auth.signInWithPassword({ email, password });
    if (signInErr) {
      return new Response(JSON.stringify({ error: "Identifiants invalides" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // No need to sign out - persistSession: false means no session is stored

    // Vérifié seulement après le mot de passe : ne révèle pas quels comptes existent
    if (!profileRow.active) {
      return new Response(JSON.stringify({ error: "Compte désactivé" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Rate limiting (history kept: old codes are marked used, never deleted,
    // so the hourly cap and blocks cannot be bypassed by re-requesting a code)
    const json429 = (msg: string) => new Response(JSON.stringify({ error: msg }), {
      status: 429,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
    const hourAgo = new Date(Date.now() - 3600_000).toISOString();
    const { data: recent } = await supabase
      .from("otp_codes")
      .select("created_at, blocked_until")
      .eq("phone", phone)
      .gte("created_at", hourAgo)
      .order("created_at", { ascending: false })
      .limit(MAX_SENDS_PER_HOUR + 1);

    const rows = recent ?? [];
    const blocked = rows.find((r) => r.blocked_until && new Date(r.blocked_until).getTime() > Date.now());
    if (blocked) {
      const mins = Math.ceil((new Date(blocked.blocked_until!).getTime() - Date.now()) / 60000);
      return json429(`Trop de tentatives. Réessayez dans ${mins} min.`);
    }
    if (rows.length >= MAX_SENDS_PER_HOUR) {
      return json429("Limite de codes atteinte. Réessayez dans une heure.");
    }
    if (rows[0]) {
      const elapsed = Date.now() - new Date(rows[0].created_at).getTime();
      if (elapsed < 60000) {
        return json429(`Veuillez patienter ${Math.ceil((60000 - elapsed) / 1000)}s avant de redemander un code.`);
      }
    }

    // Cryptographically secure 6-digit OTP
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const code = String(100000 + (buf[0] % 900000));

    // Invalidate (not delete) previous pending codes
    await supabase.from("otp_codes").update({ used: true }).eq("phone", phone).eq("used", false);

    // Store OTP
    const { error: insertErr } = await supabase.from("otp_codes").insert({
      phone,
      code,
    });
    if (insertErr) throw insertErr;

    // Send SMS via Twilio gateway
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");
    const TWILIO_PHONE = Deno.env.get("TWILIO_PHONE_NUMBER");

    if (!LOVABLE_API_KEY || !TWILIO_API_KEY || !TWILIO_PHONE) {
      throw new Error("Missing Twilio configuration");
    }

    const smsRes = await fetch(`${GATEWAY_URL}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": TWILIO_API_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        To: phone,
        From: TWILIO_PHONE,
        Body: `Votre code Cofeel: ${code}. Valide 5 minutes.`,
      }),
    });

    const smsData = await smsRes.json();
    if (!smsRes.ok) {
      console.error("Twilio error:", smsData);
      throw new Error(`SMS failed: ${smsRes.status}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    console.error("send-otp error:", err);
    return new Response(JSON.stringify({ error: "Erreur serveur" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
