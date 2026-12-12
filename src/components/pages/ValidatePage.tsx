import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Av, StepBar } from "@/components/ui-cofeel";
import DailyValidationForm from "@/components/DailyValidationForm";
import RejectReasonModal from "@/components/modals/RejectReasonModal";
import { canSuperviseEnhanced } from "@/types/permissions";
import {
  fmt, isAdmin, canCollect,
  ROLE_COLORS, METHOD_LABELS,
  type ProfileWithRole, type EventWithObjectives, type Contribution, type ResubmitUpdates,
} from "@/types/cofeel";

interface Props {
  user: ProfileWithRole;
  contributions: Contribution[];
  events: EventWithObjectives[];
  profiles: ProfileWithRole[];
  onValidate: (id: string, type: "collector" | "supervisor") => void;
  onReject: (id: string, reason?: string) => void;
  onResubmit: (id: string, updates: ResubmitUpdates) => void;
}

export default function ValidatePage({ user, contributions, events, profiles, onValidate, onReject, onResubmit }: Props) {
  const { t } = useTranslation();
  const admin = isAdmin(user.role);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<ResubmitUpdates>({});

  const pending = useMemo(() => {
    return contributions.filter((c) => {
      if (c.supervisor_ok || c.status === "rejected" || c.status === "permanently_rejected" || c.status === "expired") return false;
      const ev = events.find((e) => e.id === c.event_id);
      if (!ev) return false;
      if (admin) return true;
      if (canCollect(user.id, ev) && !c.collector_ok) return true;
      if (canSuperviseEnhanced(user.id, user.role, ev) && c.collector_ok && !c.supervisor_ok) return true;
      return false;
    });
  }, [contributions, events, admin, user.id, user.role]);

  // Rejected contributions belonging to the current user (for resubmission)
  const myRejected = useMemo(() => {
    return contributions.filter((c) => c.user_id === user.user_id && c.status === "rejected" && c.rejection_count < 3);
  }, [contributions, user.user_id]);

  const myPermanentlyRejected = useMemo(() => {
    return contributions.filter((c) => c.user_id === user.user_id && (c.status === "permanently_rejected" || (c.status === "rejected" && c.rejection_count >= 3)));
  }, [contributions, user.user_id]);

  return (
    <div className="screen" style={{ overflow: "hidden" }}>
      <div className="pg" style={{ overflow: "auto", height: "100%" }}>
        <DailyValidationForm user={user} events={events} contributions={contributions} />
        <div style={{ padding: "8px 0 14px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("validate.subtitle")}</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 2 }}>{t("validate.pendingCount", { count: pending.length })}</div>
        </div>

        {pending.length === 0
          ? <div className="card cp2"><div className="empty"><div className="empty-ic">✅</div><div className="empty-t">{t("validate.allDone")}</div></div></div>
          : pending.map((c) => {
            const ev = events.find((e) => e.id === c.event_id);
            const contrib = profiles.find((u) => u.user_id === c.user_id);
            const myCanCollect = !c.collector_ok && ev && (canCollect(user.id, ev) || admin);
            const myCanSuper = c.collector_ok && !c.supervisor_ok && ev && (canSuperviseEnhanced(user.id, user.role, ev) || admin);

            // Check if collector/supervisor is inactive
            const colProfile = ev ? profiles.find((p) => p.id === ev.collector_id) : null;
            const supProfile = ev ? profiles.find((p) => p.id === ev.supervisor_id) : null;
            const blocked = (colProfile && !colProfile.active) || (supProfile && !supProfile.active);

            return (
              <div key={c.id} className="cc su">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <div>
                    <div className="cam">{fmt(c.amount)}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{contrib?.name} · {METHOD_LABELS[c.method]}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>📅 {c.date} à {c.time}</div>
                    {c.currency === "EUR" && c.eur_amount && (
                      <div style={{ fontSize: 10, color: "var(--gold)", marginTop: 2 }}>€{c.eur_amount} → {fmt(c.amount)}</div>
                    )}
                  </div>
                  {contrib && <Av init={contrib.avatar} color={ROLE_COLORS[contrib.role]} size={44} />}
                </div>
                <StepBar collectorOk={c.collector_ok} supervisorOk={c.supervisor_ok} />
                {blocked ? (
                  <div style={{ fontSize: 11, color: "#EF4444", marginTop: 8, fontWeight: 600 }}>{t("validate.suspended")}</div>
                ) : (
                  <div style={{ display: "flex", gap: 7, marginTop: 8 }}>
                    {myCanCollect && <button className="btn bgr sm" style={{ flex: 1 }} onClick={() => onValidate(c.id, "collector")}>{t("validate.collector")}</button>}
                    {myCanSuper && <button className="btn bg sm" style={{ flex: 1 }} onClick={() => onValidate(c.id, "supervisor")}>{t("validate.supervisor")}</button>}
                    {(myCanCollect || myCanSuper) && <button className="btn br xs" onClick={() => setRejectingId(c.id)} aria-label={t("validate.reject")}>✕</button>}
                  </div>
                )}
              </div>
            );
          })
        }

        {/* Rejected contributions - Resubmission */}
        {myRejected.length > 0 && (
          <>
            <div style={{ padding: "14px 0 8px" }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#EF4444" }}>{t("validate.myRejected")}</div>
            </div>
            {myRejected.map((c) => {
              const ev = events.find((e) => e.id === c.event_id);
              const isEditing = editingId === c.id;
              return (
                <div key={c.id} className="cc su" style={{ borderLeft: "3px solid #EF4444" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                    <div>
                      <div className="cam">{fmt(c.amount)}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{ev?.title} · {METHOD_LABELS[c.method]}</div>
                    </div>
                    <span style={{ fontSize: 10, background: "rgba(239,68,68,0.12)", color: "#EF4444", padding: "2px 8px", borderRadius: 10, fontWeight: 700 }}>
                      {t("validate.rejectedTimes", { count: c.rejection_count })}
                    </span>
                  </div>
                  {c.rejection_reason && (
                    <div style={{ fontSize: 11, color: "#EF4444", background: "rgba(239,68,68,0.06)", padding: "4px 8px", borderRadius: 6, marginBottom: 6 }}>
                      💬 {c.rejection_reason}
                    </div>
                  )}
                  {isEditing ? (
                    <div style={{ marginTop: 8 }}>
                      <div className="fg">
                        <label className="fl">{t("common.amountFcfa")}</label>
                        <input type="number" className="fi" value={editData.amount || c.amount} onChange={(e) => setEditData({ ...editData, amount: Number(e.target.value) })} />
                      </div>
                      <div className="fg">
                        <label className="fl">{t("common.notes")}</label>
                        <textarea className="fi" rows={2} value={editData.notes ?? c.notes ?? ""} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} />
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="btn bo sm" style={{ flex: 1 }} onClick={() => setEditingId(null)}>{t("common.cancel")}</button>
                        <button className="btn bg sm" style={{ flex: 1 }} onClick={() => {
                          onResubmit(c.id, editData);
                          setEditingId(null);
                          setEditData({});
                        }}>{t("validate.resubmit")}</button>
                      </div>
                    </div>
                  ) : (
                    <button className="btn bo sm" style={{ width: "100%", marginTop: 6 }} onClick={() => { setEditingId(c.id); setEditData({ amount: c.amount, notes: c.notes }); }}>
                      {t("validate.editResubmit")}
                    </button>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* Permanently rejected */}
        {myPermanentlyRejected.length > 0 && (
          <>
            <div style={{ padding: "14px 0 8px" }}>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#991B1B" }}>{t("validate.permanentlyRejected")}</div>
            </div>
            {myPermanentlyRejected.map((c) => {
              const ev = events.find((e) => e.id === c.event_id);
              return (
                <div key={c.id} className="cc su" style={{ borderLeft: "3px solid #991B1B", opacity: 0.6 }}>
                  <div className="cam">{fmt(c.amount)}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{ev?.title} · {METHOD_LABELS[c.method]}</div>
                  <span style={{ fontSize: 10, background: "rgba(153,27,27,0.15)", color: "#991B1B", padding: "2px 8px", borderRadius: 10, fontWeight: 700, marginTop: 4, display: "inline-block" }}>
                    {t("validate.permanentlyRejectedBadge")}
                  </span>
                  {c.rejection_reason && (
                    <div style={{ fontSize: 11, color: "#991B1B", marginTop: 4 }}>💬 {c.rejection_reason}</div>
                  )}
                </div>
              );
            })}
          </>
        )}

        <div style={{ height: 16 }} />
      </div>

      {/* Reject Reason Modal */}
      {rejectingId && (
        <RejectReasonModal
          onConfirm={(reason) => {
            onReject(rejectingId, reason);
            setRejectingId(null);
          }}
          onCancel={() => setRejectingId(null)}
        />
      )}
    </div>
  );
}
