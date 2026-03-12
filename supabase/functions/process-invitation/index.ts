import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { token, name, phone, password } = await req.json();

    if (!token || !name || !phone || !password) {
      return new Response(JSON.stringify({ error: "Champs requis manquants" }), {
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

    // 2. Create auth user
    const digits = phone.replace(/\D/g, "");
    const email = `${digits}@cofeel.local`;

    const { data: authData, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, phone },
    });

    if (authError) {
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

    // 5. Mark invitation as used
    await admin
      .from("invitations")
      .update({ used: true, used_by: userId })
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
