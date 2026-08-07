import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";

const BodySchema = z.object({
  name: z.string().max(100),
  message: z.string().max(500),
  stack: z.string().max(2000).optional(),
  url: z.string().max(300).optional(),
  user_agent: z.string().max(200).optional(),
  context: z.record(z.unknown()).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    // Structured log — visible in edge function logs / observability tooling
    console.error(
      JSON.stringify({
        level: "error",
        source: "frontend",
        ts: new Date().toISOString(),
        ...parsed.data,
      }),
    );
    return json({ ok: true });
  } catch (err) {
    console.error("log-client-error failure:", (err as Error).message);
    return json({ error: "invalid payload" }, 400);
  }
});
