/** Display helpers, copied from the website (src/lib/constants.ts, catalog.ts, common.tsx) so both read the same. */

export function formatMoney(amount: number | null | undefined, currency = 'INR'): string {
  if (amount == null || Number.isNaN(Number(amount))) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: 2 }).format(Number(amount));
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft', SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under review', ACTION_REQUIRED: 'Action required',
  APPROVED: 'Approved', REJECTED: 'Rejected', SUSPENDED: 'Suspended', BLOCKED: 'Blocked',
  UPLOADED: 'Uploaded', VERIFIED: 'Verified', NOT_MAPPED: 'Not mapped', PENDING: 'Pending', MAPPED: 'Mapped',
  ERROR: 'Error', ACCEPTED: 'Accepted', EXPIRED: 'Expired', CANCELLED: 'Cancelled', ACTIVE: 'Active',
  DISABLED: 'Disabled', VALID: 'Valid', EXPIRING_SOON: 'Expiring soon', SUCCESS: 'Success', FAILED: 'Failed',
  CONFIRMED: 'Confirmed', CREDIT_REVIEW: 'Credit review', PROCESSING: 'Processing', RESERVED: 'Reserved',
  HOLD: 'On hold', PARTIAL: 'Partial', UNKNOWN_TIMEOUT: 'Timeout', ERP_CONFIRMATION_PENDING: 'Confirmation pending',
  PASS: 'Approved', WARNING: 'Credit warning', OVERRIDE_REQUIRED: 'Override required',
  PACKED: 'Packed', DISPATCHED: 'Dispatched', DELIVERED: 'Delivered', PARTIALLY_DELIVERED: 'Partially delivered',
  ON_HOLD: 'On hold', RETURNED: 'Returned', RETURN_IN_TRANSIT: 'Return in transit',
  RECEIVED: 'Received', COMPLETED: 'Completed', ISSUED: 'Issued', IN_TRANSIT: 'In transit', PAID: 'Paid',
  FAILED_DELIVERY: 'Delivery failed', PARTIALLY_DISPATCHED: 'Partially dispatched', NOT_DELIVERED: 'Not delivered',
  NOT_GENERATED: 'Pending', GENERATED: 'Available', PROCESSED: 'Processed', DUPLICATE_IGNORED: 'Duplicate',
};
export const statusLabel = (s: string | null | undefined) => (s ? (STATUS_LABELS[s] ?? s.replace(/_/g, ' ').toLowerCase()) : '—');

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
const SUCCESS = ['APPROVED', 'ACTIVE', 'VERIFIED', 'DELIVERED', 'COMPLETED', 'CONFIRMED', 'VALID', 'PASS', 'ACCEPTED', 'PAID', 'MAPPED', 'SUCCESS', 'IN_STOCK'];
const DANGER = ['REJECTED', 'BLOCKED', 'FAILED', 'CANCELLED', 'EXPIRED', 'DISABLED', 'SUSPENDED', 'ERROR', 'FAILED_DELIVERY', 'OUT_OF_STOCK'];
const WARNING = ['ACTION_REQUIRED', 'ON_HOLD', 'HOLD', 'CREDIT_REVIEW', 'EXPIRING_SOON', 'WARNING', 'PARTIALLY_DELIVERED', 'LOW_STOCK', 'UNDER_REVIEW', 'OVERRIDE_REQUIRED'];
const INFO = ['SUBMITTED', 'PROCESSING', 'PACKED', 'DISPATCHED', 'IN_TRANSIT', 'ISSUED', 'RETURN_IN_TRANSIT', 'RECEIVED', 'UPLOADED', 'PENDING'];
export function statusTone(s: string | null | undefined): BadgeTone {
  if (!s) return 'neutral';
  if (SUCCESS.includes(s)) return 'success';
  if (DANGER.includes(s)) return 'danger';
  if (WARNING.includes(s)) return 'warning';
  if (INFO.includes(s)) return 'info';
  return 'neutral';
}

