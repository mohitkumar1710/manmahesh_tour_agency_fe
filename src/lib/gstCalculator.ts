export interface LineItem {
  id: string;
  serviceDate?: string;
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
}

export type TaxType = "intra" | "inter";

export interface GstTotals {
  subtotal: number;
  discount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
}

export function lineTotal(item: LineItem) {
  return (Number(item.qty) || 0) * (Number(item.rate) || 0);
}

export function calculateTotals(
  items: LineItem[],
  taxType: TaxType,
  taxRate: number,
  discount: number
): GstTotals {
  const subtotal = items.reduce((s, i) => s + lineTotal(i), 0);
  const taxable = Math.max(0, subtotal - (Number(discount) || 0));
  const taxAmt = (taxable * (Number(taxRate) || 0)) / 100;
  const cgst = taxType === "intra" ? taxAmt / 2 : 0;
  const sgst = taxType === "intra" ? taxAmt / 2 : 0;
  const igst = taxType === "inter" ? taxAmt : 0;
  return {
    subtotal,
    discount: Number(discount) || 0,
    taxable,
    cgst,
    sgst,
    igst,
    grandTotal: taxable + cgst + sgst + igst,
  };
}

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(n || 0);
}

// Number to words (Indian system) — integer rupees + paise
const ones = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const tens = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ones[n];
  const t = Math.floor(n / 10), o = n % 10;
  return tens[t] + (o ? " " + ones[o] : "");
}
function threeDigits(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  return (h ? ones[h] + " Hundred" + (r ? " " : "") : "") + (r ? twoDigits(r) : "");
}

export function numberToWordsIndian(num: number): string {
  if (!num || isNaN(num)) return "Rupees Zero Only";
  const rupees = Math.floor(num);
  const paise = Math.round((num - rupees) * 100);

  if (rupees === 0 && paise === 0) return "Rupees Zero Only";

  const parts: string[] = [];
  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const rest = rupees % 1000;

  if (crore) parts.push(twoDigits(crore) + " Crore");
  if (lakh) parts.push(twoDigits(lakh) + " Lakh");
  if (thousand) parts.push(twoDigits(thousand) + " Thousand");
  if (rest) parts.push(threeDigits(rest));

  let words = "Rupees " + (parts.join(" ") || "Zero");
  if (paise) words += " and " + twoDigits(paise) + " Paise";
  return words + " Only";
}
