/**
 * Shapes returned by the website's mobile API (/api/mobile/...). They mirror the website's own types
 * (src/lib/catalog-search.ts, checkout.types.ts, orders.types.ts there); keep them in step.
 */

export type CatalogItem = {
  erpProductId: string;
  sku: string;
  name: string;
  brand: string | null;
  manufacturer: string | null;
  category: string | null;
  subcategory?: string | null;
  composition: string | null;
  packSize: string | null;
  uom: string | null;
  hsn: string | null;
  gstRate: number | null;
  mrp: number | null;
  moq: number;
  orderMultiple: number;
  imageUrl: string | null;
  status: string;
  price: number | null;
  priceSource: string | null;
  currency: string;
  availableQty: number | null;
  availabilityStatus: string | null;
};

export type CatalogSort = 'relevance' | 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'newest' | 'discount';

/** /api/mobile/home/sections: product rows for Home in one call. */
export type HomeSections = {
  newArrivals: CatalogItem[];
  mostDiscounted: CatalogItem[];
  categories: { name: string; total: number; items: CatalogItem[] }[];
  pricingPending: boolean;
  pricingUnavailable: boolean;
};

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number; totalPages: number };

export type CatalogPage = Paged<CatalogItem> & {
  pricingPending: boolean;
  pricingUnavailable: boolean;
  availabilityUnavailable: boolean;
  mock: boolean;
};

export type Facet = { value: string; count: number };
export type Facets = {
  categories: Facet[];
  subcategories: (Facet & { category: string | null })[];
  compositions: Facet[];
  manufacturers: Facet[];
};

export type ProductDetail =
  | { found: false }
  | {
      found: true;
      item: CatalogItem;
      description: string | null;
      storageInfo: string | null;
      pricingPending: boolean;
      pricingUnavailable: boolean;
      availabilityUnavailable: boolean;
      mock: boolean;
    };

export type ItemList = { items: CatalogItem[]; pricingPending: boolean; mock: boolean };

export type OrderRow = { productId?: string; sku: string; quantity: number };

export type CartLine = {
  id: string;
  erp_product_id: string;
  quantity: number;
  snapshot: CatalogItem;
  errors: string[];
  warnings: string[];
  notes: string;
};

export type CartState = {
  cart: { id: string; notes: string; currency: string; checked_at: string | null; status: string };
  lines: CartLine[];
  mappingReady: boolean;
  role: string;
};

export type CartAction = 'add' | 'set' | 'remove' | 'clear' | 'refresh' | 'notes';

export type ValidatedRow = OrderRow & { row: number; item?: CatalogItem; errors: string[] };

export type SavedList = {
  id: string;
  name: string;
  description: string | null;
  visibility: 'PRIVATE' | 'SHARED';
  owned: boolean;
  saved_list_items: { id: string; erp_product_id: string; sku: string; quantity: number }[];
};

export type Address = {
  id: string;
  organization_id: string;
  address_type: 'REGISTERED' | 'BILLING' | 'SHIPPING';
  label: string | null;
  line1: string;
  line2: string | null;
  locality: string | null;
  city: string;
  district: string | null;
  state: string;
  state_code: string | null;
  pin_code: string;
  country: string;
  contact_person: string | null;
  contact_phone: string | null;
  is_default: boolean;
  is_active: boolean;
};

export type CheckoutLine = {
  erpProductId: string;
  sku: string;
  name: string;
  packSize: string | null;
  quantity: number;
  cartUnitPrice: number | null;
  unitPrice: number | null;
  currency: string;
  gstRate: number | null;
  lineTotal: number;
  availableQty: number | null;
  moq: number;
  orderMultiple: number;
  status: string;
  errors: string[];
  priceChanged: boolean;
  snapshot: CatalogItem;
};

export type CheckoutValidation = {
  canCheckout: boolean;
  canPlaceOrder: boolean;
  roleAllowed: boolean;
  isMock: boolean;
  shippingAddresses: Address[];
  billingAddresses: Address[];
  selectedShippingAddressId: string | null;
  selectedBillingAddressId: string | null;
  commercialTerms: {
    erpCustomerCode: string;
    customerGroup: string | null;
    paymentTerms: string;
    creditDays: number;
    currency: string;
  } | null;
  credit: { status: string; creditLimit: number; availableCredit: number; orderAmount: number; availableAfterOrder: number } | null;
  lines: CheckoutLine[];
  priceChanges: { erpProductId: string; sku: string; name: string; oldPrice: number; newPrice: number; currency: string }[];
  priceVersion: string;
  priceAcceptanceRequired: boolean;
  totals: { items: number; quantity: number; subtotal: number; discount?: number; taxableValue: number; tax: number; total: number; currency: string };
  coupon?: { id: string; code: string; name: string; type: 'PERCENT' | 'ROUND_OFF'; pct: number; amount: number } | null;
  couponError?: string | null;
  blockingErrors: string[];
  warnings: string[];
  validatedAt: string;
};

export type SubmitResult = {
  ok: boolean;
  orderId?: string;
  b2bOrderNumber?: string;
  submissionState: 'SUBMITTED' | 'ERP_CONFIRMATION_PENDING' | 'FAILED';
  message: string;
};

export type AddressSnapshot = {
  label: string | null;
  line1: string;
  line2: string | null;
  locality: string | null;
  city: string;
  district?: string | null;
  state: string;
  pinCode: string;
  contactPerson?: string | null;
  contactPhone?: string | null;
};

