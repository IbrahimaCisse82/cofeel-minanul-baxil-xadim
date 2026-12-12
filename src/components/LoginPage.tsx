import { useState, useRef, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_ACCOUNTS } from "@/data/demoData";
import { ROLE_LABELS, ROLE_COLORS, type AppRole } from "@/types/cofeel";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import "./cofeel.css";

const COUNTRIES = [
  { flag: "🇸🇳", code: "+221", placeholder: "77 123 45 67" },
  { flag: "🇫🇷", code: "+33", placeholder: "6 12 34 56 78" },
  { flag: "🇲🇷", code: "+222", placeholder: "22 12 34 56" },
  { flag: "🇨🇦", code: "+1", placeholder: "514 123 4567" },
] as const;

function DemoShareButton() {
  const { t } = useTranslation();
  const [shareRole, setShareRole] = useState<AppRole>("taloube");
  const handleCopy = () => {
    const url = `${window.location.origin}/?demo=true&role=${shareRole}`;
    navigator.clipboard.writeText(url).then(() => toast.success(t("login.linkCopied")));
  };
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <select
        value={shareRole}
        onChange={(e) => setShareRole(e.target.value as AppRole)}
        style={{ fontSize: 10, padding: "3px 6px", borderRadius: 6, border: "1px solid var(--bd)", background: "var(--s1)", color: "var(--text)" }}
        aria-label={t("login.demoRoleAria")}
      >
        {DEMO_ACCOUNTS.map((a) => (
          <option key={a.role} value={a.role}>{ROLE_LABELS[a.role]}</option>
        ))}
      </select>
      <button className="btn bo" style={{ fontSize: 10, padding: "3px 10px" }} onClick={handleCopy} aria-label={t("login.demoCopyAria")}>
        {t("login.demoShare")}
      </button>
    </div>
  );
}

