import { fromByteArray } from 'base64-js';
import api from '../../../common/auth/api/axios';

export type CatalogueItem = {
  id: string;
  code: string;
  name: string;
  imageKey?: string | null;
  iconKey?: string | null;
  imageUrl?: string | null;
  image_url?: string | null;
  description?: string | null;
  shortDescription?: string | null;
  isActive?: boolean | number | string;
  is_active?: boolean | number | string;
  active?: boolean | number | string;
  isAcceptingEnquiries?: boolean | number | string;
  is_accepting_enquiries?: boolean | number | string;
  short_description?: string | null;
  icon_key?: string | null;
  sort_order?: number;
  /** Added by the pricing API: a ready-made summary for the category card. */
  pricing?: CategoryPricing | null;
  /** Added by the pricing API: every published service option and add-on. */
  pricingOptions?: PricingOption[] | null;
};

export type WalletAvailability = 'AVAILABLE' | 'NOT_SIGNED_IN' | 'UNAVAILABLE';

/**
 * One published service option or add-on. Every amount is computed by the
 * server; the app only displays it. RANGE options carry the *Min/*Max fields
 * instead of the single amounts.
 */
export type PricingOption = {
  available?: boolean;
  optionId?: string;
  serviceCode: string;
  serviceName: string;
  priceRole: 'BASE' | 'ADD_ON' | 'FEE' | string;
  pricingType: string;
  unit?: string | null;
  currency?: string;
  standardPrice?: number | null;
  rpPrice?: number | null;
  directSavings?: number | null;
  standardMin?: number | null;
  standardMax?: number | null;
  rpMin?: number | null;
  rpMax?: number | null;
  canRedeemReward?: boolean;
  /** 'percentage' (redemptionValue is the share, e.g. 12) or 'fixed' coins per unit. */
  redemptionType?: string;
  redemptionValue?: number;
  maxRedemption?: number | null;
  maxRedemptionMin?: number | null;
  maxRedemptionMax?: number | null;
  applicableCoins?: number | null;
  applicableCoinsMin?: number | null;
  applicableCoinsMax?: number | null;
  employeePays?: number | null;
  employeePaysMin?: number | null;
  employeePaysMax?: number | null;
  employeePaysAtMaxRedemption?: number | null;
  walletAvailability?: WalletAvailability | string;
  requiresInspection?: boolean;
  isEstimate?: boolean;
  pricingVersion?: number | null;
  displayText?: string;
  remarks?: string | null;
  treatmentCode?: string | null;
  isDefault?: boolean;
};

export type CategoryPricing = Partial<PricingOption> & {
  displayText?: string;
  isStartingFrom?: boolean;
  selectionRequired?: boolean;
  optionCount?: number;
};

/** A priced line of an estimate: an option at the requested quantity. */
export type PricingLine = PricingOption & {
  quantity?: number;
  units?: number;
  standardSubtotal?: number | null;
  rpSubtotal?: number | null;
  rpSubtotalMin?: number | null;
  rpSubtotalMax?: number | null;
};

export type PricingRange = {
  standardSubtotalMin?: number | null;
  standardSubtotalMax?: number | null;
  rpSubtotalMin?: number | null;
  rpSubtotalMax?: number | null;
  maxRedemptionMin?: number | null;
  maxRedemptionMax?: number | null;
  applicableCoinsMin?: number | null;
  applicableCoinsMax?: number | null;
  estimatedEmployeePayableMin?: number | null;
  estimatedEmployeePayableMax?: number | null;
};

/** Totals of an estimate, or the snapshot saved with an enquiry. */
export type PricingSummary = {
  currency?: string;
  standardSubtotal?: number | null;
  rpSubtotal?: number | null;
  directSavings?: number | null;
  maxRedemption?: number | null;
  applicableCoins?: number | null;
  applicableRedemptionAmount?: number | null;
  pickupFee?: number | null;
  pickupFeeStatus?: 'NOT_REQUESTED' | 'PENDING' | 'INCLUDED' | string;
  estimatedEmployeePayable?: number | null;
  employeePayableAtMaxRedemption?: number | null;
  totalEstimatedSavings?: number | null;
  range?: PricingRange | null;
  pricedItemCount?: number;
  unpricedItemCount?: number;
  requiresInspection?: boolean;
  isComplete?: boolean;
  completenessNotes?: string[];
  walletAvailability?: WalletAvailability | string;
  isEstimate?: boolean;
  coinsDeducted?: boolean;
};