export type Order = {
  id: string;
  b2b_order_number: string;
  erp_order_number: string | null;
  erp_credit_status: string | null;
  customer_status: string;
  submission_state: string;
  customer_po_number: string | null;
  payment_terms: string | null;
  currency: string;
  subtotal: number;
  tax_total: number;
  order_total: number;
  delivery_status?: string;
  shipping_address_snapshot: AddressSnapshot;
  billing_address_snapshot: AddressSnapshot;
  order_notes: string;
  is_mock: boolean;
  last_synced_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItem = {
  id: string;
  erp_product_id: string;
  sku: string;
  product_name: string;
  pack_size: string | null;
  quantity: number;
  unit_price: number;
  gst_rate: number;
  line_total: number;
  confirmed_qty?: number | null;
  dispatched_qty?: number | null;
  delivered_qty?: number | null;
  returned_qty?: number | null;
  /** Product details as they were when the order was placed. */
  snapshot?: { name?: string | null } | null;
};

export type Invoice = {
  id: string;
  order_id: string;
  invoice_number: string;
  invoice_date: string;
  order_number?: string;
  taxable_value: number;
  gst_total: number;
  invoice_total: number;
  currency: string;
  status: string;
  is_mock: boolean;
  _fromOrder?: boolean;
};

export type Dispatch = {
  id: string;
  dispatch_number: string;
  dispatch_date: string | null;
  transporter: string | null;
  transport_mode: string | null;
  vehicle_number: string | null;
  lr_docket_number: string | null;
  package_count: number | null;
  delivery_status: string;
  delivery_date: string | null;
  receiver_name: string | null;
  delivery_reference: string | null;
  delivery_remarks: string | null;
  pod_reference: string | null;
  items: { erpProductId: string; sku: string; name: string; dispatchedQty: number; deliveredQty: number }[];
};

export type OrderDetail = {
  order: Order;
  items: OrderItem[];
  events: { id: string; title: string; event_timestamp: string }[];
  invoices: Invoice[];
  dispatches: Dispatch[];
  syncUnavailable: boolean;
  isMock: boolean;
} | null;

export type DashboardSummary = {
  openOrders: number;
  inProcessing: number;
  inTransit: number;
  deliveredRecently: number;
  invoicesAvailable: number;
  returnRequests: number;
  recentOrders: Order[];
};

export type GstInvoice = {
  isTaxInvoice: boolean;
  isInterstate: boolean;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  orderNumber: string;
  poNumber: string | null;
  paymentTerms: string;
  currency: string;
  subtotal: number;
  taxTotal: number;
  orderTotal: number;
  status: string;
  outstandingBills: { billNo: string; date: string; amount: number; overdueDays: number }[];
  buyer: { name: string; gstin: string | null; phone: string | null; dlNo: string | null; address: Record<string, string | null> | null };
  items: {
    id: string;
    sku: string;
    name: string;
    manufacturer: string;
    packSize: string;
    hsn: string;
    qty: number;
    scheme: string;
    batchNo: string | null;
    expiryDate: string | null;
    discountPct: number;
    mrp: number | null;
    rate: number;
    gstRate: number;
    taxable: number;
    taxAmount: number;
    lineTotal: number;
  }[];
};

export type Overdue = { bills: { billNo: string; date: string; amount: number; overdueDays: number }[]; maxOverdueDays: number; totalOutstanding: number; blocked: boolean };

export type ReturnRequest = {
  id: string;
  order_id: string;
  return_number: string;
  erp_return_number: string | null;
  reason: string;
  notes: string;
  status: string;
  rejection_reason: string | null;
  credit_note_number: string | null;
  credit_note_amount: number | null;
  credit_note_date: string | null;
  is_mock: boolean;
  created_at: string;
  updated_at: string;
  b2b_order_number?: string;
  invoice_number?: string | null;
};

export type ReturnItem = { id: string; sku: string; product_name: string; quantity: number; unit_price: number; reason: string | null };

export type ReturnableItem = { erpProductId: string; sku: string; name: string; deliveredQty: number; returnedQty: number; eligibleQty: number; unitPrice: number };

export type DocPayload = { fileName: string; mimeType: string; base64: string } | null;

export type NotificationPrefs = {
  order_updates: boolean;
  invoice_notifications: boolean;
  delivery_updates: boolean;
  return_updates: boolean;
  email_enabled: boolean;
  marketing_emails?: boolean;
};

export type Notification = { id: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string };

export type Org = {
  id: string;
  business_name: string;
  legal_name: string | null;
  business_type: string | null;
  contact_person: string | null;
  primary_phone: string | null;
  primary_email: string | null;
  website: string | null;
  gstin: string | null;
  pan: string | null;
  state: string | null;
  state_code: string | null;
  org_code: string | null;
  status: string;
  onboarding_step: number;
  application_ref: string | null;
  submitted_at: string | null;
  action_required_comment: string | null;
  action_required_areas: string[] | null;
  rejection_reason: string | null;
  reverification_required: boolean | null;
};

export type Licence = { id: string; licence_number: string; licence_type: string | null; issue_date: string | null; expiry_date: string };
export type BusinessDocument = {
  id: string;
  document_type: string;
  file_path: string;
  original_filename: string;
  status: string;
  is_current: boolean;
  uploaded_at: string;
  reviewer_comment?: string | null;
};

export type OrgBundle = {
  role: string;
  org: Org;
  licences: Licence[];
  addresses: Address[];
  documents: BusinessDocument[];
  businessTypes: { code: string; label: string }[];
};

export type TeamMember = {
  id: string;
  user_id: string;
  role: string;
  status: string;
  joined_at: string;
  profile: { full_name: string | null; email: string | null } | null;
};
export type Invitation = { id: string; full_name: string; email: string; role: string; status: string; token: string; expires_at: string };
export type Team = { me: string; isAdmin: boolean; members: TeamMember[]; invitations: Invitation[] };