export default function LoginPage() {
  const { t } = useTranslation();
  const { sendOtp, verifyOtp, loading, enterDemo } = useAuth();
  const [countryIdx, setCountryIdx] = useState(0);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // OTP step
  const [otpStep, setOtpStep] = useState(false);
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [fullPhone, setFullPhone] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCooldown = () => {
    setCooldown(60);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSubmit = async () => {
    setError("");
    if (!phone.trim()) { setError(t("login.phoneRequired")); return; }
    if (!password.trim()) { setError(t("login.passwordRequired")); return; }
    setSubmitting(true);
    try {
      const fp = COUNTRIES[countryIdx].code + phone.replace(/\D/g, "");
      setFullPhone(fp);
      const { error } = await sendOtp(fp, password);
      if (error) { setError(error.message); }
      else { setOtpStep(true); startCooldown(); }
    } catch (e) {
      setError((e instanceof Error && e.message) || t("login.unknownError"));
    }
    setSubmitting(false);
  };

  const handleOtpChange = (idx: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const newDigits = [...otpDigits];
    newDigits[idx] = val.slice(-1);
    setOtpDigits(newDigits);
    if (val && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (paste.length === 6) {
      setOtpDigits(paste.split(""));
      inputRefs.current[5]?.focus();
      e.preventDefault();
    }
  };

  const handleVerify = async () => {
    const code = otpDigits.join("");
    if (code.length !== 6) { setError(t("login.otpRequired")); return; }
    setError("");
    setSubmitting(true);
    try {
      const { error } = await verifyOtp(fullPhone, code, password);
      if (error) { setError(error.message); }
    } catch (e) {
      setError((e instanceof Error && e.message) || t("login.unknownError"));
    }
    setSubmitting(false);
  };

  const handleBack = () => {
    setOtpStep(false);
    setOtpDigits(["", "", "", "", "", ""]);
    setError("");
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
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 12 }}>{t("login.loading")}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="cofeel-app">
      <div className="lsc su" data-testid="login-page">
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
        <div className="lsub">{t("login.tagline")}</div>

        {!otpStep ? (
          <>
            <div className="fg" style={{ width: "100%" }}>
              <label className="fl">{t("login.phone")}</label>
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
                  data-testid="login-phone"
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
              <label className="fl">{t("login.password")}</label>
              <input className="fi" data-testid="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>

            {error && <div className="al al-e" style={{ width: "100%" }}>❌ {error}</div>}

            <button
              className="btn bg"
              data-testid="login-submit"
              disabled={submitting || !phone || !password}
              onClick={handleSubmit}
              style={{ width: "100%", opacity: submitting ? 0.6 : 1 }}
            >
              {submitting ? t("login.sending") : t("login.signIn")}
            </button>
          </>
        ) : (
          <>
            <div style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", marginBottom: 4 }}>
              {t("login.otpSent")}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "var(--gold)", textAlign: "center", marginBottom: 16 }}>
              {fullPhone}
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 16 }} onPaste={handleOtpPaste}>
              {otpDigits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  style={{
                    width: 44, height: 52, textAlign: "center", fontSize: 22, fontWeight: 800,
                    background: "rgba(232,185,90,0.06)", border: d ? "2px solid var(--gold)" : "1px solid rgba(232,185,90,0.18)",
                    borderRadius: 10, color: "var(--gold)", outline: "none",
                    transition: "border 0.2s",
                  }}
                />
              ))}
            </div>

            {error && <div className="al al-e" style={{ width: "100%" }}>❌ {error}</div>}

            <button
              className="btn bg"
              disabled={submitting || otpDigits.join("").length !== 6}
              onClick={handleVerify}
              style={{ width: "100%", opacity: submitting ? 0.6 : 1 }}
            >
              {submitting ? t("login.verifying") : t("login.verify")}
            </button>

            <button className="btn bo" style={{ width: "100%", marginTop: 8 }} onClick={handleBack}>
              {t("login.back")}
            </button>

            <button
              className="btn link"
              style={{ marginTop: 8, fontSize: 12, color: cooldown > 0 ? "var(--muted)" : "var(--gold)" }}
              disabled={submitting || cooldown > 0}
              onClick={async () => {
                setSubmitting(true);
                setError("");
                try {
                  const { error } = await sendOtp(fullPhone, password);
                  if (error) setError(error.message);
                  else { setOtpDigits(["", "", "", "", "", ""]); startCooldown(); }
                } catch (e) { setError((e instanceof Error && e.message) || t("login.unknownError")); }
                setSubmitting(false);
              }}
            >
              {cooldown > 0 ? t("login.resendIn", { s: cooldown }) : t("login.resend")}
            </button>
          </>
        )}

        <div style={{ marginTop: 16, fontSize: 12, color: "var(--muted)", textAlign: "center" }}>
          {t("login.inviteOnly")}
        </div>

        <div style={{ marginTop: 16, borderTop: "1px solid rgba(232,185,90,0.15)", paddingTop: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--gold)", textAlign: "center", marginBottom: 10, letterSpacing: 0.5 }}>
            {t("login.demoTitle")}
          </div>
          <div data-testid="demo-section" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                data-testid={`demo-btn-${acc.role}`}
                className="btn bo"
                onClick={() => enterDemo(acc.role)}
                style={{
                  fontSize: 11, padding: "6px 8px",
                  borderColor: ROLE_COLORS[acc.role] + "44",
                  color: ROLE_COLORS[acc.role],
                  textAlign: "left",
                  display: "flex", alignItems: "center", gap: 6,
                }}
              >
                <span style={{
                  width: 24, height: 24, borderRadius: "50%", fontSize: 9, fontWeight: 800,
                  background: ROLE_COLORS[acc.role] + "22", display: "flex", alignItems: "center", justifyContent: "center",
                }}>{acc.avatar}</span>
                <span style={{ lineHeight: 1.2 }}>
                  <div style={{ fontWeight: 700 }}>{ROLE_LABELS[acc.role].split(" ")[0]}</div>
                  <div style={{ fontSize: 9, opacity: 0.7 }}>{acc.name.split(" ")[0]}</div>
                </span>
              </button>
            ))}
          </div>
          <div style={{ marginTop: 8, textAlign: "center" }}>
            <DemoShareButton />
          </div>
        </div>

        <div style={{ marginTop: 16, fontSize: 11, color: "var(--muted)", textAlign: "center" }}>
          Cofeel Minanul Baxil Xadim © 2025 · v2.0
        </div>
      </div>
    </div>
  );
}
