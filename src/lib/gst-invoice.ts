import type { GstInvoice } from './types';

/** Copied from the website's invoice sheet (src/routes/_authenticated/app.invoices.index.tsx) so the PDF matches. */

export function numToWordsIndian(num: number): string {
  const n = Math.round(num);
  if (n === 0) return 'Zero';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (v: number) => (v < 20 ? a[v] : `${b[Math.floor(v / 10)]}${v % 10 ? ' ' + a[v % 10] : ''}`);
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  const lakh = Math.floor((n % 10_000_000) / 100_000);
  const thousand = Math.floor((n % 100_000) / 1_000);
  const hundred = Math.floor((n % 1_000) / 100);
  const rest = n % 100;
  if (crore) parts.push(`${two(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (hundred) parts.push(`${a[hundred]} Hundred`);
  if (rest) parts.push(two(rest));
  return parts.join(' ');
}

export const fmt2 = (v: number) => Number(v ?? 0).toFixed(2);

/** SGST + CGST within the state, all IGST to another state. */
export const gstSplit = (interstate: boolean) =>
  interstate ? { first: 'IGST', second: 'CGST/SGST', a: 1, b: 0 } : { first: 'SGST', second: 'CGST', a: 0.5, b: 0.5 };

export const fmtShortDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function taxSummary(inv: GstInvoice) {
  const g = gstSplit(inv.isInterstate);
  const map = new Map<number, { sub: number; first: number; second: number; total: number }>();
  for (const it of inv.items) {
    const rate = Number(it.gstRate || 0);
    const e = map.get(rate) ?? { sub: 0, first: 0, second: 0, total: 0 };
    const gst = Number(it.taxAmount || (it.taxable * rate) / 100);
    e.sub += Number(it.taxable);
    e.first += gst * g.a;
    e.second += gst * g.b;
    e.total += gst;
    map.set(rate, e);
  }
  return [...map.entries()].sort((x, y) => x[0] - y[0]);
}

export function gstInvoiceHtml(inv: GstInvoice): string {
  const g = gstSplit(inv.isInterstate);
  const addr = inv.buyer.address ?? {};
  const addrLine = [addr.line1, addr.line2, addr.locality, addr.city, addr.district, addr.state, addr.pinCode || addr.pin_code].filter(Boolean).join(', ') || '—';
  const totalTaxable = inv.items.reduce((s, it) => s + Number(it.taxable), 0) || inv.subtotal;
  const rows = inv.items
    .map((it) => {
      const lineTax = it.taxAmount || (it.taxable * it.gstRate) / 100;
      return `<tr><td>${esc(String(it.manufacturer || '—').slice(0, 6).toUpperCase())}</td><td class="r b">${esc(it.qty)}</td><td>${esc(it.scheme || '—')}</td><td>${esc(it.packSize)}</td><td class="b">${esc(it.name.toUpperCase())}</td><td>${esc(it.batchNo || '—')}</td><td>${esc(it.expiryDate ? String(it.expiryDate).slice(0, 7) : '—')}</td><td>${esc(it.hsn)}</td><td class="r">${it.mrp != null ? fmt2(it.mrp) : '—'}</td><td class="r">${fmt2(it.rate)}</td><td class="r">${fmt2(it.discountPct)}</td><td class="r">${fmt2(it.gstRate * g.a)}</td><td class="r">${fmt2(lineTax * g.a)}</td><td class="r">${fmt2(it.gstRate * g.b)}</td><td class="r">${fmt2(lineTax * g.b)}</td><td class="r b">${fmt2(it.lineTotal)}</td></tr>`;
    })
    .join('');
  const summary = taxSummary(inv)
    .filter(([rate, r]) => !(rate === 0 && r.sub === 0))
    .map(([rate, r]) => `<tr><td>GST ${rate.toFixed(2)}%</td><td class="r">${fmt2(r.sub)}</td><td class="r">${fmt2(r.first)}</td><td class="r">${fmt2(r.second)}</td><td class="r">${fmt2(r.total)}</td></tr>`)
    .join('');
  const bills = inv.outstandingBills?.length
    ? `<div class="sec"><p class="h">Outstanding / Unpaid Bills (O/Days)</p><table style="max-width:420px"><tr class="th"><td>Bill No.</td><td>Date</td><td class="r">Amount</td><td class="r">O/Days</td></tr>${inv.outstandingBills
        .map((b) => `<tr><td>${esc(b.billNo)}</td><td>${fmtShortDate(b.date)}</td><td class="r">${fmt2(b.amount)}</td><td class="r b"${b.overdueDays >= 100 ? ' style="color:#b91c1c"' : ''}>${b.overdueDays}</td></tr>`)
        .join('')}</table></div>`
    : '';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(inv.invoiceNumber)}</title>
<style>
@page{size:A4 landscape;margin:10mm}
body{font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:10px;color:#0f172a;margin:0}
.box{border:1px solid #94a3b8;padding:10px}
.title{text-align:center;font-weight:700;font-size:13px;letter-spacing:1px;border-bottom:1px solid #94a3b8;padding-bottom:6px}
.grid{display:flex;border-bottom:1px solid #94a3b8}.grid>div{padding:8px;border-right:1px solid #94a3b8}.grid>div:last-child{border-right:0}
table{width:100%;border-collapse:collapse}td{padding:3px 4px;border:1px solid #e2e8f0;vertical-align:top}
.th td{background:#f1f5f9;font-weight:700;text-transform:uppercase}.r{text-align:right}.b{font-weight:700}
.sec{margin-top:10px}.h{font-weight:700;text-transform:uppercase;margin:0 0 4px}
.tot td{border:0;padding:2px 4px}
</style></head><body><div class="box">
<div class="title">${inv.isTaxInvoice ? 'GST INVOICE' : 'PROFORMA — NOT A TAX INVOICE'}</div>
<div class="grid">
<div style="width:33%"><p class="b" style="margin:0">SURYA MEDS INDIA PRIVATE LIMITED</p><p style="margin:2px 0">1st Floor, Bldg No. 1249, 24th Main Road, 2nd Sector, HSR Layout, Bengaluru, Karnataka – 560102</p><p style="margin:2px 0">Email: support@suryameds.com · Phone: +91 86183 59321</p><p style="margin:2px 0">D.L. No.: KA-BLR-20-B-01234</p></div>
<div style="width:42%"><p class="b" style="margin:0">M/s ${esc(inv.buyer.name)}</p><p style="margin:2px 0">${esc(addrLine)}</p>${inv.buyer.phone ? `<p style="margin:2px 0">PHONE: ${esc(inv.buyer.phone)}</p>` : ''}<p style="margin:2px 0">D.L. No.: ${esc(inv.buyer.dlNo || '—')}</p><p style="margin:2px 0">GSTIN: ${esc(inv.buyer.gstin || '—')}</p><p class="b" style="margin:2px 0">DUE DATE: ${fmtShortDate(inv.dueDate)}</p></div>
<div style="width:25%"><table class="tot"><tr><td class="b">Inv No</td><td class="b">${esc(inv.invoiceNumber)}</td></tr><tr><td class="b">Inv Date</td><td>${fmtShortDate(inv.invoiceDate)}</td></tr><tr><td class="b">Order No</td><td>${esc(inv.orderNumber)}</td></tr><tr><td class="b">PO No</td><td>${esc(inv.poNumber || '—')}</td></tr><tr><td class="b">Terms</td><td>${esc(inv.paymentTerms)}</td></tr></table></div>
</div>
<table class="sec"><tr class="th"><td>Mfr</td><td class="r">Qty</td><td>Scheme</td><td>Pack</td><td>Name</td><td>Batch</td><td>Exp</td><td>HSN</td><td class="r">MRP</td><td class="r">Rate</td><td class="r">Disc %</td><td class="r">${g.first} %</td><td class="r">Value</td><td class="r">${g.second} %</td><td class="r">Value</td><td class="r">Total Amt</td></tr>${rows}</table>
<div class="sec" style="display:flex;gap:10px"><div style="flex:2"><table><tr class="th"><td>Class</td><td class="r">Sub Total</td><td class="r">${g.first}</td><td class="r">${g.second}</td><td class="r">Total GST</td></tr>${summary}<tr class="b"><td>SUB TOTAL</td><td class="r">${fmt2(totalTaxable)}</td><td class="r">${fmt2(inv.taxTotal * g.a)}</td><td class="r">${fmt2(inv.taxTotal * g.b)}</td><td class="r">${fmt2(inv.taxTotal)}</td></tr></table></div>
<div style="flex:1"><table class="tot"><tr><td class="b">SUB TOTAL</td><td class="r">${fmt2(totalTaxable)}</td></tr><tr><td>DISCOUNT</td><td class="r">0.00</td></tr><tr><td>${g.first} PAYABLE</td><td class="r">${fmt2(inv.taxTotal * g.a)}</td></tr><tr><td>${g.second} PAYABLE</td><td class="r">${fmt2(inv.taxTotal * g.b)}</td></tr><tr><td class="b" style="font-size:12px;border-top:1px solid #94a3b8">GRAND TOTAL</td><td class="r b" style="font-size:12px;border-top:1px solid #94a3b8">₹${fmt2(inv.orderTotal)}</td></tr></table></div></div>
<p class="b sec">Rs. ${esc(numToWordsIndian(inv.orderTotal))} only</p>
<div class="sec" style="display:flex;justify-content:space-between"><div><p class="b" style="margin:0">Terms &amp; Conditions</p><p style="margin:2px 0">1. Goods once sold will not be taken back or exchanged.</p><p style="margin:2px 0">2. Subject to Bengaluru jurisdiction.</p><p style="margin:2px 0">3. Verified wholesale supply — Surya Meds India Private Limited.</p></div><div style="text-align:right"><p class="b" style="margin:0">For SURYA MEDS INDIA PRIVATE LIMITED</p><p style="margin-top:28px">Authorised signatory</p></div></div>
${bills}
</div></body></html>`;
}
