import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import webpush from "npm:web-push@3.6.7";
import { z } from "npm:zod@3.23.8";

const BodySchema = z.object({
  notification_id: z.string().uuid().optional(),
  target_user_id: z.string().uuid().nullable().optional(),
  title: z.string().min(1).max(200),
  body: z.string().max(500).nullable().optional(),
  icon: z.string().max(16).nullable().optional(),
});

const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const HOOK_SECRET = Deno.env.get("PUSH_HOOK_SECRET") ?? "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
      return json({ error: "VAPID keys not configured" }, 500);
    }
    // Internal hook auth (called by the DB trigger)
    if (!HOOK_SECRET || req.headers.get("x-push-hook-secret") !== HOOK_SECRET) {
      return json({ error: "Unauthorized" }, 401);
    }

    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return json({ error: parsed.error.flatten().fieldErrors }, 400);
    }
    const { target_user_id, title, body, icon } = parsed.data;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    let query = supabase.from("push_subscriptions").select("id, endpoint, p256dh, auth");
    if (target_user_id) query = query.eq("user_id", target_user_id);
    const { data: subs, error } = await query;
    if (error) return json({ error: error.message }, 500);
    if (!subs || subs.length === 0) return json({ sent: 0 });

    webpush.setVapidDetails("mailto:contact@cofeel.app", VAPID_PUBLIC, VAPID_PRIVATE);

    const payload = JSON.stringify({
      title: `${icon ? icon + " " : ""}${title}`,
      body: body ?? "",
      url: "/",
    });

    let sent = 0;
    const stale: string[] = [];
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload,
          );
          sent++;
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) stale.push(s.id);
          else console.error("push failed", status, (err as Error).message);
        }
      }),
    );

    if (stale.length) {
      await supabase.from("push_subscriptions").delete().in("id", stale);
    }

    return json({ sent, pruned: stale.length });
  } catch (err) {
    console.error("send-push-notification error:", err);
    return json({ error: (err as Error).message }, 500);
  }
});
