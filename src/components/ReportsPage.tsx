import { useState, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { serializeCsv } from "@/lib/csv";
import {
  fmt, pct, ROLE_LABELS, ROLE_COLORS, METHOD_LABELS,
  type ProfileWithRole, type EventWithObjectives, type Contribution,
  type PaymentMethod,
} from "@/types/cofeel";
import "./cofeel.css";

interface Props {
  profiles: ProfileWithRole[];
  events: EventWithObjectives[];
  contributions: Contribution[];
}

export default function ReportsPage({ profiles, events, contributions }: Props) {
  const { t } = useTranslation();
  const [filterEvent, setFilterEvent] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const filtered = useMemo(() => {
    return contributions.filter((c) => {
      if (filterEvent && c.event_id !== filterEvent) return false;
      if (filterFrom && c.date < filterFrom) return false;
      if (filterTo && c.date > filterTo) return false;
      return true;
    });
  }, [contributions, filterEvent, filterFrom, filterTo]);

  const totalFiltered = filtered.reduce((s, c) => s + c.amount, 0);
  const validatedFiltered = filtered.filter((c) => c.supervisor_ok);
  const totalValidated = validatedFiltered.reduce((s, c) => s + c.amount, 0);
  const pendingFiltered = filtered.filter((c) => !c.supervisor_ok && c.status !== "rejected");
  const rejectedFiltered = filtered.filter((c) => c.status === "rejected");

  // Stats by method
  const byMethod = useMemo(() => {
    const map: Record<string, number> = {};
    filtered.forEach((c) => { map[c.method] = (map[c.method] || 0) + c.amount; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  // Top contributors
  const topContributors = useMemo(() => {
    const map: Record<string, number> = {};
    validatedFiltered.forEach((c) => { map[c.user_id] = (map[c.user_id] || 0) + c.amount; });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([uid, amount]) => ({
        profile: profiles.find((p) => p.user_id === uid),
        amount,
      }));
  }, [validatedFiltered, profiles]);

  // Stats by event
  const byEvent = useMemo(() => {
    const map: Record<string, { total: number; validated: number; count: number }> = {};
    filtered.forEach((c) => {
      if (!map[c.event_id]) map[c.event_id] = { total: 0, validated: 0, count: 0 };
      map[c.event_id].total += c.amount;
      map[c.event_id].count++;
      if (c.supervisor_ok) map[c.event_id].validated += c.amount;
    });
    return Object.entries(map).map(([eid, stats]) => ({
      event: events.find((e) => e.id === eid),
      ...stats,
    })).sort((a, b) => b.total - a.total);
  }, [filtered, events]);

  const handleExportCSV = () => {
    const headers = ["Date", "Heure", "Membre", "Événement", "Montant", "Méthode", "Statut"];
    const rows = filtered.map((c) => {
      const p = profiles.find((pr) => pr.user_id === c.user_id);
      const ev = events.find((e) => e.id === c.event_id);
      const status = c.supervisor_ok ? "Validé" : c.status === "rejected" ? "Rejeté" : "En attente";
      return [c.date, c.time, p?.name || "—", ev?.title || "—", c.amount, METHOD_LABELS[c.method], status];
    });
    const csv = serializeCsv([headers, ...rows]);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cofeel-rapport-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = useCallback(async () => {
    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

    doc.setFontSize(18);
    doc.setTextColor(201, 150, 58);
    doc.text("Cofeel — Rapport des Contributions", 14, 18);

    doc.setFontSize(10);
    doc.setTextColor(100);
    const dateStr = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
    doc.text(`Généré le ${dateStr}`, 14, 25);

    // Summary line
    doc.setFontSize(11);
    doc.setTextColor(40);
    doc.text(`Total: ${fmt(totalFiltered)}  |  Validé: ${fmt(totalValidated)}  |  En attente: ${pendingFiltered.length}  |  Rejetées: ${rejectedFiltered.length}`, 14, 33);

    const tableData = filtered.map((c) => {
      const p = profiles.find((pr) => pr.user_id === c.user_id);
      const ev = events.find((e) => e.id === c.event_id);
      const status = c.supervisor_ok ? "Validé" : c.status === "rejected" ? "Rejeté" : "En attente";
      return [c.date, c.time, p?.name || "—", ev?.title || "—", fmt(c.amount), METHOD_LABELS[c.method], status];
    });

    autoTable(doc, {
      startY: 38,
      head: [["Date", "Heure", "Membre", "Événement", "Montant", "Méthode", "Statut"]],
      body: tableData,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [201, 150, 58], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.save(`cofeel-rapport-${new Date().toISOString().split("T")[0]}.pdf`);
  }, [filtered, profiles, events, totalFiltered, totalValidated, pendingFiltered, rejectedFiltered]);

  return (
    <div className="screen">
      <div className="pg">
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>{t("reports.title")}</div>

        {/* FILTERS */}
        <div className="card cp2" style={{ marginBottom: 14, padding: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>{t("reports.filters")}</div>
          <div className="fg">
            <label className="fl">{t("reports.event")}</label>
            <select className="fi" value={filterEvent} onChange={(e) => setFilterEvent(e.target.value)}>
              <option value="">{t("reports.allEvents")}</option>
              {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
            </select>
          </div>
          <div className="frow">
            <div className="fg"><label className="fl">{t("reports.from")}</label><input type="date" className="fi" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} /></div>
            <div className="fg"><label className="fl">{t("reports.to")}</label><input type="date" className="fi" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} /></div>
          </div>
          <button className="btn bo sm" style={{ marginTop: 4 }} onClick={() => { setFilterEvent(""); setFilterFrom(""); setFilterTo(""); }}>
            {t("reports.reset")}
          </button>
        </div>

        {/* SUMMARY STATS */}
        <div className="sg" style={{ marginBottom: 14 }}>
          {[
            { ic: "💰", v: fmt(totalFiltered), l: t("reports.total"), cls: "gold" },
            { ic: "✅", v: fmt(totalValidated), l: t("reports.validated"), cls: "green" },
            { ic: "⏳", v: String(pendingFiltered.length), l: t("reports.pending"), cls: "blue" },
            { ic: "❌", v: String(rejectedFiltered.length), l: t("reports.rejected"), cls: "purple" },
          ].map((s, i) => (
            <div key={i} className={`st ${s.cls}`}>
              <span className="st-ic">{s.ic}</span>
              <div className="st-v">{s.v}</div>
              <div className="st-l">{s.l}</div>
            </div>
          ))}
        </div>

        {/* BY METHOD */}
        <div className="card cp2" style={{ marginBottom: 12, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{t("reports.byMethod")}</div>
          {byMethod.length === 0
            ? <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("reports.noData")}</div>
            : byMethod.map(([method, amount]) => {
              const p = totalFiltered > 0 ? pct(amount, totalFiltered) : 0;
              return (
                <div key={method} style={{ marginBottom: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                    <span>{METHOD_LABELS[method as PaymentMethod]}</span>
                    <span style={{ fontWeight: 700, color: "var(--goldL)" }}>{fmt(amount)} ({p}%)</span>
                  </div>
                  <div className="pb" style={{ height: 5 }}>
                    <div className="pb-f" style={{ width: `${p}%`, background: "linear-gradient(90deg,var(--gold),var(--goldL))" }} />
                  </div>
                </div>
              );
            })
          }
        </div>

        {/* TOP CONTRIBUTORS */}
        <div className="card cp2" style={{ marginBottom: 12, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{t("reports.topContributors")}</div>
          {topContributors.length === 0
            ? <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("reports.noValidated")}</div>
            : topContributors.map((tc, i) => (
              <div key={i} className="li" style={{ marginBottom: 4 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, fontWeight: 800, flexShrink: 0,
                  background: i === 0 ? "rgba(232,185,90,0.15)" : "var(--s1)",
                  color: i === 0 ? "var(--gold)" : "var(--sub)",
                }}>
                  {i + 1}
                </div>
                <div className="li-m">
                  <div className="li-t">{tc.profile?.name || "—"}</div>
                  <div className="li-s">{tc.profile ? ROLE_LABELS[tc.profile.role] : ""}</div>
                </div>
                <span style={{ fontWeight: 800, fontSize: 13, color: "var(--goldL)" }}>{fmt(tc.amount)}</span>
              </div>
            ))
          }
        </div>

        {/* BY EVENT */}
        <div className="card cp2" style={{ marginBottom: 12, padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{t("reports.byEvent")}</div>
          {byEvent.length === 0
            ? <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("reports.noData")}</div>
            : byEvent.map((be, i) => (
              <div key={i} style={{ marginBottom: 10, background: "var(--s2)", borderRadius: 10, padding: "8px 10px", border: "1px solid var(--bd)" }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{be.event?.title || "—"}</div>
                <div style={{ display: "flex", gap: 12, marginTop: 4, fontSize: 11, color: "var(--muted)" }}>
                  <span>{t("reports.totalLabel", { v: fmt(be.total) })}</span>
                  <span>{t("reports.validatedLabel", { v: fmt(be.validated) })}</span>
                  <span>{t("reports.countLabel", { count: be.count })}</span>
                </div>
              </div>
            ))
          }
        </div>

        {/* EXPORT */}
        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
          <button className="btn bg" style={{ flex: 1 }} onClick={handleExportCSV}>
            {t("reports.exportCsv")}
          </button>
          <button className="btn bg" style={{ flex: 1, background: "linear-gradient(135deg, #C9963A, #E8B95A)" }} onClick={handleExportPDF}>
            {t("reports.exportPdf")}
          </button>
        </div>

        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}
