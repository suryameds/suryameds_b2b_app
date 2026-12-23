/**
 * Form checks copied from the website (src/lib/validation.ts) so the app gives the same messages
 * before sending. The website's server checks everything again; these only save a round trip.
 */
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const PIN_REGEX = /^[1-9][0-9]{5}$/;
export const MOBILE_REGEX = /^[6-9][0-9]{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export type Errors = Record<string, string>;

export function passwordError(p: string): string | null {
  if (p.length < 8) return 'At least 8 characters';
  if (!/[A-Z]/.test(p)) return 'Include an uppercase letter';
  if (!/[a-z]/.test(p)) return 'Include a lowercase letter';
  if (!/[0-9]/.test(p)) return 'Include a number';
  return null;
}

export function checkAccount(v: { fullName: string; email: string; mobile: string; password: string; confirmPassword: string }): Errors {
  const e: Errors = {};
  if (v.fullName.trim().length < 2) e.fullName = "Enter the contact person's name";
  if (!EMAIL_REGEX.test(v.email.trim())) e.email = 'Enter a valid business email';
  if (!/^[0-9]{7,15}$/.test(v.mobile.trim())) e.mobile = 'Enter a valid mobile number';
  const pw = passwordError(v.password);
  if (pw) e.password = pw;
  if (v.password !== v.confirmPassword) e.confirmPassword = 'Passwords do not match';
  return e;
}

export function checkBusiness(v: Record<string, string>): Errors {
  const e: Errors = {};
  if ((v.business_name ?? '').trim().length < 2) e.business_name = 'Enter the business name';
  if ((v.legal_name ?? '').trim().length < 2) e.legal_name = 'Enter the legal name';
  if (!v.business_type) e.business_type = 'Choose a business type';
  if ((v.contact_person ?? '').trim().length < 2) e.contact_person = 'Enter the primary contact';
  if (!MOBILE_REGEX.test((v.primary_phone ?? '').trim())) e.primary_phone = 'Enter a valid 10-digit mobile number';
  if (!EMAIL_REGEX.test((v.primary_email ?? '').trim())) e.primary_email = 'Enter a valid email';
  if (v.website && !/^https?:\/\/\S+\.\S+/.test(v.website.trim())) e.website = 'Enter a full URL, e.g. https://example.com';
  return e;
}

export function checkTax(v: { gstin: string; pan: string; state: string; state_code: string }): Errors {
  const e: Errors = {};
  const g = v.gstin.trim().toUpperCase();
  const p = v.pan.trim().toUpperCase();
  if (!GSTIN_REGEX.test(g)) e.gstin = 'GSTIN format is invalid (15 characters)';
  if (!PAN_REGEX.test(p)) e.pan = 'PAN format is invalid (e.g. ABCDE1234F)';
  else if (!e.gstin && g.slice(2, 12) !== p) e.pan = 'PAN does not match the GSTIN';
  if (!v.state) e.state = 'Choose a state';
  if (!/^[0-9]{2}$/.test(v.state_code)) e.state_code = 'Two-digit state code';
  else if (!e.gstin && g.slice(0, 2) !== v.state_code) e.state_code = 'State code does not match the GSTIN';
  return e;
}

export function checkLicence(v: { licence_number: string; issue_date: string; expiry_date: string }): Errors {
  const e: Errors = {};
  if (v.licence_number.trim().length < 3) e.licence_number = 'Enter the licence number';
  if (v.issue_date && !DATE_REGEX.test(v.issue_date)) e.issue_date = 'Use YYYY-MM-DD';
  if (!DATE_REGEX.test(v.expiry_date)) e.expiry_date = 'Enter the expiry date (YYYY-MM-DD)';
  else if (v.issue_date && v.expiry_date <= v.issue_date) e.expiry_date = 'Expiry must be after issue date';
  return e;
}

export function checkAddress(v: Record<string, string>): Errors {
  const e: Errors = {};
  if ((v.line1 ?? '').trim().length < 3) e.line1 = 'Enter address line 1';
  if ((v.city ?? '').trim().length < 2) e.city = 'Enter the city';
  if (!v.state) e.state = 'Choose a state';
  if (!/^[0-9]{2}$/.test(v.state_code ?? '')) e.state_code = 'Two-digit state code';
  if (!PIN_REGEX.test((v.pin_code ?? '').trim())) e.pin_code = 'Enter a valid 6-digit PIN code';
  if (v.contact_phone && !MOBILE_REGEX.test(v.contact_phone.trim())) e.contact_phone = 'Enter a valid mobile';
  return e;
}

export const isEmail = (v: string) => EMAIL_REGEX.test(v.trim());

export type LicenceStatus = 'VALID' | 'EXPIRING_SOON' | 'EXPIRED';
export function licenceStatus(expiry: string, today = new Date(), soonDays = 60): LicenceStatus {
  const exp = new Date(expiry + 'T23:59:59');
  if (exp < today) return 'EXPIRED';
  const diff = (exp.getTime() - today.getTime()) / 86400000;
  return diff <= soonDays ? 'EXPIRING_SOON' : 'VALID';
}
