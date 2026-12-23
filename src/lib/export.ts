import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { addressLine, formatDate, formatDateTime, lineIncludesGst, orderItemName, splitInclusive, statusLabel } from './format';
import { fmt2, fmtShortDate, gstInvoiceHtml, gstSplit, numToWordsIndian } from './gst-invoice';
import type { AddressSnapshot, GstInvoice, OrderDetail } from './types';

/**
 * Download / export in the same formats as the website's invoice export: PDF, print, Word (.doc),
 * Excel (.xls) and CSV. Word and Excel files are HTML tables with Office markup, exactly like the
 * website's, so they open in Word, Excel, Google Docs/Sheets and Numbers.
 */
export type ExportFormat = 'pdf' | 'print' | 'doc' | 'xls' | 'csv';

export const EXPORT_FORMATS: { format: ExportFormat; label: string; hint: string; icon: 'document-outline' | 'print-outline' | 'document-text-outline' | 'grid-outline' | 'list-outline' }[] = [
  { format: 'pdf', label: 'PDF', hint: 'Save or share as a PDF file', icon: 'document-outline' },
  { format: 'print', label: 'Print', hint: 'Send to a printer', icon: 'print-outline' },
  { format: 'doc', label: 'Word (.doc)', hint: 'Edit in Word or Google Docs', icon: 'document-text-outline' },
  { format: 'xls', label: 'Excel (.xls)', hint: 'Open in Excel or Google Sheets', icon: 'grid-outline' },
  { format: 'csv', label: 'CSV (.csv)', hint: 'Plain rows for accounting software', icon: 'list-outline' },
];

/** One document in every format. */
export type ExportDoc = { name: string; pdfHtml: string; officeHtml: string; csv: string; landscape?: boolean };

const MIME: Record<'pdf' | 'doc' | 'xls' | 'csv', { mime: string; uti: string }> = {
  pdf: { mime: 'application/pdf', uti: 'com.adobe.pdf' },
  doc: { mime: 'application/msword', uti: 'com.microsoft.word.doc' },
  xls: { mime: 'application/vnd.ms-excel', uti: 'com.microsoft.excel.xls' },
  csv: { mime: 'text/csv', uti: 'public.comma-separated-values-text' },
};

const fileSafe = (s: string) => s.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'document';

async function shareFile(uri: string, kind: keyof typeof MIME, title: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType: MIME[kind].mime, UTI: MIME[kind].uti, dialogTitle: title });
}

