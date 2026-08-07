/**
 * Observabilité applicative — collecte centralisée des erreurs.
 * En production, les erreurs frontend sont envoyées à la fonction serveur
 * `log-client-error`. En développement/aperçu, elles restent en console.
 */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

let lastSignature = "";
let lastAt = 0;

export function reportError(
  error: unknown,
  context: Record<string, unknown> = {},
): void {
  const err = error instanceof Error ? error : new Error(String(error));
  // eslint-disable-next-line no-console
  console.error("[cofeel]", err.message, context, err.stack);

  if (!import.meta.env.PROD || !SUPABASE_URL || !ANON_KEY) return;

  // Anti-flood: same error within 10s is ignored
  const signature = `${err.name}:${err.message}`;
  const now = Date.now();
  if (signature === lastSignature && now - lastAt < 10_000) return;
  lastSignature = signature;
  lastAt = now;

  try {
    void fetch(`${SUPABASE_URL}/functions/v1/log-client-error`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: ANON_KEY },
      body: JSON.stringify({
        name: err.name,
        message: err.message.slice(0, 500),
        stack: (err.stack || "").slice(0, 2000),
        url: window.location.pathname,
        user_agent: navigator.userAgent.slice(0, 200),
        context,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* never let telemetry break the app */
  }
}

/** Global handlers for uncaught errors and rejected promises. */
export function initErrorReporting(): void {
  window.addEventListener("error", (e) =>
    reportError(e.error ?? e.message, { kind: "window.error" }),
  );
  window.addEventListener("unhandledrejection", (e) =>
    reportError(e.reason, { kind: "unhandledrejection" }),
  );
}
