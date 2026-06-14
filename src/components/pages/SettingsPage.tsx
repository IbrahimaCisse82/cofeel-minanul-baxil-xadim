import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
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
  const { i18n } = useTranslation();
  const qc = useQueryClient();
  const canManageRate = hasPermission(user.role, "manageExchangeRate");
  const [showPermissions, setShowPermissions] = useState(false);
  const push = usePushNotifications();

  const { data: rateData } = useQuery({
    queryKey: ["exchange_rate"],
    queryFn: async () => {
      if (isDemo) return { rate: 655.957 };
      const { data, error } = await supabase
        .from("exchange_rate_settings")
        .select("*")
        .eq("currency_pair", "EUR/FCFA")
        .single();
      if (error) return { rate: 655.957 };
      return data;
    },
  });

  const [rate, setRate] = useState("");
  const [saved, setSaved] = useState(false);

  const updateRate = useMutation({
    mutationFn: async (newRate: number) => {
      const { error } = await supabase
        .from("exchange_rate_settings")
        .update({ rate: newRate, updated_by: user.user_id })
        .eq("currency_pair", "EUR/FCFA");
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["exchange_rate"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const handleSaveRate = () => {
    if (isDemo) { alert("🎮 Mode Démo : modification non disponible."); return; }
    const n = parseFloat(rate);
    if (!n || n <= 0) { alert("Taux invalide"); return; }
    updateRate.mutate(n);
  };

  const roles = Object.keys(ROLE_LABELS) as AppRole[];
  const permissions = Object.keys(PERMISSION_LABELS) as (keyof typeof PERMISSION_LABELS)[];

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 12 }} onClick={onBack} aria-label="Retour">← Retour</button>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>⚙️ Paramètres</div>

        {/* Language */}
        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🌐 Langue / Language</div>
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
                aria-label={`Langue ${l.label}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Onboarding replay */}
        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>👋 Guide de découverte</div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
            Revoyez la présentation interactive de Cofeel.
          </div>
          <button
            className="btn bo sm"
            style={{ width: "100%" }}
            onClick={() => {
              resetOnboarding(user.id);
              window.dispatchEvent(new CustomEvent("cofeel:replay-onboarding"));
            }}
            aria-label="Revoir l'introduction"
          >
            ▶ Revoir l'introduction
          </button>
        </div>

        {/* Exchange Rate */}
        {canManageRate && (
          <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>💱 Taux de Change EUR/FCFA</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
              Taux actuel : <strong style={{ color: "var(--goldL)" }}>{rateData?.rate ?? 655.957}</strong> FCFA pour 1 EUR
            </div>
            <div className="fg">
              <label className="fl">Nouveau taux</label>
              <input
                className="fi"
                type="number"
                step="0.001"
                placeholder={String(rateData?.rate ?? 655.957)}
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            </div>
            <button className="btn bg" onClick={handleSaveRate} disabled={!rate || updateRate.isPending}>
              {saved ? "✅ Enregistré !" : "💾 Mettre à jour le taux"}
            </button>
          </div>
        )}

        {/* Push Notifications */}
        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🔔 Notifications Push</div>
          {push.isSupported ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 12 }}>
                  {push.isSubscribed ? "Notifications activées" : "Activer les notifications push"}
                </div>
                <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2 }}>
                  Recevez des alertes de validation et contributions
                </div>
              </div>
              <Toggle
                on={push.isSubscribed}
                onToggle={async () => {
                  if (push.isSubscribed) {
                    await push.unsubscribe();
                  } else {
                    // VAPID key should be configured as env variable in production
                    const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
                    if (vapidKey) {
                      await push.subscribe(vapidKey);
                    } else {
                      const { toast } = await import("sonner");
                      toast.error("Clé VAPID non configurée. Contactez l'administrateur.");
                    }
                  }
                }}
              />
            </div>
          ) : (
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              Les notifications push ne sont pas supportées dans ce navigateur.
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
