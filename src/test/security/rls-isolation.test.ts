/**
 * Test d'isolation RLS — appels directs à l'API REST avec la clé publique
 * (utilisateur non authentifié). Aucune table ne doit répondre de données.
 *
 * Test d'intégration : il interroge le vrai projet Supabase, donc il est
 * ignoré par `npm test`. Lancez-le avec `npm run test:rls`.
 */
import { describe, it, expect } from "vitest";

const URL = process.env.VITE_SUPABASE_URL || "https://svthtqnywknanqmkoezw.supabase.co";
const KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN2dGh0cW55d2tuYW5xbWtvZXp3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyNTQxNjAsImV4cCI6MjA4ODgzMDE2MH0.MfES20N9S_uHoUDYHINKA0f-KCizfQTtTy2hcFL7-68";

const TABLES = [
  "profiles",
  "user_roles",
  "groups",
  "events",
  "event_objectives",
  "personal_objectives",
  "contributions",
  "daily_validations",
  "notifications",
  "push_subscriptions",
  "invitations",
  "otp_codes",
  "exchange_rate_settings",
  "audit_logs",
  "app_config",
];

async function anonSelect(table: string) {
  const res = await fetch(`${URL}/rest/v1/${table}?select=*&limit=1`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
  });
  const text = await res.text();
  return { status: res.status, text };
}

describe.skipIf(process.env.RUN_RLS_TESTS !== "1")("Isolation RLS — accès anonyme direct à l'API", () => {
  for (const table of TABLES) {
    it(`refuse toute lecture anonyme sur ${table}`, async () => {
      const { status, text } = await anonSelect(table);
      const leaked = status === 200 && text.trim() !== "[]";
      expect(leaked, `Fuite de données sur ${table}: ${text.slice(0, 200)}`).toBe(false);
    }, 20000);
  }

  it("refuse toute écriture anonyme sur contributions", async () => {
    const res = await fetch(`${URL}/rest/v1/contributions`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: "00000000-0000-0000-0000-000000000000",
        user_id: "00000000-0000-0000-0000-000000000000",
        amount: 1000,
        method: "wave",
        date: "2026-01-01",
        time: "12:00:00",
      }),
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
  }, 20000);

  it("refuse l'appel anonyme au RPC de validation", async () => {
    const res = await fetch(`${URL}/rest/v1/rpc/validate_contribution`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        _contribution_id: "00000000-0000-0000-0000-000000000000",
        _action: "validate_supervisor",
      }),
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
  }, 20000);
});
