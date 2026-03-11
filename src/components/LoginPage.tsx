import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import "./cofeel.css";

const COUNTRIES = [
  { flag: "🇸🇳", code: "+221", placeholder: "77 123 45 67" },
  { flag: "🇫🇷", code: "+33", placeholder: "6 12 34 56 78" },
] as const;

export default function LoginPage() {
  const { signIn, signUp, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [countryIdx, setCountryIdx] = useState(0);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signupDone, setSignupDone] = useState(false);

  const handleSubmit = async () => {
    setError("");
    if (!phone.trim()) { setError("Le numéro de téléphone est obligatoire"); return; }
    setSubmitting(true);
    try {
      const fullPhone = COUNTRIES[countryIdx].code + phone.replace(/\D/g, "");
      if (mode === "login") {
        const { error } = await signIn(fullPhone, password);
        if (error) setError(error.message);
      } else {
        if (!name.trim()) { setError("Le nom est obligatoire"); setSubmitting(false); return; }
        const { error } = await signUp(fullPhone, password, name);
        if (error) setError(error.message);
        else setSignupDone(true);
      }
    } catch (e: any) {
      setError(e.message || "Erreur inconnue");
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="cofeel-app">
        <div className="lsc">
          <div className="lorb">
            <svg width="52" height="52" viewBox="0 0 60 60" fill="none">
              <text x="4" y="44" fontFamily="Playfair Display,serif" fontWeight="700" fontSize="44" fill="#06080F">C</text>
              <path d="M44 18c-2-3-5.5-3.5-7.5-1.2L35 18.2l-1.5-1.4c-2-2.2-5.5-1.8-7.5 1.2-1.6 2.6-1 5.8 1.4 7.8L35 33l7.6-7.2c2.4-2 3-5.2 1.4-7.8z" fill="#EF4444" />
            </svg>
          </div>
          <div className="ltit">Cofeel</div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 12 }}>Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="cofeel-app">
      <div className="lsc su">
        <div className="lorb">
          <svg width="52" height="52" viewBox="0 0 60 60" fill="none">
            <text x="4" y="44" fontFamily="Playfair Display,serif" fontWeight="700" fontSize="44" fill="#06080F">C</text>
            <path d="M44 18c-2-3-5.5-3.5-7.5-1.2L35 18.2l-1.5-1.4c-2-2.2-5.5-1.8-7.5 1.2-1.6 2.6-1 5.8 1.4 7.8L35 33l7.6-7.2c2.4-2 3-5.2 1.4-7.8z" fill="#EF4444" />
          </svg>
        </div>
        <div className="ltit">Cofeel</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--goldL)", letterSpacing: 1, marginTop: 2 }}>
          Minanul Baxil Xadim
        </div>
        <div className="lsub">Plateforme de Collecte de Fonds YESSAL GUI</div>

        {signupDone ? (
          <div className="al al-s" style={{ width: "100%" }}>
            ✅ Inscription réussie ! Vous pouvez maintenant vous connecter.
            <br />
            <button className="btn bo" style={{ marginTop: 10 }} onClick={() => { setSignupDone(false); setMode("login"); }}>
              Se connecter
            </button>
          </div>
        ) : (
          <>
            {mode === "signup" && (
              <div className="fg" style={{ width: "100%" }}>
                <label className="fl">Nom Complet</label>
                <input className="fi" value={name} onChange={(e) => setName(e.target.value)} placeholder="Prénom Nom" />
              </div>
            )}
            <div className="fg" style={{ width: "100%" }}>
              <label className="fl">Numéro de Téléphone</label>
              <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
                <button
                  type="button"
                  onClick={() => setCountryIdx((i) => (i + 1) % COUNTRIES.length)}
                  style={{
                    display: "flex", alignItems: "center", gap: 4,
                    padding: "0 10px", height: 40, background: "rgba(232,185,90,0.08)",
                    border: "1px solid rgba(232,185,90,0.18)", borderRight: "none",
                    borderRadius: "8px 0 0 8px", fontSize: 14, fontWeight: 600,
                    color: "var(--gold)", whiteSpace: "nowrap", letterSpacing: 0.5,
                    cursor: "pointer"
                  }}
                >
                  {COUNTRIES[countryIdx].flag} {COUNTRIES[countryIdx].code}
                </button>
                <input
                  className="fi"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={COUNTRIES[countryIdx].placeholder}
                  inputMode="numeric"
                  style={{ borderRadius: "0 8px 8px 0", borderLeft: "none" }}
                />
              </div>
            </div>
            <div className="fg" style={{ width: "100%" }}>
              <label className="fl">Mot de Passe</label>
              <input className="fi" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>

            {error && <div className="al al-e" style={{ width: "100%" }}>❌ {error}</div>}

            <button
              className="btn bg"
              disabled={submitting || !phone || !password}
              onClick={handleSubmit}
              style={{ width: "100%", opacity: submitting ? 0.6 : 1 }}
            >
              {submitting ? "Chargement..." : mode === "login" ? "Se Connecter →" : "S'inscrire →"}
            </button>

            <div style={{ marginTop: 16, fontSize: 12, color: "var(--muted)", textAlign: "center" }}>
              {mode === "login" ? (
                <>
                  Pas encore de compte ?{" "}
                  <span style={{ color: "var(--gold)", cursor: "pointer", fontWeight: 600 }} onClick={() => setMode("signup")}>
                    S'inscrire
                  </span>
                </>
              ) : (
                <>
                  Déjà un compte ?{" "}
                  <span style={{ color: "var(--gold)", cursor: "pointer", fontWeight: 600 }} onClick={() => setMode("login")}>
                    Se connecter
                  </span>
                </>
              )}
            </div>
          </>
        )}

        <div style={{ marginTop: 24, fontSize: 11, color: "var(--muted)", textAlign: "center" }}>
          Cofeel Minanul Baxil Xadim © 2025 · v2.0
        </div>
      </div>
    </div>
  );
}