export const AVAILABILITY_LABELS: Record<string, string> = { IN_STOCK: 'In stock', LOW_STOCK: 'Low stock', OUT_OF_STOCK: 'Out of stock' };

export const ORDER_STATUSES = [
  'SUBMITTED', 'UNDER_REVIEW', 'CREDIT_REVIEW', 'CONFIRMED', 'PROCESSING', 'PACKED', 'DISPATCHED',
  'DELIVERED', 'PARTIALLY_DELIVERED', 'ON_HOLD', 'CANCELLED', 'RETURNED',
];
export const RETURN_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'RETURN_IN_TRANSIT', 'RECEIVED', 'COMPLETED'];

export const RETURN_REASONS = [
  { value: 'EXPIRY', label: 'Expiry' },
  { value: 'NEAR_EXPIRY', label: 'Near Expiry' },
  { value: 'NON_MOVING', label: 'Non Moving' },
  { value: 'DAMAGED', label: 'Damaged' },
  { value: 'WRONG_PRODUCT', label: 'Wrong Product' },
  { value: 'WRONG_QUANTITY', label: 'Wrong Quantity' },
  { value: 'DELIVERY_DAMAGE', label: 'Delivery Damage' },
  { value: 'QUALITY_ISSUE', label: 'Quality Issue' },
  { value: 'OTHER', label: 'Custom / Other' },
];
export const returnReasonLabel = (r: string) => RETURN_REASONS.find((x) => x.value === r)?.label ?? r;

export const PORTAL_ROLES = [
  { value: 'BUSINESS_ADMIN', label: 'Business Admin' },
  { value: 'PURCHASE_MANAGER', label: 'Purchase Manager' },
  { value: 'BUYER', label: 'Buyer' },
  { value: 'ACCOUNTS_USER', label: 'Accounts User' },
];
export const roleLabel = (r: string) => PORTAL_ROLES.find((x) => x.value === r)?.label ?? r;

export const DOCUMENT_TYPES = [
  { value: 'GST_CERTIFICATE', label: 'GST Certificate' },
  { value: 'PAN', label: 'PAN' },
  { value: 'DRUG_LICENCE', label: 'Drug Licence' },
  { value: 'BUSINESS_REGISTRATION', label: 'Business Registration / Incorporation' },
  { value: 'ADDRESS_PROOF', label: 'Address Proof' },
  { value: 'OTHER', label: 'Other' },
];
export const docTypeLabel = (t: string) => DOCUMENT_TYPES.find((x) => x.value === t)?.label ?? t;

export const INDIAN_STATES: { name: string; code: string }[] = [
  ['Jammu and Kashmir', '01'], ['Himachal Pradesh', '02'], ['Punjab', '03'], ['Chandigarh', '04'], ['Uttarakhand', '05'],
  ['Haryana', '06'], ['Delhi', '07'], ['Rajasthan', '08'], ['Uttar Pradesh', '09'], ['Bihar', '10'], ['Sikkim', '11'],
  ['Arunachal Pradesh', '12'], ['Nagaland', '13'], ['Manipur', '14'], ['Mizoram', '15'], ['Tripura', '16'], ['Meghalaya', '17'],
  ['Assam', '18'], ['West Bengal', '19'], ['Jharkhand', '20'], ['Odisha', '21'], ['Chhattisgarh', '22'], ['Madhya Pradesh', '23'],
  ['Gujarat', '24'], ['Dadra and Nagar Haveli and Daman and Diu', '26'], ['Maharashtra', '27'], ['Karnataka', '29'], ['Goa', '30'],
  ['Lakshadweep', '31'], ['Kerala', '32'], ['Tamil Nadu', '33'], ['Puducherry', '34'], ['Andaman and Nicobar Islands', '35'],
  ['Telangana', '36'], ['Andhra Pradesh', '37'], ['Ladakh', '38'],
].map(([name, code]) => ({ name, code }));

