import { toast } from "sonner";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useUpdateProfile } from "@/hooks/useCofeelData";
import { ROLE_LABELS, ROLE_COLORS, type ProfileWithRole } from "@/types/cofeel";

const AVATARS = ["👤", "🧑", "👩", "🧔", "👳", "🧕", "👨‍💼", "👩‍💼", "🤵", "💎"];

export default function ProfilePage({ user, onBack }: { user: ProfileWithRole; onBack: () => void }) {
  const { t, i18n } = useTranslation();
  const { isDemo } = useAuth();
  const updateProfile = useUpdateProfile();
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar || "");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (isDemo) {
      toast.error(t("profile.demoDisabled"));
      return;
    }
    updateProfile.mutate({ id: user.id, name, avatar });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const roleColor = ROLE_COLORS[user.role] || "#888";

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 14, width: "auto" }} onClick={onBack}>{t("profile.back")}</button>

        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{
            width: 80, height: 80, borderRadius: "50%", margin: "0 auto 10px",
            background: `${roleColor}22`, color: roleColor,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 28, fontWeight: 800,
          }}>
            {avatar || user.name?.charAt(0)}
          </div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{user.name}</div>
          <span style={{
            fontSize: 10, background: roleColor + "18", color: roleColor,
            border: `1px solid ${roleColor}28`, borderRadius: 10,
            padding: "2px 8px", fontWeight: 700, display: "inline-block", marginTop: 4,
          }}>
            {ROLE_LABELS[user.role]}
          </span>
        </div>

        <div className="card cp2" style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>{t("profile.edit")}</div>

          <div className="fg">
            <label className="fl">{t("profile.fullName")}</label>
            <input className="fi" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="fg">
            <label className="fl">{t("profile.phone")}</label>
            <input className="fi" type="tel" value={user.phone || ""} readOnly disabled aria-readonly="true" />
            <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>{t("profile.phoneLocked")}</div>
          </div>

          <div className="fg">
            <label className="fl">{t("profile.avatar")}</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {AVATARS.map((a) => (
                <button
                  key={a}
                  onClick={() => setAvatar(a)}
                  style={{
                    width: 40, height: 40, borderRadius: 10, fontSize: 20,
                    background: avatar === a ? "var(--goldG)" : "var(--s1)",
                    border: `1.5px solid ${avatar === a ? "var(--goldB)" : "var(--bd)"}`,
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  {a}
                </button>
              ))}
            </div>
            <div style={{ marginTop: 6 }}>
              <label className="fl">{t("profile.initials")}</label>
              <input
                className="fi"
                maxLength={3}
                value={avatar}
                onChange={(e) => setAvatar(e.target.value.toUpperCase())}
                placeholder={t("profile.initialsPh")}
                style={{ width: 100 }}
              />
            </div>
          </div>

          <button className="btn bg" onClick={handleSave} disabled={!name.trim()}>
            {saved ? t("profile.saved") : t("profile.save")}
          </button>
        </div>

        <div className="card cp2">
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>{t("profile.info")}</div>
          <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.8 }}>
            <div><strong style={{ color: "var(--sub)" }}>{t("profile.email")} :</strong> {user.email}</div>
            <div><strong style={{ color: "var(--sub)" }}>{t("profile.role")} :</strong> {ROLE_LABELS[user.role]}</div>
            <div><strong style={{ color: "var(--sub)" }}>{t("profile.statusLabel")} :</strong> {user.active ? t("profile.active") : t("profile.inactive")}</div>
            <div><strong style={{ color: "var(--sub)" }}>{t("profile.memberSince")} :</strong> {new Date(user.created_at).toLocaleDateString(i18n.language === "en" ? "en-GB" : "fr-FR")}</div>
          </div>
        </div>
        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}
