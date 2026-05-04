import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { RoleBadge } from "@/components/ui-cofeel";
import { relTime, type ProfileWithRole, type AppRole, ROLE_LABELS } from "@/types/cofeel";

const ACTION_LABELS: Record<string, string> = {
  contribution_submitted: "Contribution soumise",
  contribution_validated_collector: "Validée (collecteur)",
  contribution_validated_supervisor: "Validée (superviseur)",
  contribution_rejected: "Contribution rejetée",
  contribution_resubmitted: "Contribution resoumise",
  event_created: "Événement créé",
  event_closed: "Événement clôturé",
  event_force_closed: "Clôture forcée",
  member_role_changed: "Rôle modifié",
  member_activated: "Membre activé",
  member_deactivated: "Membre désactivé",
  invitation_created: "Invitation créée",
  invitation_used: "Invitation utilisée",
};

const ACTION_TYPES = Object.keys(ACTION_LABELS);

interface Props {
  profiles: ProfileWithRole[];
  onBack: () => void;
}

export default function AuditPage({ profiles, onBack }: Props) {
  const { isDemo } = useAuth();
  const [filterAction, setFilterAction] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const { data: logs = [] } = useQuery({
    queryKey: ["audit_logs", filterAction, filterFrom, filterTo],
    queryFn: async () => {
      if (isDemo) return [];
      let q = supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .range(0, 99);

      if (filterAction) q = q.eq("action", filterAction);
      if (filterFrom) q = q.gte("created_at", filterFrom);
      if (filterTo) q = q.lte("created_at", filterTo + "T23:59:59");

      const { data, error } = await q;
      if (error) throw error;
      return data as any[];
    },
  });

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 12 }} onClick={onBack} aria-label="Retour">← Retour</button>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>📋 Journal d'Audit</div>

        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>🔍 Filtres</div>
          <div className="fg">
            <label className="fl">Action</label>
            <select className="fi" value={filterAction} onChange={(e) => setFilterAction(e.target.value)}>
              <option value="">Toutes les actions</option>
              {ACTION_TYPES.map((a) => <option key={a} value={a}>{ACTION_LABELS[a]}</option>)}
            </select>
          </div>
          <div className="frow">
            <div className="fg"><label className="fl">Du</label><input type="date" className="fi" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} /></div>
            <div className="fg"><label className="fl">Au</label><input type="date" className="fi" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} /></div>
          </div>
        </div>

        {isDemo && (
          <div className="al al-i" style={{ marginBottom: 12 }}>🎮 Le journal d'audit n'est pas disponible en mode démo.</div>
        )}

        {logs.length === 0 && !isDemo ? (
          <div className="card cp2"><div className="empty"><div className="empty-ic">📋</div><div className="empty-t">Aucun log d'audit</div></div></div>
        ) : (
          logs.map((log: any) => {
            const actor = profiles.find((p) => p.user_id === log.user_id);
            return (
              <div key={log.id} className="card cp2" style={{ marginBottom: 6, padding: "10px 12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>
                      {ACTION_LABELS[log.action] || log.action}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                      {actor ? (
                        <span>{actor.name} <RoleBadge role={actor.role} /></span>
                      ) : (
                        <span>Système</span>
                      )}
                    </div>
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>
                        {Object.entries(log.metadata).map(([k, v]) => (
                          <span key={k} style={{ marginRight: 8 }}>{k}: {String(v)}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 10, color: "var(--muted)", whiteSpace: "nowrap" }}>
                    {relTime(log.created_at)}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}
