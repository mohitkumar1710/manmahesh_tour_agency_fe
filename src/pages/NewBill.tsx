import { useMemo, useState } from "react";
import { Plus, Trash2, Printer, X } from "lucide-react";
import toast from "react-hot-toast";
import AppCard from "@/components/ui/AppCard";
import Button from "@/components/ui/AppButton";
import { INDIAN_STATES } from "@/lib/indianStates";
import {
  LineItem, TaxType, calculateTotals, formatINR, lineTotal, numberToWordsIndian,
} from "@/lib/gstCalculator";

const todayStr = () => new Date().toISOString().slice(0, 10);
const plusDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

// Temporary fallback until the backend sends the real bill number.
const generateBillNumber = () => Math.floor(Math.random() * 9999) + 1;

const generateInvoiceNumber = (seq: number) => {
  const now = new Date();
  const y = now.getFullYear();
  const yy = (y + 1).toString().slice(-2);
  return `INV/${y}-${yy}/${seq}`;
};

const rid = () => Math.random().toString(36).slice(2, 9);
const STATUSES: ("Draft" | "Unpaid" | "Paid")[] = ["Draft", "Unpaid", "Paid"];

export default function NewBill() {
  const [billSeq] = useState(() => generateBillNumber());

  // Client
  const [client, setClient] = useState({
    name: "", address: "", city: "", state: "",
    pincode: "", phone: "", mobile: "", email: "", gstin: "",
  });

  // Travel Details
  const [travelDetails, setTravelDetails] = useState({
    datesFrom: "", datesTo: "", hotelName: "", roomNo: "",
    vehicleNo: "", advance: "", balance: "",
  });

  // Invoice
  const [invoiceNumber] = useState(generateInvoiceNumber(billSeq));
  const [invoiceDate, setInvoiceDate] = useState(todayStr());
  const [dueDate, setDueDate] = useState(plusDays(30));
  const [status, setStatus] = useState<"Draft" | "Unpaid" | "Paid">("Draft");
  const [placeOfSupply, setPlaceOfSupply] = useState("");
  const [reverseCharge, setReverseCharge] = useState(false);

  // Line items
  const [items, setItems] = useState<LineItem[]>([
    { id: rid(), serviceDate: todayStr(), description: "", hsn: "", qty: 1, unit: "Nos", rate: 0 },
  ]);

  // Tax
  const [taxType, setTaxType] = useState<TaxType>("intra");
  const [taxRate, setTaxRate] = useState(5);
  const [discount, setDiscount] = useState(0);

  // Additional
  const [notes, setNotes] = useState("");
  const [bankDetails, setBankDetails] = useState("");

  // Modals
  const [previewModal, setPreviewModal] = useState(false);

  const totals = useMemo(
    () => calculateTotals(items, taxType, taxRate, discount),
    [items, taxType, taxRate, discount]
  );

  const addRow = () =>
    setItems((arr) => [...arr, { id: rid(), serviceDate: travelDetails.datesFrom || invoiceDate, description: "", hsn: "", qty: 1, unit: "Nos", rate: 0 }]);
  const removeRow = (id: string) =>
    setItems((arr) => (arr.length > 1 ? arr.filter((i) => i.id !== id) : arr));
  const updateRow = (id: string, patch: Partial<LineItem>) =>
    setItems((arr) => arr.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const validate = () => {
    if (!client.name) { toast.error("Client name is required"); return false; }
    if (!client.address) { toast.error("Address is required"); return false; }
    if (!client.phone) { toast.error("Telephone is required"); return false; }
    if (items.every((i) => !i.description)) { toast.error("Add at least one line item"); return false; }
    return true;
  };

  const handlePreviewSubmit = () => {
    if (!validate()) return;
    setPreviewModal(true);
  };

  const handleSubmitAndPrint = () => {
    const preview = document.getElementById("invoice-print");
    if (!preview) {
      toast.error("Preview is not ready yet");
      return;
    }

    const printWindow = window.open("", "_blank", "noopener,noreferrer,width=1024,height=900");
    if (!printWindow) {
      toast.error("Please allow pop-ups to print the bill");
      return;
    }

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${invoiceNumber}</title>
          <style>
            * { box-sizing: border-box; }
            body {
              margin: 0;
              padding: 24px;
              font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
              background: #f8fafc;
              color: #0f172a;
            }
            #invoice-print {
              max-width: 960px;
              margin: 0 auto;
              background: white;
            }
            @media print {
              body {
                padding: 0;
                background: white;
              }
              #invoice-print {
                max-width: none;
                border: none !important;
                border-radius: 0 !important;
                box-shadow: none !important;
              }
              @page { size: A4; margin: 12mm; }
            }
          </style>
        </head>
        <body>
          ${preview.outerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setPreviewModal(false);
    setTimeout(() => printWindow.print(), 250);
  };

  const previewProps = {
    billSeq, invoiceNumber, invoiceDate, dueDate, client, items, totals,
    taxType, taxRate, notes, bankDetails, placeOfSupply,
    reverseCharge, status, travelDetails,
  };

  return (
    <div className="space-y-6 pb-28">
      {/* Page heading */}
      <div className="rounded-[28px] border border-primary/15 bg-gradient-to-br from-card via-card to-primary/5 p-6 shadow-[0_20px_60px_rgba(79,70,229,0.08)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary/70">Bill Entry</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">New Tax Invoice</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Fill the bill details cleanly, preview it, then print or save it as PDF.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-primary/20 bg-primary/10 px-4 py-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">Current Bill</span>
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="text-sm font-semibold text-foreground">#{billSeq}</span>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Manmahesh Tour 'N' Travels - GSTIN: 02AAYPD3295J1ZE
        </p>
      </div>

      {/* Bill serial badge */}
      <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 shadow-sm">
        <span className="text-xs font-medium text-primary">Bill #{billSeq}</span>
        <span className="text-xs text-muted-foreground">·</span>
        <span className="text-xs text-muted-foreground">{invoiceNumber}</span>
      </div>

      {/* Only show the form — no live preview on screen */}
      <div className="w-full max-w-5xl space-y-5">

        {/* A — Client Details */}
        <AppCard className="space-y-4 rounded-[28px] border-white/70 bg-white/90 p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)] backdrop-blur">
          <h2 className="font-semibold text-base">Client Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Name *">
              <input className={inputCls} value={client.name}
                onChange={(e) => setClient({ ...client, name: e.target.value })} />
            </Field>
            <Field label="Telephone *">
              <input className={inputCls} value={client.phone}
                onChange={(e) => setClient({ ...client, phone: e.target.value })} />
            </Field>
            <Field label="Address *" className="sm:col-span-2">
              <textarea rows={2} className={inputCls} value={client.address}
                onChange={(e) => setClient({ ...client, address: e.target.value })} />
            </Field>
            <Field label="Mobile">
              <input className={inputCls} value={client.mobile}
                onChange={(e) => setClient({ ...client, mobile: e.target.value })} />
            </Field>
            <Field label="City / State">
              <select className={inputCls} value={client.state}
                onChange={(e) => setClient({ ...client, state: e.target.value })}>
                <option value="" disabled>Select State</option>
                {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Email / Remarks" className="sm:col-span-2">
              <input type="text" className={inputCls} value={client.email}
                onChange={(e) => setClient({ ...client, email: e.target.value })} />
            </Field>
          </div>
        </AppCard>

        {/* B — Travel Details */}
        <AppCard className="space-y-4 rounded-[28px] border-white/70 bg-white/90 p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)] backdrop-blur">
          <h2 className="font-semibold text-base">Travel Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Dates From">
              <input type="date" className={inputCls} value={travelDetails.datesFrom}
                onChange={(e) => setTravelDetails({ ...travelDetails, datesFrom: e.target.value })} />
            </Field>
            <Field label="Dates To">
              <input type="date" className={inputCls} value={travelDetails.datesTo}
                onChange={(e) => setTravelDetails({ ...travelDetails, datesTo: e.target.value })} />
            </Field>
            <Field label="Hotel Name" className="sm:col-span-2">
              <input className={inputCls} placeholder="Hotel name" value={travelDetails.hotelName}
                onChange={(e) => setTravelDetails({ ...travelDetails, hotelName: e.target.value })} />
            </Field>
            <Field label="Room No.">
              <input className={inputCls} placeholder="Room number" value={travelDetails.roomNo}
                onChange={(e) => setTravelDetails({ ...travelDetails, roomNo: e.target.value })} />
            </Field>
            <Field label="Vehicle No.">
              <input className={inputCls} placeholder="e.g. HP01AB1234" value={travelDetails.vehicleNo}
                onChange={(e) => setTravelDetails({ ...travelDetails, vehicleNo: e.target.value })} />
            </Field>
            <Field label="Advance Rs.">
              <input type="number" min="0" step="0.01" className={inputCls}
                placeholder="0.00" value={travelDetails.advance}
                onChange={(e) => setTravelDetails({ ...travelDetails, advance: e.target.value })} />
            </Field>
            <Field label="Balance Rs.">
              <input type="number" min="0" step="0.01" className={inputCls}
                placeholder="0.00" value={travelDetails.balance}
                onChange={(e) => setTravelDetails({ ...travelDetails, balance: e.target.value })} />
            </Field>
          </div>
        </AppCard>

        {/* C — Invoice Info */}
        <AppCard className="space-y-4 rounded-[28px] border-white/70 bg-white/90 p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)] backdrop-blur">
          <h2 className="font-semibold text-base">Bill Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Bill Number">
              <input className={inputCls} value={invoiceNumber} readOnly
                style={{ background: "hsl(var(--secondary))", cursor: "default" }} />
            </Field>
            <Field label="Dated">
              <input type="date" className={inputCls} value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)} />
            </Field>
            <Field label="Location">
              <select className={inputCls} value={placeOfSupply}
                onChange={(e) => setPlaceOfSupply(e.target.value)}>
                <option value="" disabled>Select State</option>
                {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Customer Remarks">
              <input className={inputCls} value={notes}
                onChange={(e) => setNotes(e.target.value)} placeholder="Optional remarks" />
            </Field>
            <Field label="Status">
              <div className="inline-flex p-1 rounded-md bg-secondary">
                {STATUSES.map((s) => (
                  <button key={s} type="button" onClick={() => setStatus(s)}
                    className={`px-3 py-1.5 text-sm rounded ${status === s ? "bg-card shadow-sm font-medium" : "text-muted-foreground"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Due Date">
              <input type="date" className={inputCls} value={dueDate}
                onChange={(e) => setDueDate(e.target.value)} />
            </Field>
          </div>
        </AppCard>

        {/* D — Tour / Line Items */}
        <AppCard className="space-y-4 rounded-[28px] border-white/70 bg-white/90 p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)] backdrop-blur">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">Tour Entries</h2>
            <Button size="sm" variant="outline" onClick={addRow}>
              <Plus className="h-4 w-4" /> Add Row
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border">
                  <th className="py-2 font-medium w-36">Date</th>
                  <th className="py-2 font-medium">Tour</th>
                  <th className="py-2 font-medium w-16">Qty</th>
                  <th className="py-2 font-medium w-24">Rate (Rs.)</th>
                  <th className="py-2 font-medium w-24 text-right">Amount</th>
                  <th className="py-2 w-8"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={it.id} className="border-b border-border last:border-0">
                    <td className="py-2">
                      <input type="date" className={cellCls} value={it.serviceDate || ""}
                        onChange={(e) => updateRow(it.id, { serviceDate: e.target.value })} />
                    </td>
                    <td className="py-2">
                      <input className={cellCls} value={it.description}
                        onChange={(e) => updateRow(it.id, { description: e.target.value })} placeholder={`Tour entry ${idx + 1}`} />
                    </td>
                    <td className="py-2">
                      <input type="number" min="0" className={cellCls} value={it.qty}
                        onChange={(e) => updateRow(it.id, { qty: Number(e.target.value) })} />
                    </td>
                    <td className="py-2">
                      <input type="number" min="0" step="0.01" className={cellCls} value={it.rate}
                        onChange={(e) => updateRow(it.id, { rate: Number(e.target.value) })} />
                    </td>
                    <td className="py-2 text-right tabular-nums font-medium">
                      {formatINR(lineTotal(it))}
                    </td>
                    <td className="py-2 text-right">
                      <button onClick={() => removeRow(it.id)}
                        className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AppCard>

        {/* E — Tax & Totals */}
        <AppCard className="space-y-4 rounded-[28px] border-white/70 bg-white/90 p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)] backdrop-blur">
          <h2 className="font-semibold text-base">Tax & Totals</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Tax Type">
              <div className="inline-flex p-1 rounded-md bg-secondary">
                <button type="button" onClick={() => setTaxType("intra")}
                  className={`px-3 py-1.5 text-sm rounded ${taxType === "intra" ? "bg-card shadow-sm font-medium" : "text-muted-foreground"}`}>
                  Intra (CGST+SGST)
                </button>
                <button type="button" onClick={() => setTaxType("inter")}
                  className={`px-3 py-1.5 text-sm rounded ${taxType === "inter" ? "bg-card shadow-sm font-medium" : "text-muted-foreground"}`}>
                  Inter (IGST)
                </button>
              </div>
            </Field>
            <Field label="Tax Rate">
              <select className={inputCls} value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}>
                {[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}
              </select>
            </Field>
            <Field label="Discount (₹)">
              <input type="number" min="0" step="0.01" className={inputCls} value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))} />
            </Field>
          </div>
          <div className="bg-secondary/50 rounded-lg p-4 space-y-1.5 text-sm">
            <Row label="Subtotal" value={formatINR(totals.subtotal)} />
            <Row label="Discount" value={`- ${formatINR(totals.discount)}`} />
            {taxType === "intra" ? (
              <>
                <Row label={`CGST (${taxRate / 2}%)`} value={formatINR(totals.cgst)} />
                <Row label={`SGST (${taxRate / 2}%)`} value={formatINR(totals.sgst)} />
              </>
            ) : (
              <Row label={`IGST (${taxRate}%)`} value={formatINR(totals.igst)} />
            )}
            <div className="h-px bg-border my-2" />
            <Row label="Grand Total" value={formatINR(totals.grandTotal)} bold />
            <p className="text-xs text-muted-foreground italic mt-1">
              {numberToWordsIndian(totals.grandTotal)}
            </p>
          </div>
        </AppCard>

        {/* F — Additional */}
        <AppCard className="space-y-4 rounded-[28px] border-white/70 bg-white/90 p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)] backdrop-blur">
          <h2 className="font-semibold text-base">Additional</h2>
          <Field label="Notes / Payment Terms">
            <textarea rows={3} className={inputCls} value={notes}
              onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <Field label="Bank / UPI Details">
            <input className={inputCls} value={bankDetails}
              onChange={(e) => setBankDetails(e.target.value)} />
          </Field>
        </AppCard>
      </div>

      {/* ── Sticky bottom bar ── */}
      <div className="fixed bottom-0 inset-x-0 bg-card/95 backdrop-blur border-t border-border z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-wrap gap-2 justify-end">
          <Button onClick={handlePreviewSubmit} size="lg">
            <Printer className="h-4 w-4" /> Proceed to Submit
          </Button>
        </div>
      </div>

      {/* ── Email Modal ── */}
      {/* ── Print Preview Modal — only opens after user clicks "Preview & Submit" ── */}
      {previewModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center overflow-y-auto py-6 px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl">

            {/* Modal header bar */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Invoice Preview</h2>
                <p className="text-xs text-slate-500">Bill #{billSeq} - Review before printing or saving as PDF</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSubmitAndPrint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
                >
                  <Printer className="h-4 w-4" /> Submit and Print Bill
                </button>
                <button
                  onClick={() => setPreviewModal(false)}
                  className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Invoice preview inside modal */}
            <div className="p-6 bg-slate-100">
              <InvoicePreview {...previewProps} />
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

/* ── Helpers ── */

const inputCls = "w-full h-11 rounded-xl border border-slate-200 bg-white/90 px-3 text-sm shadow-sm transition-all focus:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/10";
const cellCls  = "w-full h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm shadow-sm transition-all focus:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/10";

function Field({ label, children, className = "" }: {
  label: string; children: React.ReactNode; className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs font-medium text-muted-foreground mb-1">{label}</span>
      {children}
    </label>
  );
}

function Row({ label, value, bold = false }: {
  label: string; value: string; bold?: boolean;
}) {
  return (
    <div className={`flex justify-between ${bold ? "text-base font-semibold" : ""}`}>
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

/* ── Invoice Preview (only renders inside the modal + for print) ── */

function InvoicePreview(props: any) {
  const {
    billSeq, invoiceNumber, invoiceDate, client, items, totals,
    notes, placeOfSupply, status, travelDetails,
  } = props;

  const previewRows = [
    ...items,
    ...Array.from({ length: Math.max(0, 10 - items.length) }, (_, idx) => ({
      id: `blank-${idx}`,
      serviceDate: "",
      description: "",
      qty: "",
      rate: "",
    })),
  ];

  const summaryTotal = Number(totals?.grandTotal) || 0;

  return (
    <div id="invoice-print" className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-[#9d6576] bg-[#f6b5c7] text-slate-900 shadow-[0_10px_30px_rgba(125,72,91,0.18)] print:shadow-none">
      <div className="border-b border-[#9d6576] px-6 py-4 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#7d485b]">Tax Invoice</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">Manmahesh Tour 'N' Travels</p>
        <p className="mt-1 text-sm font-semibold uppercase">Approved by H.P. Tourism Deptt.</p>
        <p className="mt-2 text-sm">2, Bawa Market, Shimla-171003 (Himachal Pradesh)</p>
        <p className="text-xs">E-mail: manmahesh.tours@rediffmail.com | Visit us at: www.manmaheshtravels.in</p>
      </div>

      <div className="grid gap-4 px-6 py-5 md:grid-cols-[1fr_160px]">
        <div className="space-y-2 text-sm">
          <PreviewLine label="Name" value={client.name} />
          <PreviewLine label="Address" value={client.address} />
          <div className="grid gap-3 sm:grid-cols-2">
            <PreviewLine label="Tel." value={client.phone} />
            <PreviewLine label="Mobile" value={client.mobile} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <PreviewLine label="Dates From" value={travelDetails.datesFrom} />
            <PreviewLine label="To" value={travelDetails.datesTo} />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <PreviewLine label="Hotel Name" value={travelDetails.hotelName} />
            <PreviewLine label="Room No." value={travelDetails.roomNo} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <PreviewLine label="Total Rs." value={summaryTotal ? formatINR(summaryTotal) : ""} />
            <PreviewLine label="Advance Rs." value={travelDetails.advance} />
            <PreviewLine label="Balance Rs." value={travelDetails.balance} />
            <PreviewLine label="Vehicle No." value={travelDetails.vehicleNo} />
          </div>
        </div>

        <div className="rounded-lg border border-[#9d6576] bg-[#f9c8d5] p-4 text-sm">
          <div className="border-b border-[#9d6576] pb-3">
            <p className="text-xs uppercase tracking-wide text-[#7d485b]">No.</p>
            <p className="mt-1 text-3xl font-bold">{billSeq}</p>
          </div>
          <div className="pt-3">
            <p className="text-xs uppercase tracking-wide text-[#7d485b]">Dated</p>
            <p className="mt-1 font-semibold">{invoiceDate || ""}</p>
            <p className="mt-3 text-xs uppercase tracking-wide text-[#7d485b]">Location</p>
            <p className="mt-1">{placeOfSupply}</p>
            <p className="mt-3 text-xs uppercase tracking-wide text-[#7d485b]">Bill Ref.</p>
            <p className="mt-1 text-xs">{invoiceNumber}</p>
          </div>
        </div>
      </div>

      <div className="px-6 pb-2">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-[#9d6576] text-left">
              <th className="w-40 border-r border-[#9d6576] px-3 py-2 font-semibold">Date</th>
              <th className="px-3 py-2 font-semibold">Tour</th>
            </tr>
          </thead>
          <tbody>
            {previewRows.map((it: any, idx: number) => (
              <tr key={it.id || idx} className="border-b border-[#b98394] align-top">
                <td className="h-10 border-r border-[#b98394] px-3 py-2">{it.serviceDate || ""}</td>
                <td className="h-10 px-3 py-2">{it.description || ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-6 px-6 py-6 md:grid-cols-[1fr_220px]">
        <div>
          <p className="text-sm">1. All disputes subject to Shimla jurisdiction.</p>
          <p className="text-sm">2. Advance Not Refundable.</p>
          <div className="mt-6">
            <p className="text-sm font-semibold">Customer Remarks</p>
            <div className="mt-2 min-h-20 border-b border-dashed border-[#7d485b] text-sm">{notes || client.email || ""}</div>
          </div>
          <div className="mt-10 w-44 border-t border-[#7d485b] pt-2 text-sm">Customer Signature</div>
        </div>

        <div className="flex flex-col justify-end text-right">
          <p className="text-lg font-semibold">For M.T.N.T.</p>
          <p className={`mt-3 text-sm font-medium ${
            status === "Paid" ? "text-green-700" : status === "Unpaid" ? "text-red-700" : "text-[#7d485b]"
          }`}>
            Status: {status}
          </p>
          <div className="mt-20 ml-auto w-40 border-t border-[#7d485b] pt-2 text-sm">Signature</div>
        </div>
      </div>
    </div>
  );
}

function PreviewLine({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="grid grid-cols-[auto_1fr] items-end gap-2">
      <span className="whitespace-nowrap text-sm font-medium">{label}</span>
      <span className="min-h-6 border-b border-dashed border-[#7d485b] px-1 text-sm">{value || ""}</span>
    </div>
  );
}
