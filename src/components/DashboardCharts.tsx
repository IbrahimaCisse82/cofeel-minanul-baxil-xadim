import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid,
} from "recharts";
import { fmt, METHOD_LABELS, type Contribution, type EventWithObjectives, type PersonalObjective } from "@/types/cofeel";

const COLORS = ["#C9963A", "#22C55E", "#3B82F6", "#A78BFA", "#EF4444", "#F59E0B", "#EC4899"];

export function ContributionEvolutionChart({ contributions }: { contributions: Contribution[] }) {
  const data = useMemo(() => {
    const byDate: Record<string, number> = {};
    contributions
      .filter((c) => c.supervisor_ok)
      .forEach((c) => {
        byDate[c.date] = (byDate[c.date] || 0) + c.amount;
      });
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, amount]) => ({ date: date.slice(5), amount }));
  }, [contributions]);

  if (data.length === 0) return null;

  return (
    <div className="card cp2" style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>📈 Évolution des Contributions</div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--bd)" />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted)" }} stroke="var(--bd)" />
          <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} stroke="var(--bd)" width={50} tickFormatter={(v) => fmt(v)} />
          <Tooltip
            contentStyle={{ background: "var(--s2)", border: "1px solid var(--bd)", borderRadius: 10, fontSize: 12 }}
            labelStyle={{ color: "var(--text)" }}
            formatter={(value: number) => [fmt(value), "Montant"]}
          />
          <Line type="monotone" dataKey="amount" stroke="#E8B95A" strokeWidth={2} dot={{ fill: "#C9963A", r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PaymentMethodChart({ contributions }: { contributions: Contribution[] }) {
  const data = useMemo(() => {
    const byMethod: Record<string, number> = {};
    contributions
      .filter((c) => c.supervisor_ok)
      .forEach((c) => {
        const label = METHOD_LABELS[c.method] || c.method;
        byMethod[label] = (byMethod[label] || 0) + c.amount;
      });
    return Object.entries(byMethod).map(([name, value]) => ({ name, value }));
  }, [contributions]);

  if (data.length === 0) return null;

  return (
    <div className="card cp2" style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>💳 Répartition par Méthode</div>
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ background: "var(--s2)", border: "1px solid var(--bd)", borderRadius: 10, fontSize: 12 }}
            formatter={(value: number) => [fmt(value), "Montant"]}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GoalsProgressChart({ events, personalObjs, contributions, userId }: {
  events: EventWithObjectives[];
  personalObjs: PersonalObjective[];
  contributions: Contribution[];
  userId: string;
}) {
  const data = useMemo(() => {
    const myObjs = personalObjs.filter((p) => p.user_id === userId);
    return myObjs.map((po) => {
      const done = contributions
        .filter((c) => c.user_id === userId && c.event_id === po.event_id && c.supervisor_ok)
        .reduce((s, c) => s + c.amount, 0);
      return {
        name: po.title.length > 12 ? po.title.slice(0, 12) + "…" : po.title,
        objectif: po.target_amount,
        atteint: done,
      };
    });
  }, [personalObjs, contributions, userId]);

  if (data.length === 0) return null;

  return (
    <div className="card cp2" style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>🎯 Progression des Objectifs</div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="var(--bd)" />
          <XAxis type="number" tick={{ fontSize: 10, fill: "var(--muted)" }} stroke="var(--bd)" tickFormatter={(v) => fmt(v)} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "var(--muted)" }} stroke="var(--bd)" width={80} />
          <Tooltip
            contentStyle={{ background: "var(--s2)", border: "1px solid var(--bd)", borderRadius: 10, fontSize: 12 }}
            formatter={(value: number) => [fmt(value)]}
          />
          <Bar dataKey="objectif" fill="var(--bd2)" radius={[0, 4, 4, 0]} />
          <Bar dataKey="atteint" fill="#22C55E" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
