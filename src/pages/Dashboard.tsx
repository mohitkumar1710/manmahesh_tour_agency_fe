import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, IndianRupee, CheckCircle2, Clock } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { apiFetch } from "@/config/api";
import AppCard from "@/components/ui/AppCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/gstCalculator";

type Range = "today" | "week" | "month" | "year" | "custom";

function getRangeDates(range: Range, customFrom?: string, customTo?: string) {
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const start = new Date(today);
  const end = new Date(today);
  switch (range) {
    case "today": break;
    case "week": start.setDate(today.getDate() - 6); break;
    case "month": start.setDate(1); break;
    case "year": start.setMonth(0, 1); break;
    case "custom":
      return { from: customFrom || fmt(today), to: customTo || fmt(today) };
  }
  return { from: fmt(start), to: fmt(end) };
}

const RANGES: { key: Range; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
  { key: "custom", label: "Custom" },
];

const COLORS = ["hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--muted-foreground))"];

export default function Dashboard() {
  const [range, setRange] = useState<Range>("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const { from, to } = useMemo(
    () => getRangeDates(range, customFrom, customTo),
    [range, customFrom, customTo]
  );

  const [stats, setStats] = useState<any>({ totalBills: 0, totalRevenue: 0, received: 0, pending: 0 });
  const [charts, setCharts] = useState<{ revenue: any[]; status: any[] }>({ revenue: [], status: [] });
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const [s, c, r]: any = await Promise.all([
          apiFetch(`/api/dashboard/stats?from=${from}&to=${to}`),
          apiFetch(`/api/dashboard/charts?from=${from}&to=${to}`),
          apiFetch(`/api/dashboard/recent`),
        ]);
        if (cancelled) return;
        setStats(s || { totalBills: 0, totalRevenue: 0, received: 0, pending: 0 });
        setCharts({
          revenue: c?.revenue || [],
          status: c?.status || [],
        });
        setRecent(Array.isArray(r) ? r : r?.items || []);
      } catch {
        if (!cancelled) {
          setStats({ totalBills: 0, totalRevenue: 0, received: 0, pending: 0 });
          setCharts({ revenue: [], status: [] });
          setRecent([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [from, to]);

  const cards = [
    { label: "Total Bills", value: stats.totalBills ?? 0, icon: FileText, accent: "border-l-primary", isCurrency: false },
    { label: "Total Revenue", value: stats.totalRevenue ?? 0, icon: IndianRupee, accent: "border-l-primary", isCurrency: true },
    { label: "Amount Received", value: stats.received ?? 0, icon: CheckCircle2, accent: "border-l-success", isCurrency: true },
    { label: "Amount Pending", value: stats.pending ?? 0, icon: Clock, accent: "border-l-destructive", isCurrency: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of your billing activity</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-secondary">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                  range === r.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {range === "custom" && (
            <div className="flex items-center gap-2">
              <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-9 px-2 rounded-md border border-input bg-background text-sm" />
              <span className="text-muted-foreground text-sm">to</span>
              <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-9 px-2 rounded-md border border-input bg-background text-sm" />
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <AppCard key={c.label} className={`p-5 border-l-4 ${c.accent}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{c.label}</span>
              <c.icon className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="mt-2 text-2xl font-bold tracking-tight">
              {c.isCurrency ? formatINR(Number(c.value) || 0) : (c.value ?? 0)}
            </div>
          </AppCard>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AppCard className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Revenue</h2>
            <span className="text-xs text-muted-foreground">{from} → {to}</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }}
                  formatter={(v: any) => formatINR(Number(v))}
                />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AppCard>

        <AppCard className="p-5">
          <h2 className="font-semibold mb-4">Status Breakdown</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.status} dataKey="value" nameKey="label" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {charts.status.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </AppCard>
      </div>

      {/* Recent */}
      <AppCard className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent Bills</h2>
          <Link to="/bills" className="text-sm text-primary hover:underline">View All →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground border-b border-border">
                <th className="py-2 font-medium">Invoice No.</th>
                <th className="py-2 font-medium">Client</th>
                <th className="py-2 font-medium">Date</th>
                <th className="py-2 font-medium text-right">Amount</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Loading…</td></tr>
              )}
              {!loading && recent.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">No recent bills</td></tr>
              )}
              {recent.slice(0, 5).map((b: any) => (
                <tr key={b.id || b.invoiceNumber} className="border-b border-border last:border-0">
                  <td className="py-3 font-medium">{b.invoiceNumber}</td>
                  <td className="py-3">{b.clientName}</td>
                  <td className="py-3 text-muted-foreground">{b.invoiceDate}</td>
                  <td className="py-3 text-right tabular-nums">{formatINR(Number(b.grandTotal) || 0)}</td>
                  <td className="py-3"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppCard>
    </div>
  );
}