export const addressLine = (a: { line1?: string | null; line2?: string | null; locality?: string | null; city?: string | null; district?: string | null; state?: string | null; pin_code?: string | null; pinCode?: string | null } | null | undefined) =>
  a ? [a.line1, a.line2, a.locality, a.city, a.district, [a.state, a.pin_code ?? a.pinCode].filter(Boolean).join(' - ')].filter(Boolean).join(', ') : '—';

/** Shown when a product's quantity breaks the ordering rules (copied from the website's validateQuantity). */
export function validateQuantity(p: { moq: number; orderMultiple: number; status: string; price: number | null; availableQty: number | null } | undefined, q: number): string[] {
  if (!p) return ['Unknown SKU'];
  const errors: string[] = [];
  if (!Number.isSafeInteger(q) || q <= 0) errors.push('Quantity must be a positive whole number.');
  if (q < p.moq) errors.push(`Minimum order quantity is ${p.moq} packs.`);
  if (q % p.orderMultiple !== 0) errors.push(`Quantity must be ordered in multiples of ${p.orderMultiple}.`);
  if (p.status !== 'ACTIVE') errors.push('Product is no longer available.');
  if (p.price == null) errors.push('Price could not be verified.');
  if (p.availableQty == null) errors.push('Availability temporarily unavailable.');
  else if (q > p.availableQty || p.availableQty <= 0) errors.push(`Only ${p.availableQty} packs are currently available. Requested: ${q}.`);
  return errors;
}
export const availableQuantity = (p: { availableQty: number | null; orderMultiple: number }) => Math.floor((p.availableQty ?? 0) / p.orderMultiple) * p.orderMultiple;

/**
 * Every price already includes GST. This works out how much of an amount is the
 * taxable value and how much is GST, the same way the ERP does (to the paisa).
 */
export function splitInclusive(amount: number | null | undefined, gstRate: number | null | undefined) {
  if (amount == null || !Number.isFinite(amount)) return null;
  const totalPaise = Math.round(amount * 100);
  const taxablePaise = Math.round(totalPaise / (1 + (gstRate ?? 0) / 100));
  return { total: totalPaise / 100, taxable: taxablePaise / 100, gst: (totalPaise - taxablePaise) / 100 };
}

/** Older orders added GST on top of the price; newer ones have it inside. */
export const lineIncludesGst = (unitPrice: number, quantity: number, lineTotal: number) => Math.abs(unitPrice * quantity - lineTotal) < 0.011;

export function cartEstimates(lines: { snapshot: { price: number | null; gstRate: number | null }; quantity: number }[]) {
  let subtotal = 0;
  let tax = 0;
  for (const l of lines) {
    const s = splitInclusive((l.snapshot.price ?? 0) * l.quantity, l.snapshot.gstRate);
    if (s) { subtotal += s.taxable; tax += s.gst; }
  }
  subtotal = Math.round(subtotal * 100) / 100;
  tax = Math.round(tax * 100) / 100;
  return { subtotal, tax, total: Math.round((subtotal + tax) * 100) / 100, quantity: lines.reduce((s, l) => s + l.quantity, 0), items: lines.length };
}

const ORDER_ROLES = ['BUSINESS_ADMIN', 'PURCHASE_MANAGER', 'BUYER'];
export const canPlaceOrders = (role: string | null | undefined) => !!role && ORDER_ROLES.includes(role);

/** The product's name on an order line. Older orders saved the SKU as the name; use the saved snapshot then. */
export function orderItemName(it: { sku: string; product_name: string; snapshot?: { name?: string | null } | null }) {
  if (it.product_name && it.product_name !== it.sku) return it.product_name;
  return it.snapshot?.name || it.product_name || it.sku;
}

/** "MOQ 10 · Multiple 5", leaving out rules that do not limit anything (MOQ 0/1, multiple 1). */
export function orderRules(it: { moq?: number | null; orderMultiple?: number | null }, long = false) {
  const parts: string[] = [];
  if ((it.moq ?? 0) > 1) parts.push(`MOQ ${it.moq}`);
  if ((it.orderMultiple ?? 1) > 1) parts.push(`${long ? 'Multiple' : 'Mult.'} ${it.orderMultiple}`);
  return parts.join(' · ');
}
