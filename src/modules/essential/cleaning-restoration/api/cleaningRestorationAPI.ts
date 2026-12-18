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
  }[];
};

export type EnquiryResult = {
  enquiryId: string;
  enquiryNo: string;
  status: string;
  createdAt?: string;
  providerName?: string;
  serviceTypeName?: string;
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
  items?: { id?: string; categoryName?: string; itemName?: string; quantity?: number }[];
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
  }[];
};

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

export const getCategoryForm = async (categoryId: string) =>
  requireList<any>(
    await api.get(`${CLEANING_RESTORATION_API_ROOT}/categories/${segment(categoryId)}/form`),
    'category form',
  ).map(normalizeFormField);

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
} {
  const candidate = error as {
    response?: { status?: number; data?: { code?: string; message?: string; errors?: Record<string, unknown> } };
    code?: string;
    message?: string;
  };
  return {
    status: candidate?.response?.status,
    code: candidate?.response?.data?.code,
    message: candidate?.response?.data?.message || candidate?.message,
    errors: candidate?.response?.data?.errors,
  };
}

export async function submitEnquiry(payload: EnquiryPayload): Promise<EnquiryResult> {
  const response = await api.post(`${CLEANING_RESTORATION_API_ROOT}/enquiries`, payload);
  if (response.status !== 201 || response.data?.success !== true || !response.data?.data?.enquiryNo || !response.data?.data?.enquiryId || !response.data?.data?.status) {
    throw responseError(response, 'The enquiry could not be confirmed by the service.');
  }
  return response.data.data as EnquiryResult;
}