export type ItemPricing = {
  index?: number;
  categoryId?: string;
  quantity?: number;
  seatCount?: number | null;
  pricingAvailable?: boolean;
  pricingStatus?: 'PRICED' | 'PENDING_SELECTION' | 'ENQUIRY_ONLY' | string;
  reason?: string | null;
  displayText?: string;
  lines?: PricingLine[];
  totals?: PricingSummary | null;
};

export type PricingEstimate = PricingSummary & {
  providerId?: string;
  pricingAvailable?: boolean;
  displayText?: string;
  items: ItemPricing[];
  changedItems?: string[];
};

export type EstimateRequestItem = {
  categoryId: string;
  quantity: number;
  seatCount?: number;
  treatmentCodes?: string[];
  serviceCode?: string;
  addOnServiceCodes?: string[];
};

export type EstimateRequest = {
  providerId?: string;
  serviceTypeId?: string;
  pickupRequired: boolean;
  items: EstimateRequestItem[];
};

export type CategoryFormWithPricing = {
  fields: FormField[];
  pricing: CategoryPricing | null;
  pricingOptions: PricingOption[];
};

export type FormField = {
  fieldKey: string;
  label: string;
  inputType: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'SELECT' | 'RADIO' | 'MULTI_SELECT' | 'CHECKBOX';
  isRequired: boolean;
  isActive?: boolean | number | string;
  is_active?: boolean | number | string;
  options: { code: string; label: string }[] | null;
  fieldGroup?: string | null;
  helpText?: string | null;
};

export type Answer = string | number | boolean | string[];

export type EnquiryPayload = {
  providerId?: string;
  serviceTypeId: string;
  customerName: string;
  customerMobile: string;
  cityArea: string;
  pincode: string;
  addressId?: string;
  pickupRequired: boolean;
  partnerShareConsent?: boolean;
  customerNotes?: string;
  items: {
    categoryId: string;
    itemName: string;
    quantity: number;
    answers: Record<string, Answer>;
    itemNotes?: string;
    photos?: string[];
    /** The service option the customer picked. Prices are never sent. */
    serviceCode?: string;
    addOnServiceCodes?: string[];
    /** The version of the price that was displayed (409 PRICE_CHANGED if outdated). */
    pricingVersion?: number;
  }[];
};

export type EnquiryResult = {
  enquiryId: string;
  enquiryNo: string;
  status: string;
  createdAt?: string;
  providerName?: string;
  serviceTypeName?: string;
  /** The estimate saved with the enquiry; null before pricing was set up. */
  pricing?: PricingSummary | null;
  itemPricing?: ItemPricing[] | null;
};

export type CustomerEnquiry = {
  id: string;
  enquiryNo: string;
  status: string;
  statusLabel?: string;
  createdAt: string;
  serviceTypeName?: string;
  providerName?: string;
  itemCount?: number;
  /** The service attaches each enquiry's items to the customer list. */
  items?: { id?: string; categoryName?: string; itemName?: string; quantity?: number; pricingSnapshot?: ItemPricing | null }[];
  /** Estimate saved at submission; never re-priced. Null for older enquiries. */
  pricingSummary?: PricingSummary | null;
  pricingDisplayText?: string | null;
  /** Payment state, separate from the service status (NOT_BILLED, PAYMENT_PENDING or PAID). */
  paymentState?: PaymentState;
  /** True only when a final bill is saved and open for payment. */
  canPay?: boolean;
  finalAmount?: number | null;
  billVersion?: number | null;
};

export type CustomerEnquiriesPage = {
  items: CustomerEnquiry[];
  page: number;
  limit: number;
  total?: number;
  hasMore: boolean;
};

