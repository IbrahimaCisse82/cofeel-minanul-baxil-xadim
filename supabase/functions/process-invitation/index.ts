import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function validatePhone(phone: string): boolean {
  return /^\+\d{10,15}$/.test(phone);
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

    const { token, name, phone, password } = body as Record<string, string>;

    if (!token || !name || !phone || !password) {
      return new Response(JSON.stringify({ error: "Champs requis manquants" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate inputs
    if (typeof token !== "string" || token.length < 10 || token.length > 100) {
      return new Response(JSON.stringify({ error: "Token invalide" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (typeof name !== "string" || name.length < 1 || name.length > 100) {
      return new Response(JSON.stringify({ error: "Nom invalide" }), {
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

    if (typeof password !== "string" || password.length < 6 || password.length > 128) {
      return new Response(JSON.stringify({ error: "Mot de passe invalide (min 6 caractères)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    // 1. Fetch invitation
    const { data: invitation, error: invErr } = await admin
      .from("invitations")
      .select("*")
      .eq("token", token)
      .eq("used", false)
      .single();

    if (invErr || !invitation) {
      return new Response(JSON.stringify({ error: "Invitation invalide ou déjà utilisée" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check expiry
    if (new Date(invitation.expires_at) < new Date()) {
      return new Response(JSON.stringify({ error: "Cette invitation a expiré" }), {
        status: 410,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1b. L'invitation est nominative : le numéro doit être celui invité
    if (invitation.phone && invitation.phone !== phone) {
      return new Response(JSON.stringify({ error: "Ce lien d'invitation est réservé à un autre numéro" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1c. Un rôle au-delà de taloube/dieuwrigne doit avoir été attribué par un administrateur
    if (!["taloube", "dieuwrigne"].includes(invitation.role)) {
      const { data: creatorRoles } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", invitation.created_by);
      const creatorIsAdmin = (creatorRoles ?? []).some((r) => r.role === "admin" || r.role === "super_admin");
      if (!creatorIsAdmin) {
        console.error("process-invitation: rôle non autorisé", { invitation: invitation.id, role: invitation.role });
        return new Response(JSON.stringify({ error: "Invitation invalide" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // 1d. Consommation atomique : une invitation ne sert qu'une fois, même en cas de requêtes simultanées
    const { data: claimed } = await admin
      .from("invitations")
      .update({ used: true })
      .eq("id", invitation.id)
      .eq("used", false)
      .select("id");
    if (!claimed || claimed.length === 0) {
      return new Response(JSON.stringify({ error: "Invitation invalide ou déjà utilisée" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const releaseInvitation = () =>
      admin.from("invitations").update({ used: false }).eq("id", invitation.id).is("used_by", null);

    // 2. Create auth user
    const digits = phone.replace(/\D/g, "");
    const email = `${digits}@cofeel.local`;

    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: name.slice(0, 100), phone },
    });

    if (authError) {
      await releaseInvitation();
      return new Response(JSON.stringify({ error: authError.message }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = authData.user.id;

    // 3. Update profile with group/daara
    await admin
      .from("profiles")
      .update({
        phone,
        group_id: invitation.group_id || null,
        daara_id: invitation.daara_id || null,
      })
      .eq("user_id", userId);

    // 4. Update role if not default taloube
    if (invitation.role !== "taloube") {
      await admin
        .from("user_roles")
        .update({ role: invitation.role })
        .eq("user_id", userId);
    }

    // 5. Rattache l'invitation (déjà marquée utilisée en 1d) au nouveau compte
    await admin
      .from("invitations")
      .update({ used_by: userId })
      .eq("id", invitation.id);

    return new Response(JSON.stringify({ success: true, email }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("process-invitation error:", err);
    return new Response(JSON.stringify({ error: "Erreur serveur" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