function webDownload(content: string, fileName: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function saveText(content: string, fileName: string, kind: 'doc' | 'xls' | 'csv', beforeShow: () => Promise<void>) {
  if (Platform.OS === 'web') return webDownload(content, fileName, `${MIME[kind].mime};charset=utf-8`);
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(content);
  await beforeShow();
  await shareFile(file.uri, kind, fileName);
}

/**
 * Runs one export and returns a short message for a toast. `beforeShow` runs once the file is made,
 * just before the share or print window opens (the screen hides its loader there; iOS cannot show
 * two pop-ups at once).
 */
export async function exportDocument(doc: ExportDoc, format: ExportFormat, beforeShow: () => Promise<void> = async () => {}): Promise<string> {
  const base = fileSafe(doc.name);
  switch (format) {
    case 'print':
      await beforeShow();
      await Print.printAsync({ html: doc.pdfHtml, orientation: doc.landscape ? Print.Orientation.landscape : Print.Orientation.portrait });
      return 'Sent to print';
    case 'pdf': {
      if (Platform.OS === 'web') {
        await beforeShow();
        await Print.printAsync({ html: doc.pdfHtml });
        return 'Choose "Save as PDF" in the print window';
      }
      const size = doc.landscape ? { width: 842, height: 595 } : { width: 595, height: 842 };
      const { uri } = await Print.printToFileAsync({ html: doc.pdfHtml, ...size });
      // Give the PDF a readable name (the printer makes a random one).
      const named = new File(Paths.cache, `${base}.pdf`);
      await new File(uri).copy(named, { overwrite: true });
      await beforeShow();
      await shareFile(named.uri, 'pdf', `${base}.pdf`);
      return 'PDF ready';
    }
    case 'doc':
      await saveText(doc.officeHtml, `${base}.doc`, 'doc', beforeShow);
      return 'Word document ready';
    case 'xls':
      await saveText(doc.officeHtml, `${base}.xls`, 'xls', beforeShow);
      return 'Excel file ready';
    case 'csv':
      // The byte-order mark makes Excel read ₹ and other characters correctly.
      await saveText(`\uFEFF${doc.csv}`, `${base}.csv`, 'csv', beforeShow);
      return 'CSV file ready';
  }
}

/* ---------- Shared helpers ---------- */

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const toCsv = (rows: unknown[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n');

const officeHead = (title: string, extraCss = '') => `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 11px; color: #0f172a; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #64748b; padding: 5px 6px; vertical-align: top; }
  .hdr { background: #f1f5f9; font-weight: bold; font-size: 10px; }
  .title { background: #065f46; color: #ffffff; text-align: center; font-size: 14px; font-weight: bold; letter-spacing: 1px; }
  .sub { background: #ecfdf5; font-weight: bold; }
  .right { text-align: right; }
  ${extraCss}
</style>
</head>
<body>`;

const SELLER_HTML = `<b>SURYA MEDS INDIA PRIVATE LIMITED</b><br>
      1st Floor, Bldg No. 1249, 24th Main Road, 2nd Sector, HSR Layout, Bengaluru, Karnataka – 560102<br>
      Email: support@suryameds.com<br>
      Phone: +91 86183 59321<br>
      D.L. No.: KA-BLR-20-B-01234`;

/* ---------- GST invoice (same content as the website's export) ---------- */

function invoiceAddress(inv: GstInvoice) {
  const a = inv.buyer.address ?? {};
  return [a.line1, a.line2, a.locality, a.city, a.district, a.state, a.pinCode || a.pin_code].filter(Boolean).join(', ') || '—';
}

function invoiceOfficeHtml(inv: GstInvoice) {
  const g = gstSplit(inv.isInterstate);
  const taxMap = new Map<number, { sub: number; sgst: number; cgst: number; total: number }>();
  for (const c of [0, 5, 12, 18, 28]) taxMap.set(c, { sub: 0, sgst: 0, cgst: 0, total: 0 });
  for (const it of inv.items) {
    const rate = Number(it.gstRate || 0);
    const e = taxMap.get(rate) ?? { sub: 0, sgst: 0, cgst: 0, total: 0 };
    const taxable = Number(it.taxable);
    const gst = Number(it.taxAmount || (taxable * rate) / 100);
    e.sub += taxable;
    e.sgst += gst * g.a;
    e.cgst += gst * g.b;
    e.total += gst;
    taxMap.set(rate, e);
  }
  const totalTaxable = inv.items.reduce((s, it) => s + Number(it.taxable), 0) || inv.subtotal;
  const totalGst = inv.taxTotal;
  const grandTotal = inv.orderTotal;

  const itemRows = inv.items
    .map((it) => {
      const lineTax = it.taxAmount || (it.taxable * it.gstRate) / 100;
      return `<tr>
          <td>${esc(String(it.manufacturer || '—').slice(0, 6).toUpperCase())}</td>
          <td style="text-align:right;font-weight:bold;">${it.qty}</td>
          <td>${esc(it.scheme || '—')}</td>
          <td>${esc(it.packSize)}</td>
          <td style="font-weight:bold;">${esc(String(it.name).toUpperCase())}</td>
          <td>${esc(it.batchNo || '—')}</td>
          <td>${esc(it.expiryDate ? String(it.expiryDate).slice(0, 7) : '—')}</td>
          <td>${esc(it.hsn)}</td>
          <td style="text-align:right;">${it.mrp != null ? fmt2(it.mrp) : '—'}</td>
          <td style="text-align:right;">${fmt2(it.rate)}</td>
          <td style="text-align:right;">${fmt2(Number(it.discountPct ?? 0))}</td>
          <td style="text-align:right;">${fmt2(it.gstRate * g.a)}</td>
          <td style="text-align:right;">${fmt2(lineTax * g.a)}</td>
          <td style="text-align:right;">${fmt2(it.gstRate * g.b)}</td>
          <td style="text-align:right;">${fmt2(lineTax * g.b)}</td>
          <td style="text-align:right;font-weight:bold;">${fmt2(it.lineTotal)}</td>
        </tr>`;
    })
    .join('');

  const taxRows = [...taxMap.keys()]
    .sort((a, b) => a - b)
    .filter((rate) => rate !== 0 || taxMap.get(rate)!.sub > 0)
    .map((rate) => {
      const r = taxMap.get(rate)!;
      return `<tr>
          <td colspan="3">GST ${rate.toFixed(2)}%</td>
          <td colspan="2" style="text-align:right;">${fmt2(r.sub)}</td>
          <td colspan="2" style="text-align:right;">${fmt2(r.sgst)}</td>
          <td colspan="2" style="text-align:right;">${fmt2(r.cgst)}</td>
          <td colspan="2" style="text-align:right;">${fmt2(r.total)}</td>
          <td colspan="5"></td>
        </tr>`;
    })
    .join('');

  return `${officeHead(inv.invoiceNumber)}
<table>
  <colgroup>
    <col width="55"><col width="45"><col width="55"><col width="65"><col width="190"><col width="80"><col width="55"><col width="70"><col width="65"><col width="65"><col width="50"><col width="55"><col width="65"><col width="55"><col width="65"><col width="85">
  </colgroup>
  <tr><td colspan="16" class="title">${inv.isTaxInvoice ? 'GST INVOICE' : 'PROFORMA - NOT A TAX INVOICE'}</td></tr>
  <tr>
    <td colspan="5">
      ${SELLER_HTML}
    </td>
    <td colspan="7">
      <b>M/s ${esc(String(inv.buyer.name).toUpperCase())}</b><br>
      ${esc(invoiceAddress(inv))}<br>
      ${inv.buyer.phone ? `PHONE: ${esc(inv.buyer.phone)}<br>` : ''}
      D.L. No.: ${esc(inv.buyer.dlNo || '—')}<br>
      GSTIN: ${esc(inv.buyer.gstin || '—')}<br>
      <b>DUE DATE: ${esc(fmtShortDate(inv.dueDate))}</b>
    </td>
    <td colspan="4">
      <b>Inv No:</b> ${esc(inv.invoiceNumber)}<br>
      <b>Inv Date:</b> ${esc(fmtShortDate(inv.invoiceDate))}<br>
      <b>Order No:</b> ${esc(inv.orderNumber)}<br>
      <b>PO No:</b> ${esc(inv.poNumber || '—')}<br>
      <b>Terms:</b> ${esc(inv.paymentTerms)}
    </td>
  </tr>
  <tr class="hdr">
    <td>MFR</td><td class="right">QTY</td><td>SCHEME</td><td>PACK</td><td>NAME</td><td>BATCH</td><td>EXP</td><td>HSN</td>
    <td class="right">MRP</td><td class="right">RATE</td><td class="right">DISC %</td><td class="right">${g.first} %</td><td class="right">VALUE</td>
    <td class="right">${g.second} %</td><td class="right">VALUE</td><td class="right">TOTAL AMT</td>
  </tr>
  ${itemRows}
  <tr><td colspan="16" style="border:none;height:10px;"></td></tr>
  <tr class="hdr">
    <td colspan="3">CLASS</td><td colspan="2" class="right">SUB TOTAL</td>
    <td colspan="2" class="right">${g.first}</td><td colspan="2" class="right">${g.second}</td><td colspan="2" class="right">TOTAL GST</td>
    <td colspan="4">SUB TOTAL</td><td class="right">${fmt2(totalTaxable)}</td>
  </tr>
  ${taxRows}
  <tr class="sub">
    <td colspan="3">TOTAL</td><td colspan="2" class="right">${fmt2(totalTaxable)}</td>
    <td colspan="2" class="right">${fmt2(totalGst * g.a)}</td><td colspan="2" class="right">${fmt2(totalGst * g.b)}</td>
    <td colspan="2" class="right">${fmt2(totalGst)}</td>
    <td colspan="4">${g.first} PAYABLE</td><td class="right">${fmt2(totalGst * g.a)}</td>
  </tr>
  <tr>
    <td colspan="11"><b>Rs. ${esc(numToWordsIndian(grandTotal))} only</b></td>
    <td colspan="4">${g.second} PAYABLE</td><td class="right">${fmt2(totalGst * g.b)}</td>
  </tr>
  <tr class="sub">
    <td colspan="11"></td>
    <td colspan="4" style="font-size:12px;">GRAND TOTAL</td>
    <td class="right" style="font-size:12px;">₹${fmt2(grandTotal)}</td>
  </tr>
  <tr>
    <td colspan="9">
      <b>Terms &amp; Conditions</b><br>
      1. Goods once sold will not be taken back or exchanged.<br>
      2. Subject to Bengaluru jurisdiction.<br>
      3. Verified wholesale supply — Surya Meds India Private Limited.
    </td>
    <td colspan="7" style="text-align:right;vertical-align:bottom;">
      <b>For SURYA MEDS INDIA PRIVATE LIMITED</b><br><br><br>
      Authorised signatory
    </td>
  </tr>
</table>
</body>
</html>`;
}

function invoiceCsv(inv: GstInvoice) {
  const g = gstSplit(inv.isInterstate);
  const blank = (n: number) => Array.from({ length: n }, () => '');
  return toCsv([
    ['Invoice No', inv.invoiceNumber, 'Date', fmtShortDate(inv.invoiceDate), 'Order No', inv.orderNumber, 'PO No', inv.poNumber ?? ''],
    ['Seller', 'SURYA MEDS INDIA PRIVATE LIMITED', 'Buyer', inv.buyer.name, 'GSTIN', inv.buyer.gstin ?? '', 'DL No', inv.buyer.dlNo ?? ''],
    [],
    ['Mfr', 'Qty', 'Scheme', 'Pack', 'Name', 'Batch', 'Exp', 'HSN', 'MRP', 'Rate', 'Disc %', `${g.first} %`, 'Value', `${g.second} %`, 'Value', 'Total Amt'],
    ...inv.items.map((it) => {
      const lineTax = it.taxAmount || (it.taxable * it.gstRate) / 100;
      return [
        it.manufacturer,
        it.qty,
        it.scheme ?? '',
        it.packSize,
        it.name,
        it.batchNo ?? '',
        it.expiryDate ? String(it.expiryDate).slice(0, 7) : '',
        it.hsn,
        it.mrp != null ? fmt2(it.mrp) : '',
        fmt2(it.rate),
        fmt2(Number(it.discountPct ?? 0)),
        fmt2(it.gstRate * g.a),
        fmt2(lineTax * g.a),
        fmt2(it.gstRate * g.b),
        fmt2(lineTax * g.b),
        fmt2(it.lineTotal),
      ];
    }),
    [],
    [...blank(14), 'Sub Total', fmt2(inv.subtotal)],
    [...blank(14), `${g.first} Payable`, fmt2(inv.taxTotal * g.a)],
    [...blank(14), `${g.second} Payable`, fmt2(inv.taxTotal * g.b)],
    [...blank(14), 'Grand Total', fmt2(inv.orderTotal)],
  ]);
}

export function invoiceExport(inv: GstInvoice): ExportDoc {
  return { name: `Invoice-${inv.invoiceNumber}`, pdfHtml: gstInvoiceHtml(inv), officeHtml: invoiceOfficeHtml(inv), csv: invoiceCsv(inv), landscape: true };
}

/* ---------- Order details ---------- */

const addr = (a: AddressSnapshot | null | undefined) =>
  a ? [a.label, addressLine(a), [a.contactPerson, a.contactPhone].filter(Boolean).join(' · ')].filter(Boolean).join('\n') : '—';

function orderRows(d: NonNullable<OrderDetail>) {
  const o = d.order;
  const items = d.items.map((it) => {
    // Newer orders have GST inside the price; older ones added it on top.
    const taxable = lineIncludesGst(Number(it.unit_price), Number(it.quantity), Number(it.line_total))
      ? (splitInclusive(Number(it.line_total), Number(it.gst_rate))?.taxable ?? 0)
      : Number(it.unit_price) * Number(it.quantity);
    return {
      name: orderItemName(it),
      sku: it.sku,
      pack: it.pack_size ?? '',
      qty: it.quantity,
      rate: Number(it.unit_price),
      gst: Number(it.gst_rate),
      taxable,
      tax: Number(it.line_total) - taxable,
      total: Number(it.line_total),
      dispatched: it.dispatched_qty ?? '',
      delivered: it.delivered_qty ?? '',
    };
  });
  const info: [string, string][] = [
    ['Order number', o.b2b_order_number],
    ['Sales order number', o.erp_order_number ?? '—'],
    ['Placed on', formatDateTime(o.created_at)],
    ['Customer PO', o.customer_po_number ?? '—'],
    ['Order status', statusLabel(o.customer_status)],
    ['Credit status', statusLabel(o.erp_credit_status)],
    ['Payment terms', o.payment_terms ?? '—'],
    ['Last updated', formatDateTime(o.updated_at)],
  ];
  return { o, items, info };
}

function orderOfficeHtml(d: NonNullable<OrderDetail>, forPdf = false) {
  const { o, items, info } = orderRows(d);
  const br = (s: string) => esc(s).replace(/\n/g, '<br>');
  const head = forPdf
    ? officeHead(o.b2b_order_number, '@page { size: A4; margin: 14mm; } body { font-size: 10.5px; }')
    : officeHead(o.b2b_order_number);
  return `${head}
<table>
  <tr><td colspan="9" class="title">ORDER DETAILS — ${esc(o.b2b_order_number)}</td></tr>
  <tr>
    <td colspan="4">${SELLER_HTML}</td>
    <td colspan="5">${info.map(([k, v]) => `<b>${esc(k)}:</b> ${esc(v)}`).join('<br>')}</td>
  </tr>
  <tr class="hdr"><td colspan="4">SHIP TO</td><td colspan="5">BILL TO</td></tr>
  <tr><td colspan="4">${br(addr(o.shipping_address_snapshot))}</td><td colspan="5">${br(addr(o.billing_address_snapshot))}</td></tr>
  <tr><td colspan="9" style="border:none;height:10px;"></td></tr>
  <tr class="hdr">
    <td>PRODUCT</td><td>SKU</td><td>PACK</td><td class="right">QTY</td><td class="right">RATE</td><td class="right">GST %</td><td class="right">TAXABLE</td><td class="right">GST</td><td class="right">TOTAL</td>
  </tr>
  ${items
    .map(
      (it) =>
        `<tr><td><b>${esc(it.name)}</b></td><td>${esc(it.sku)}</td><td>${esc(it.pack)}</td><td class="right">${it.qty}</td><td class="right">${fmt2(it.rate)}</td><td class="right">${fmt2(it.gst)}</td><td class="right">${fmt2(it.taxable)}</td><td class="right">${fmt2(it.tax)}</td><td class="right"><b>${fmt2(it.total)}</b></td></tr>`,
    )
    .join('')}
  <tr class="sub"><td colspan="8" class="right">SUB TOTAL</td><td class="right">${fmt2(o.subtotal)}</td></tr>
  <tr class="sub"><td colspan="8" class="right">GST</td><td class="right">${fmt2(o.tax_total)}</td></tr>
  <tr class="sub"><td colspan="8" class="right" style="font-size:12px;">ORDER TOTAL</td><td class="right" style="font-size:12px;">₹${fmt2(o.order_total)}</td></tr>
  <tr><td colspan="9"><b>Rs. ${esc(numToWordsIndian(Number(o.order_total)))} only</b></td></tr>
  ${o.order_notes ? `<tr><td colspan="9"><b>Order notes:</b> ${br(o.order_notes)}</td></tr>` : ''}
  ${
    d.dispatches.length
      ? `<tr><td colspan="9" style="border:none;height:10px;"></td></tr>
  <tr class="hdr"><td colspan="2">DISPATCH</td><td>DATE</td><td colspan="2">TRANSPORTER</td><td>LR / DOCKET</td><td>PACKAGES</td><td colspan="2">DELIVERY</td></tr>
  ${d.dispatches
    .map(
      (x) =>
        `<tr><td colspan="2">${esc(x.dispatch_number)}</td><td>${esc(formatDate(x.dispatch_date))}</td><td colspan="2">${esc([x.transporter, x.vehicle_number].filter(Boolean).join(' · ') || '—')}</td><td>${esc(x.lr_docket_number ?? '—')}</td><td>${esc(x.package_count ?? '—')}</td><td colspan="2">${esc(statusLabel(x.delivery_status))}${x.delivery_date ? ` · ${esc(formatDate(x.delivery_date))}` : ''}</td></tr>`,
    )
    .join('')}`
      : ''
  }
  ${
    d.invoices.length
      ? `<tr><td colspan="9" style="border:none;height:10px;"></td></tr>
  <tr class="hdr"><td colspan="3">INVOICE</td><td colspan="2">DATE</td><td colspan="2" class="right">TAXABLE</td><td class="right">GST</td><td class="right">TOTAL</td></tr>
  ${d.invoices
    .map(
      (x) =>
        `<tr><td colspan="3">${esc(x.invoice_number)}</td><td colspan="2">${esc(formatDate(x.invoice_date))}</td><td colspan="2" class="right">${fmt2(x.taxable_value)}</td><td class="right">${fmt2(x.gst_total)}</td><td class="right">${fmt2(x.invoice_total)}</td></tr>`,
    )
    .join('')}`
      : ''
  }
  ${
    d.events.length
      ? `<tr><td colspan="9" style="border:none;height:10px;"></td></tr>
  <tr class="hdr"><td colspan="3">WHEN</td><td colspan="6">ORDER TIMELINE</td></tr>
  ${d.events.map((e) => `<tr><td colspan="3">${esc(formatDateTime(e.event_timestamp))}</td><td colspan="6">${esc(e.title)}</td></tr>`).join('')}`
      : ''
  }
</table>
</body>
</html>`;
}

function orderCsv(d: NonNullable<OrderDetail>) {
  const { o, items, info } = orderRows(d);
  const rows: unknown[][] = [
    ['Order details'],
    ...info,
    ['Ship to', addr(o.shipping_address_snapshot).replace(/\n/g, ', ')],
    ['Bill to', addr(o.billing_address_snapshot).replace(/\n/g, ', ')],
    ['Order notes', o.order_notes ?? ''],
    [],
    ['Product', 'SKU', 'Pack', 'Qty', 'Rate', 'GST %', 'Taxable', 'GST', 'Total', 'Dispatched', 'Delivered'],
    ...items.map((it) => [it.name, it.sku, it.pack, it.qty, fmt2(it.rate), fmt2(it.gst), fmt2(it.taxable), fmt2(it.tax), fmt2(it.total), it.dispatched, it.delivered]),
    [],
    ['', '', '', '', '', '', '', 'Sub total', fmt2(o.subtotal)],
    ['', '', '', '', '', '', '', 'GST', fmt2(o.tax_total)],
    ['', '', '', '', '', '', '', 'Order total', fmt2(o.order_total)],
  ];
  if (d.dispatches.length) {
    rows.push([], ['Dispatch', 'Date', 'Transporter', 'Vehicle', 'LR / docket', 'Packages', 'Delivery status', 'Delivered on']);
    for (const x of d.dispatches)
      rows.push([x.dispatch_number, formatDate(x.dispatch_date), x.transporter ?? '', x.vehicle_number ?? '', x.lr_docket_number ?? '', x.package_count ?? '', statusLabel(x.delivery_status), formatDate(x.delivery_date)]);
  }
  if (d.invoices.length) {
    rows.push([], ['Invoice', 'Date', 'Taxable', 'GST', 'Total', 'Status']);
    for (const x of d.invoices) rows.push([x.invoice_number, formatDate(x.invoice_date), fmt2(x.taxable_value), fmt2(x.gst_total), fmt2(x.invoice_total), statusLabel(x.status)]);
  }
  if (d.events.length) {
    rows.push([], ['When', 'Timeline']);
    for (const e of d.events) rows.push([formatDateTime(e.event_timestamp), e.title]);
  }
  return toCsv(rows);
}

export function orderExport(d: NonNullable<OrderDetail>): ExportDoc {
  return { name: `Order-${d.order.b2b_order_number}`, pdfHtml: orderOfficeHtml(d, true), officeHtml: orderOfficeHtml(d), csv: orderCsv(d) };
}
