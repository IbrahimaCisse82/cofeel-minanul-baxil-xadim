import { toast } from "sonner";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useAuditLog } from "@/hooks/useAuditLog";
import { useExchangeRate, useUpdateExchangeRate, DEFAULT_EUR_FCFA_RATE } from "@/hooks/cofeel/useExchangeRateData";
import { hasPermission } from "@/types/permissions";
import { PERMISSIONS_MATRIX, PERMISSION_LABELS } from "@/types/permissions";
import { ROLE_LABELS, type AppRole, type ProfileWithRole } from "@/types/cofeel";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { resetOnboarding } from "@/components/onboarding/OnboardingModal";
import { Toggle } from "@/components/ui-cofeel";

interface Props {
  user: ProfileWithRole;
  onBack: () => void;
}

export default function SettingsPage({ user, onBack }: Props) {
  const { isDemo } = useAuth();
  const { t, i18n } = useTranslation();
  const canManageRate = hasPermission(user.role, "manageExchangeRate");
  const [showPermissions, setShowPermissions] = useState(false);
  const push = usePushNotifications();

  const auditLog = useAuditLog();
  const { data: rateData } = useExchangeRate();
  const currentRate = rateData?.rate ?? DEFAULT_EUR_FCFA_RATE;
  const [rate, setRate] = useState("");
  const [saved, setSaved] = useState(false);
  const updateRate = useUpdateExchangeRate();

  // Garde-fou : un écart de plus de 10 % par rapport à la parité fixe est probablement une faute de frappe
  const parsedRate = parseFloat(rate);
  const rateFarFromParity = parsedRate > 0 && Math.abs(parsedRate - DEFAULT_EUR_FCFA_RATE) / DEFAULT_EUR_FCFA_RATE > 0.1;

  const handleSaveRate = () => {
    if (isDemo) { toast.error(t("settings.demoDisabled")); return; }
    const n = parseFloat(rate);
    if (!n || n <= 0 || !Number.isFinite(n)) { toast.error(t("settings.rateInvalid")); return; }
    const previous = currentRate;
    updateRate.mutate({ rate: n, userId: user.user_id }, {
      onSuccess: (newRate) => {
        auditLog({ action: "settings.exchange_rate", entity_type: "exchange_rate_settings", metadata: { previous, rate: newRate } });
        toast.success(t("settings.rateSavedToast", { rate: newRate }));
        setRate("");
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      },
      onError: (err) => toast.error((err as Error)?.message || t("common.error", "Une erreur est survenue")),
    });
  };

  const roles = Object.keys(ROLE_LABELS) as AppRole[];
  const permissions = Object.keys(PERMISSION_LABELS) as (keyof typeof PERMISSION_LABELS)[];

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 12 }} onClick={onBack} aria-label={t("common.back")}>{t("profile.back")}</button>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>{t("settings.header")}</div>

        {/* Language */}
        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{t("settings.language")}</div>
          <div style={{ display: "flex", gap: 8 }}>
            {[
              { code: "fr", label: "🇫🇷 Français" },
              { code: "en", label: "🇬🇧 English" },
            ].map((l) => (
              <button
                key={l.code}
                className={i18n.language?.startsWith(l.code) ? "btn bg sm" : "btn bo sm"}
                style={{ flex: 1 }}
                onClick={() => i18n.changeLanguage(l.code)}
                aria-label={t("settings.langAria", { label: l.label })}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Onboarding replay */}
        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{t("settings.guide")}</div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
            {t("settings.guideHint")}
          </div>
          <button
            className="btn bo sm"
            style={{ width: "100%" }}
            onClick={() => {
              resetOnboarding(user.id);
              window.dispatchEvent(new CustomEvent("cofeel:replay-onboarding"));
            }}
            aria-label={t("settings.replay")}
          >
            {t("settings.replay")}
          </button>
        </div>

        {/* Exchange Rate */}
        {canManageRate && (
          <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{t("settings.rateTitle")}</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
              {t("settings.rateCurrent")} <strong style={{ color: "var(--goldL)" }}>{currentRate}</strong> {t("settings.ratePerEur")}
              {rateData?.updated_at && (
                <div style={{ fontSize: 10, marginTop: 2 }}>
                  {t("settings.rateUpdatedAt", { date: new Date(rateData.updated_at).toLocaleString(i18n.language) })}
                </div>
              )}
            </div>
            <div className="fg">
              <label className="fl">{t("settings.rateNew")}</label>
              <input
                className="fi"
                type="number"
                step="0.001"
                placeholder={String(currentRate)}
                min="0"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
              {rateFarFromParity && (
                <div className="al al-w" style={{ marginTop: 6, fontSize: 11 }}>
                  {t("settings.rateFarWarning", { ref: DEFAULT_EUR_FCFA_RATE })}
                </div>
              )}
            </div>
            <button className="btn bg" onClick={handleSaveRate} disabled={!rate || updateRate.isPending}>
              {updateRate.isPending ? t("common.loading", "…") : saved ? t("settings.rateSaved") : t("settings.rateSave")}
            </button>
          </div>
        )}

        {/* Push Notifications */}
        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{t("settings.pushTitle")}</div>
          {push.isSupported ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 12 }}>
                  {push.isSubscribed ? t("settings.pushOn") : t("settings.pushOff")}
                </div>
                <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2 }}>
                  {t("settings.pushHint")}
                </div>
              </div>
              <Toggle
                on={push.isSubscribed}
                onToggle={async () => {
                  const { toast } = await import("sonner");
                  if (push.isSubscribed) {
                    await push.unsubscribe();
                    toast.success(t("settings.pushDisabled"));
                  } else {
                    const { VAPID_PUBLIC_KEY } = await import("@/lib/push");
                    const ok = await push.subscribe(VAPID_PUBLIC_KEY);
                    if (ok) toast.success(t("settings.pushEnabled"));
                    else toast.error(t("settings.pushRefused"));
                  }
                }}

              />
            </div>
          ) : (
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              {t("settings.pushUnsupported")}
            </div>
          )}
        </div>

        {/* Permissions Matrix */}
        <div className="card cp2" style={{ padding: 12 }}>
          <button
            className="btn bo sm"
            style={{ width: "100%", marginBottom: showPermissions ? 12 : 0 }}
            onClick={() => setShowPermissions(!showPermissions)}
          >
            {showPermissions ? "▼" : "▶"} Matrice des Permissions
          </button>
          {showPermissions && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ fontSize: 10, borderCollapse: "collapse", width: "100%", minWidth: 600 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: "4px 6px", borderBottom: "1px solid var(--bd)", position: "sticky", left: 0, background: "var(--bg)" }}>Permission</th>
                    {roles.map((r) => (
                      <th key={r} style={{ padding: "4px 4px", borderBottom: "1px solid var(--bd)", whiteSpace: "nowrap", fontSize: 8 }}>
                        {ROLE_LABELS[r].split(" ")[0]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {permissions.map((perm) => (
                    <tr key={perm}>
                      <td style={{ padding: "3px 6px", borderBottom: "1px solid var(--bd)", whiteSpace: "nowrap", position: "sticky", left: 0, background: "var(--bg)" }}>
                        {PERMISSION_LABELS[perm]}
                      </td>
                      {roles.map((r) => (
                        <td key={r} style={{ padding: "3px 4px", borderBottom: "1px solid var(--bd)", textAlign: "center" }}>
                          {PERMISSIONS_MATRIX[r][perm] ? "✅" : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}
