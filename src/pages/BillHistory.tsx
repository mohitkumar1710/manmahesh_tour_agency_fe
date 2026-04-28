import { useEffect, useState } from "react";
import { Eye, Printer, Mail, Trash2, Download, Search } from "lucide-react";
import toast from "react-hot-toast";
import { apiFetch, BASE_URL, getHeaders } from "@/config/api";
import AppCard from "@/components/ui/AppCard";
import Button from "@/components/ui/AppButton";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import { formatINR } from "@/lib/gstCalculator";

const PAGE_SIZE = 10;

export default function BillHistory() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({ search: "", status: "All", from: "", to: "" });
  const [bills, setBills] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const q = new URLSearchParams({
          status: filters.status === "All" ? "" : filters.status,
          search: filters.search,
          from: filters.from,
          to: filters.to,
          page: String(page),
          pageSize: String(PAGE_SIZE),
        });
        const data: any = await apiFetch(`/api/invoices?${q.toString()}`);
        if (cancelled) return;
        setBills(data?.items || data || []);
        setTotal(data?.total ?? (Array.isArray(data) ? data.length : 0));
      } catch {
        if (!cancelled) { setBills([]); setTotal(0); }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [filters, page]);

  const apply = () => { setPage(1); setFilters({ search, status, from, to }); };

  const exportXlsx = async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/invoices/export`, { headers: getHeaders() });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoices-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      toast.success("Exported");
    } catch (e: any) {
      toast.error(e?.message || "Export failed");
    }
  };

  const handleDelete = async () => {
    if (!confirmDel) return;
    try {
      await apiFetch(`/api/invoices/${confirmDel}`, { method: "DELETE" });
      toast.success("Invoice deleted");
      setBills((b) => b.filter((x) => (x.id || x._id) !== confirmDel));
    } catch (e: any) {
      toast.error(e?.message || "Delete failed");
    } finally {
      setConfirmDel(null);
    }
  };

  const sendEmail = async (id: string) => {
    try {
      await apiFetch(`/api/invoices/${id}/send-email`, { method: "POST" });
      toast.success("Email sent");
    } catch (e: any) {
      toast.error(e?.message || "Failed to send");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bill History</h1>
          <p className="text-sm text-muted-foreground">All your invoices in one place</p>
        </div>
        <Button onClick={exportXlsx} variant="outline">
          <Download className="h-4 w-4" /> Export to Excel
        </Button>
      </div>

      <AppCard className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-muted-foreground mb-1">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Client name or invoice #"
                className="w-full h-10 pl-9 pr-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
              {["All", "Paid", "Unpaid", "Draft"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm" />
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-muted-foreground mb-1">To</label>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm" />
            </div>
            <Button onClick={apply} className="self-end">Apply</Button>
          </div>
        </div>
      </AppCard>

      <AppCard>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground border-b border-border bg-secondary/40">
                <th className="px-4 py-3 font-medium">Invoice No.</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Due</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">Loading…</td></tr>}
              {!loading && bills.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-12 text-center">
                  <p className="text-muted-foreground">No bills found</p>
                  <p className="text-xs text-muted-foreground mt-1">Try adjusting filters or create a new bill.</p>
                </td></tr>
              )}
              {bills.map((b: any) => {
                const id = b.id || b._id;
                return (
                  <tr key={id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                    <td className="px-4 py-3 font-medium">{b.invoiceNumber}</td>
                    <td className="px-4 py-3">{b.clientName || b.client?.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{b.invoiceDate}</td>
                    <td className="px-4 py-3 text-muted-foreground">{b.dueDate}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(Number(b.grandTotal) || 0)}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <IconBtn label="View" onClick={() => toast(`Invoice ${b.invoiceNumber}`)}><Eye className="h-4 w-4" /></IconBtn>
                        <IconBtn label="Print" onClick={() => window.print()}><Printer className="h-4 w-4" /></IconBtn>
                        <IconBtn label="Email" onClick={() => sendEmail(id)}><Mail className="h-4 w-4" /></IconBtn>
                        <IconBtn label="Delete" danger onClick={() => setConfirmDel(id)}><Trash2 className="h-4 w-4" /></IconBtn>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > PAGE_SIZE && (
          <div className="flex items-center justify-between p-4 border-t border-border">
            <span className="text-xs text-muted-foreground">
              Page {page} of {totalPages} • {total} results
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </AppCard>

      <Modal
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title="Delete invoice?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDel(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
      </Modal>
    </div>
  );
}

function IconBtn({ children, label, onClick, danger }: { children: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`p-2 rounded-md hover:bg-secondary ${danger ? "text-muted-foreground hover:text-destructive" : "text-muted-foreground hover:text-foreground"}`}
    >
      {children}
    </button>
  );
}