export type CustomerEnquiryDetail = {
  id: string;
  enquiryNo: string;
  status: string;
  statusLabel?: string;
  createdAt: string;
  customerName: string;
  customerMobile: string;
  cityArea: string;
  pincode: string;
  pickupRequired: boolean;
  customerNotes?: string | null;
  addressSnapshot?: Record<string, unknown> | null;
  providerId?: string;
  providerName?: string;
  serviceTypeId?: string;
  serviceTypeName?: string;
  activity?: { id?: string; title?: string; description?: string; status?: string; createdAt?: string }[];
  history?: { id?: string; title?: string; description?: string; status?: string; createdAt?: string }[];
  items: {
    id: string;
    categoryName: string;
    itemName: string;
    quantity: number;
    notes?: string | null;
    answers: Record<string, { label: string; type: string; value: Answer; valueLabels?: string[] }>;
    photos: { url: string }[];
    pricingSnapshot?: ItemPricing | null;
  }[];
  pricingSummary?: PricingSummary | null;
  pricingDisplayText?: string | null;
  /** The final bill staff entered after the service (null until then). */
  finalBill?: EnquiryBill | null;
  paymentState?: PaymentState;
  finalAmount?: number | null;
  billVersion?: number | null;
  /** True while the bill is waiting for the customer's payment. */
  canPay?: boolean;
};

/** The final bill. Every amount is set by the server; 1 coin = ₹1. */
export type PaymentState = 'NOT_BILLED' | 'PAYMENT_PENDING' | 'PAID';

export type EnquiryBill = {
  enquiryId: string;
  enquiryNo?: string;
  status: string;
  billAvailable: boolean;
  message?: string;
  canPay?: boolean;
  paymentState?: PaymentState;
  billVersion?: number;
  currency?: string;
  items?: { id: string; categoryName?: string; itemName?: string; quantity?: number; finalPrice: number; maxCoins?: number }[];
  pickupFee?: number;
  totalAmount?: number;
  /** The most coins this bill accepts. */
  maxCoins?: number;
  walletBalance?: number;
  /** The coins this customer can actually use now (bill limit and balance). */
  applicableCoins?: number;
  payableWithMaxCoins?: number;
  note?: string | null;
  billedAt?: string | null;
  paidAt?: string | null;
  payment?: { id: string; coinsUsed: number; payableAmount: number; paymentId?: string | null; paidAt?: string | null; method?: string } | null;
};

export type EnquiryPaymentOrder =
  | { paymentRequired: true; key: string; orderId: string; amount: number; currency?: string; coinsUsed: number; enquiryId: string }
  | { paymentRequired: false; status: string; coinsUsed: number; amount: 0; enquiryId: string };

export type RazorpaySuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

export type UploadedPhoto = { reference: string; url: string };

export const CLEANING_RESTORATION_API_ROOT = '/v1/essential/clean-and-restoration';
const segment = (id: string) => encodeURIComponent(id);
const isFalse = (value: boolean | number | string | undefined) =>
  value === false || value === 0 || (typeof value === 'string' && ['0', 'false', 'inactive', 'closed', 'no'].includes(value.trim().toLowerCase()));

export const isCatalogueItemActive = (item: CatalogueItem) =>
  !isFalse(item.isActive ?? item.is_active ?? item.active);

export const isAcceptingEnquiries = (item: CatalogueItem) =>
  !isFalse(item.isAcceptingEnquiries ?? item.is_accepting_enquiries);
export const isFormFieldActive = (field: FormField) =>
  !isFalse(field.isActive ?? field.is_active);

function responseError(response: any, fallback: string): Error {
  const message = response?.data?.message;
  const error = new Error(typeof message === 'string' && message.trim() ? message : fallback);
  Object.assign(error, {
    response: {
      status: response?.status,
      data: response?.data,
    },
  });
  return error;
}

function requireList<T>(response: any, label: string): T[] {
  if (response.data?.success !== true) {
    throw responseError(response, `Could not load ${label}.`);
  }
  const data = response.data.data;
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    for (const key of ['items', 'enquiries', 'results']) {
      if (Array.isArray(data[key])) return data[key] as T[];
    }
  }
  throw new Error(`The ${label} response was not in the expected format.`);
}

