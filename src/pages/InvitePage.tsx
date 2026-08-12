import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import "@/components/cofeel.css";

const COUNTRIES = [
  { flag: "🇸🇳", code: "+221", placeholder: "77 123 45 67" },
  { flag: "🇫🇷", code: "+33", placeholder: "6 12 34 56 78" },
  { flag: "🇲🇷", code: "+222", placeholder: "22 12 34 56" },
  { flag: "🇨🇦", code: "+1", placeholder: "514 123 4567" },
] as const;

export default function InvitePage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") || "";

  const [invitation, setInvitation] = useState<any>(null);
  const [loadingInv, setLoadingInv] = useState(true);
  const [invError, setInvError] = useState("");

  const [countryIdx, setCountryIdx] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      setInvError(t("invite.invalidLink"));
      setLoadingInv(false);
      return;
    }
    supabase
      .from("invitations")
      .select("*")
      .eq("token", token)
      .eq("used", false)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setInvError(t("invite.invalidOrUsed"));
        } else if (new Date(data.expires_at) < new Date()) {
          setInvError(t("invite.expired"));
        } else {
          setInvitation(data);
          if (data.name) setName(data.name);
          if (data.phone) setPhone(data.phone);
        }
        setLoadingInv(false);
      });
  }, [token]);

  const handleSubmit = async () => {
    setError("");
    if (!name.trim()) { setError(t("invite.nameRequired")); return; }
    if (!phone.trim()) { setError(t("invite.phoneRequired")); return; }
    if (password.length < 6) { setError(t("invite.passwordTooShort")); return; }

    setSubmitting(true);
    try {
      const fullPhone = COUNTRIES[countryIdx].code + phone.replace(/\D/g, "");
      const res = await supabase.functions.invoke("process-invitation", {
        body: { token, name, phone: fullPhone, password },
      });

      if (res.error) throw new Error(res.error.message);
      if (res.data?.error) throw new Error(res.data.error);

      setDone(true);
    } catch (e: any) {
      setError(e.message || t("invite.unknownError"));
    }
    setSubmitting(false);
  };

  if (loadingInv) {
    return (
      <div className="cofeel-app">
        <div className="lsc">
          <div className="ltit">Cofeel</div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 12 }}>{t("invite.loading")}</div>
        </div>
      </div>
    );
  }

  if (invError) {
    return (
      <div className="cofeel-app">
        <div className="lsc su">
          <div className="ltit">Cofeel</div>
          <div className="al al-e" style={{ width: "100%", marginTop: 16 }}>❌ {invError}</div>
          <button className="btn bo" style={{ marginTop: 16 }} onClick={() => navigate("/")}>
            {t("invite.backToLogin")}
          </button>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="cofeel-app">
        <div className="lsc su">
          <div className="ltit">Cofeel</div>
          <div className="al al-s" style={{ width: "100%", marginTop: 16 }}>
            ✅ {t("invite.success")}
          </div>
          <button className="btn bg" style={{ width: "100%", marginTop: 12 }} onClick={() => navigate("/")}>
            {t("invite.signIn")}
          </button>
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
          {t("invite.invited")}
        </div>
        <div className="lsub">{t("invite.complete")}</div>

        <div className="fg" style={{ width: "100%" }}>
          <label className="fl">{t("invite.fullName")}</label>
          <input className="fi" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("invite.namePlaceholder")} />
        </div>

        <div className="fg" style={{ width: "100%" }}>
          <label className="fl">{t("invite.phone")}</label>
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
                cursor: "pointer",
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
          <label className="fl">{t("invite.password")}</label>
          <input className="fi" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>

        {error && <div className="al al-e" style={{ width: "100%" }}>❌ {error}</div>}

        <button
          className="btn bg"
          disabled={submitting || !name || !phone || !password}
          onClick={handleSubmit}
          style={{ width: "100%", opacity: submitting ? 0.6 : 1 }}
        >
          {submitting ? t("invite.submitting") : t("invite.submit")}
        </button>

        <div style={{ marginTop: 24, fontSize: 11, color: "var(--muted)", textAlign: "center" }}>
          Cofeel Minanul Baxil Xadim © 2025 · v2.0
        </div>
      </div>
    </div>
  );
}
