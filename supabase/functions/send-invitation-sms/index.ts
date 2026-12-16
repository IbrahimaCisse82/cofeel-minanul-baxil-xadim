import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/twilio";
const MAX_SMS_PER_INVITATION = 3;
const MIN_SECONDS_BETWEEN_SMS = 60;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/**
 * Origine utilisée pour construire le lien d'invitation.
 * PUBLIC_APP_URL (secret de la fonction) est prioritaire ; à défaut, l'en-tête Origin
 * du navigateur, accepté seulement en https (ou localhost en développement).
 */
function resolveAppOrigin(req: Request): string | null {
  const configured = Deno.env.get("PUBLIC_APP_URL");
  if (configured) return configured.replace(/\/+$/, "");
  const origin = req.headers.get("origin");
  if (!origin) return null;
  try {
    const u = new URL(origin);
    if (u.protocol === "https:" || u.hostname === "localhost" || u.hostname === "127.0.0.1") return u.origin;
  } catch { /* origine invalide */ }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    // 1. Appelant authentifié (un JWT anonyme n'a pas d'utilisateur)
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "");
    if (!jwt) return json({ error: "Non authentifié" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
    if (userErr || !userData?.user) return json({ error: "Non authentifié" }, 401);
    const callerId = userData.user.id;

    // 2. Entrée : uniquement le jeton d'invitation
    let body: unknown;
    try {
      inviteUrl = new URL(inviteLink);
      requestOrigin = new URL(req.headers.get("origin") ?? "").origin;
    } catch {
      return json({ error: "Invalid JSON body" }, 400);
    }
    const { token } = (body ?? {}) as Record<string, unknown>;
    if (typeof token !== "string" || token.length < 16 || token.length > 128) {
      return json({ error: "Jeton d'invitation invalide" }, 400);
    }

    // 3. Invitation valide, créée par l'appelant (ou appelant administrateur)
    const { data: invitation } = await admin
      .from("invitations")
      .select("id, token, name, phone, created_by, used, expires_at, sms_count, last_sms_at")
      .eq("token", token)
      .maybeSingle();
    if (!invitation || invitation.used || new Date(invitation.expires_at) < new Date()) {
      return json({ error: "Invitation invalide, utilisée ou expirée" }, 404);
    }
    if (!invitation.phone || !/^\+\d{10,15}$/.test(invitation.phone)) {
      return json({ error: "Aucun numéro valide sur cette invitation" }, 400);
    }

    if (invitation.created_by !== callerId) {
      const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", callerId);
      const isAdmin = (roles ?? []).some((r) => r.role === "admin" || r.role === "super_admin");
      if (!isAdmin) return json({ error: "Non autorisé" }, 403);
    }

    // 4. Limitation des renvois
    if ((invitation.sms_count ?? 0) >= MAX_SMS_PER_INVITATION) {
      return json({ error: "Nombre maximal de SMS atteint pour cette invitation" }, 429);
    }
    if (invitation.last_sms_at && Date.now() - new Date(invitation.last_sms_at).getTime() < MIN_SECONDS_BETWEEN_SMS * 1000) {
      return json({ error: "Veuillez patienter avant de renvoyer le SMS" }, 429);
    }

    const appOrigin = resolveAppOrigin(req);
    if (!appOrigin) return json({ error: "Origine de l'application inconnue (configurer PUBLIC_APP_URL)" }, 400);
    const inviteLink = `${appOrigin}/invite?token=${encodeURIComponent(invitation.token)}`;

    // 5. Envoi (texte construit côté serveur uniquement)
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");
    const TWILIO_PHONE = Deno.env.get("TWILIO_PHONE_NUMBER");
    if (!LOVABLE_API_KEY || !TWILIO_API_KEY || !TWILIO_PHONE) {
      throw new Error("Missing Twilio configuration");
    }

    const safeName = invitation.name
      ? invitation.name.replace(/[^\p{L}\s\-']/gu, "").slice(0, 50).trim()
      : "";
    const greeting = safeName ? `Salam ${safeName} !` : "Salam !";
    const smsBody = `${greeting}\nVous êtes invité(e) à rejoindre Cofeel. Cliquez sur ce lien pour vous inscrire :\n${inviteUrl.toString()}`;

    // Réserve le créneau avant l'envoi (évite les doubles envois concurrents)
    const { data: reserved } = await admin
      .from("invitations")
      .update({ sms_count: (invitation.sms_count ?? 0) + 1, last_sms_at: new Date().toISOString() })
      .eq("id", invitation.id)
      .eq("sms_count", invitation.sms_count ?? 0)
      .select("id");
    if (!reserved || reserved.length === 0) {
      return json({ error: "Envoi déjà en cours, réessayez" }, 409);
    }

    const smsRes = await fetch(`${GATEWAY_URL}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": TWILIO_API_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: invitation.phone, From: TWILIO_PHONE, Body: smsBody }),
    });

    const smsData = await smsRes.json();
    if (!smsRes.ok) {
      console.error("Twilio error:", smsData);
      throw new Error(`SMS failed: ${smsRes.status}`);
    }

    return json({ success: true });
  } catch (err: unknown) {
    console.error("send-invitation-sms error:", err);
    return json({ error: "Erreur serveur" }, 500);
  }
});