export const getProviders = async () =>
  requireList<CatalogueItem>(
    await api.get(`${CLEANING_RESTORATION_API_ROOT}/providers`),
    'service providers',
  );

export const getProviderTypes = async (providerId: string) =>
  requireList<CatalogueItem>(
    await api.get(`${CLEANING_RESTORATION_API_ROOT}/providers/${segment(providerId)}/types`),
    'provider service types',
  );

export const getProviderCategories = async (providerId: string, typeId: string) =>
  requireList<CatalogueItem>(
    await api.get(`${CLEANING_RESTORATION_API_ROOT}/providers/${segment(providerId)}/types/${segment(typeId)}/categories`),
    'provider categories',
  );

export const getTypes = async () =>
  requireList<CatalogueItem>(
    await api.get(`${CLEANING_RESTORATION_API_ROOT}/types`),
    'service types',
  );

export const getTypeCategories = async (typeId: string) =>
  requireList<CatalogueItem>(
    await api.get(`${CLEANING_RESTORATION_API_ROOT}/types/${segment(typeId)}/categories`),
    'service categories',
  );

function normalizeFormField(raw: any): FormField {
  const fieldKey = raw?.fieldKey ?? raw?.field_key;
  const rawType = String(raw?.inputType ?? raw?.input_type ?? raw?.type ?? '').toUpperCase();
  const inputType = ({
    DROPDOWN: 'SELECT',
    SINGLE_SELECT: 'SELECT',
    MULTISELECT: 'MULTI_SELECT',
    CHECKBOXES: 'CHECKBOX',
  } as Record<string, string>)[rawType] || rawType;
  const options = raw?.options;
  if (!fieldKey || !['TEXT', 'NUMBER', 'BOOLEAN', 'SELECT', 'RADIO', 'MULTI_SELECT', 'CHECKBOX'].includes(inputType)) {
    throw new Error('The category form contains an unsupported field.');
  }
  return {
    fieldKey: String(fieldKey),
    label: String(raw.label ?? raw.name ?? fieldKey),
    inputType: inputType as FormField['inputType'],
    isRequired: Boolean(raw.isRequired ?? raw.is_required ?? raw.required),
    isActive: raw.isActive ?? raw.is_active ?? raw.active,
    options: Array.isArray(options)
      ? options.map((option: any) => ({
          code: String(option.code ?? option.value ?? option.id ?? ''),
          label: String(option.label ?? option.name ?? option.value ?? ''),
        })).filter((option: { code: string; label: string }) => option.code !== '')
      : null,
    fieldGroup: raw.fieldGroup ?? raw.field_group ?? null,
    helpText: raw.helpText ?? raw.help_text ?? null,
  };
}

/**
 * A category's form fields and, alongside them, its published prices. The
 * `data` field array is unchanged; older servers simply omit the pricing.
 */
export async function getCategoryFormWithPricing(categoryId: string, providerId?: string): Promise<CategoryFormWithPricing> {
  const response = await api.get(
    `${CLEANING_RESTORATION_API_ROOT}/categories/${segment(categoryId)}/form`,
    providerId ? { params: { providerId } } : undefined,
  );
  const fields = requireList<any>(response, 'category form').map(normalizeFormField);
  const pricingOptions = response.data?.pricingOptions;
  const pricing = response.data?.pricing;
  return {
    fields,
    pricing: pricing && typeof pricing === 'object' ? pricing as CategoryPricing : null,
    pricingOptions: Array.isArray(pricingOptions) ? pricingOptions as PricingOption[] : [],
  };
}

export const getCategoryForm = async (categoryId: string, providerId?: string) =>
  (await getCategoryFormWithPricing(categoryId, providerId)).fields;

/**
 * A live, server-calculated estimate for the items in the enquiry. Nothing
 * is reserved or deducted. The customer must be signed in.
 */
export async function getPricingEstimate(request: EstimateRequest): Promise<PricingEstimate> {
  const response = await api.post(`${CLEANING_RESTORATION_API_ROOT}/pricing/estimate`, request);
  const data = response.data?.data;
  if (response.data?.success !== true || !data || typeof data !== 'object' || !Array.isArray(data.items)) {
    throw responseError(response, 'The price estimate was not in the expected format.');
  }
  return data as PricingEstimate;
}

export async function getCustomerEnquiries(page = 1, limit = 20): Promise<CustomerEnquiriesPage> {
  const response = await api.get(`${CLEANING_RESTORATION_API_ROOT}/enquiries`, {
    params: { page, limit },
  });
  const data = response.data?.data;
  const items = requireList<CustomerEnquiry>(response, 'enquiries');
  const meta = response.data?.pagination ?? response.data?.meta ??
    (data && !Array.isArray(data) ? data.pagination ?? data.meta ?? data : {});
  const currentPage = Number(meta?.page ?? page);
  const currentLimit = Number(meta?.limit ?? limit);
  const total = Number(meta?.total ?? meta?.totalItems);
  const hasMore = typeof meta?.hasMore === 'boolean'
    ? meta.hasMore
    : Number.isFinite(total)
      ? currentPage * currentLimit < total
      : items.length === currentLimit;

  return {
    items,
    page: currentPage,
    limit: currentLimit,
    ...(Number.isFinite(total) ? { total } : {}),
    hasMore,
  };
}

export async function getEnquiryInvoice(enquiryId: string | number) {
  const id = segment(String(enquiryId));
  try {
    const { data } = await api.get<ArrayBuffer>(
      `${CLEANING_RESTORATION_API_ROOT}/enquiries/${id}/invoice`,
      { responseType: 'arraybuffer', headers: { Accept: 'application/pdf' } },
    );
    const bytes = new Uint8Array(data);
    if (String.fromCharCode(...bytes.subarray(0, 5)) !== '%PDF-') {
      return { success: false as const, message: 'The invoice PDF is empty or invalid. Please try again.' };
    }
    return {
      success: true as const,
      base64: fromByteArray(bytes),
      fileName: `cleaning_restoration_invoice_${id}.pdf`,
    };
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    const message = status === 400 || status === 409
      ? 'Invoice is available after payment.'
      : status === 404
        ? 'Invoice is not available for this enquiry yet.'
        : 'Could not download the invoice. Please try again.';
    return { success: false as const, message };
  }
}

export async function getCustomerEnquiry(id: string): Promise<CustomerEnquiryDetail> {
  const response = await api.get(`${CLEANING_RESTORATION_API_ROOT}/enquiries/${segment(id)}`);
  const data = response.data?.data;
  if (response.data?.success !== true || !data || typeof data !== 'object') {
    throw responseError(response, 'The enquiry response was not in the expected format.');
  }
  return data as CustomerEnquiryDetail;
}

const PHOTO_EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/**
 * Pickers report types inconsistently: Android may send `image/jpg` or no type,
 * and iOS file names may not match the converted file. The server checks both
 * the MIME type and the file-name extension, so send a matching pair.
 */
export function normalizePhotoFile(fileName: string | undefined, mimeType: string | undefined, uri = '') {
  const source = `${fileName || ''} ${uri}`.toLowerCase();
  let type = (mimeType || '').trim().toLowerCase();
  if (type === 'image/jpg' || type === 'image/pjpeg') type = 'image/jpeg';
  if (!type) {
    if (/\.jpe?g\b/.test(source)) type = 'image/jpeg';
    else if (/\.png\b/.test(source)) type = 'image/png';
    else if (/\.webp\b/.test(source)) type = 'image/webp';
  }
  const extension = PHOTO_EXTENSIONS[type];
  const base = (fileName || `enquiry-photo-${Date.now()}`).replace(/\.[^./\\]+$/, '') || 'enquiry-photo';
  return { mimeType: type, fileName: extension ? `${base}.${extension}` : fileName || base };
}

export function validateEnquiryPhoto(fileSize: number | undefined, mimeType: string | undefined): string | undefined {
  if (fileSize !== undefined && fileSize > 5 * 1024 * 1024) return 'Choose a photo under 5 MB.';
  if (!mimeType || !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType.toLowerCase())) {
    return 'Choose a PNG, JPEG, or WebP photo.';
  }
  return undefined;
}

export async function uploadEnquiryPhoto(
  uri: string,
  fileName: string,
  mimeType: string,
  fileSize?: number,
  onUploadProgress?: (progress: number) => void,
): Promise<UploadedPhoto> {
  const validationError = validateEnquiryPhoto(fileSize, mimeType);
  if (validationError) throw new Error(validationError);
  if (!uri.trim()) throw new Error('The selected photo could not be read. Choose it again.');

  const form = new FormData() as FormData & {
    append(name: string, value: { uri: string; name: string; type: string }): void;
  };
  form.append('photo', { uri, name: fileName, type: mimeType });
  const response = await api.post(
    `${CLEANING_RESTORATION_API_ROOT}/photos`,
    form,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      // The shared client's 20 s limit is too short for a photo on mobile data.
      timeout: 90000,
      onUploadProgress: event => {
        if (event.total && onUploadProgress) {
          onUploadProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        }
      },
    },
  );
  const photo = response.data?.data;
  if (![200, 201].includes(response.status) || response.data?.success !== true || !photo?.reference || !photo?.url) {
    throw responseError(response, 'The photo upload response was not in the expected format.');
  }
  return photo as UploadedPhoto;
}

export function getCleaningRestorationError(error: unknown): {
  status?: number;
  code?: string;
  message?: string;
  errors?: Record<string, unknown>;
  data?: any;
} {
  const candidate = error as {
    response?: { status?: number; data?: { code?: string; message?: string; errors?: Record<string, unknown>; data?: any } };
    code?: string;
    message?: string;
  };
  return {
    status: candidate?.response?.status,
    code: candidate?.response?.data?.code,
    message: candidate?.response?.data?.message || candidate?.message,
    errors: candidate?.response?.data?.errors,
    data: candidate?.response?.data?.data,
  };
}

/** The final bill, wallet balance and the coins this customer can use. */
export async function getEnquiryBill(enquiryId: string): Promise<EnquiryBill> {
  const response = await api.get(`${CLEANING_RESTORATION_API_ROOT}/enquiries/${segment(enquiryId)}/bill`);
  const data = response.data?.data;
  if (response.data?.success !== true || !data || typeof data !== 'object') {
    throw responseError(response, 'The bill could not be loaded.');
  }
  return data as EnquiryBill;
}

/**
 * Starts a payment. Only the coins to use and the bill version are sent: the
 * server works out the amount. With coins covering the whole bill it is paid
 * at once and no Razorpay order is returned.
 */
export async function createEnquiryPaymentOrder(
  enquiryId: string,
  body: { coinsToUse: number; billVersion?: number },
): Promise<EnquiryPaymentOrder> {
  const response = await api.post(`${CLEANING_RESTORATION_API_ROOT}/enquiries/${segment(enquiryId)}/payment/order`, body);
  const data = response.data?.data;
  const valid = response.data?.success === true && data && typeof data === 'object' && (
    data.paymentRequired === false ||
    (data.paymentRequired === true && typeof data.key === 'string' && !!data.key && typeof data.orderId === 'string' && !!data.orderId && Number(data.amount) > 0)
  );
  if (!valid) throw responseError(response, 'The payment could not be started.');
  return data as EnquiryPaymentOrder;
}

/** Sends Razorpay's signed result to the server, which checks it and marks the enquiry paid. */
export async function verifyEnquiryPayment(enquiryId: string, body: RazorpaySuccess): Promise<{ status: string; paymentId?: string }> {
  const response = await api.post(`${CLEANING_RESTORATION_API_ROOT}/enquiries/${segment(enquiryId)}/payment/verify`, body);
  const data = response.data?.data;
  if (response.data?.success !== true || data?.status !== 'PAID') {
    throw responseError(response, 'The payment could not be confirmed.');
  }
  return data;
}

export async function submitEnquiry(payload: EnquiryPayload): Promise<EnquiryResult> {
  const response = await api.post(`${CLEANING_RESTORATION_API_ROOT}/enquiries`, payload);
  if (response.status !== 201 || response.data?.success !== true || !response.data?.data?.enquiryNo || !response.data?.data?.enquiryId || !response.data?.data?.status) {
    throw responseError(response, 'The enquiry could not be confirmed by the service.');
  }
  return response.data.data as EnquiryResult;
}
