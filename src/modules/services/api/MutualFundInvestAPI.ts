// /v1/mf — NSE mutual fund investing (customer token via the shared client).
// Contract: src/server/app/mutual-fund/README.md. The article CMS lives in MutualFundAPI.ts.
import api from '../../common/auth/api/axios';

const BASE = '/v1/mf';

/** Error from every MF call: HTTP status, backend `code`, message, and whether NSE's answer is still unknown. */
export class MFApiError extends Error {
  status: number;
  code: string | null;
  field: string | null;
  constructor(status: number, code: string | null, message: string, field?: string | null) {
    super(message);
    this.name = 'MFApiError';
    this.status = status;
    this.code = code;
    this.field = field ?? null;
  }
}

type AxiosLikeError = {
  response?: { status?: number; data?: { code?: string; message?: string; details?: { field?: string } } };
  message?: string;
};

export const toMFError = (error: unknown, fallback: string): MFApiError => {
  if (error instanceof MFApiError) return error;
  const e = error as AxiosLikeError;
  const body = e?.response?.data;
  const status = Number(e?.response?.status ?? 0);
  if (body?.code === 'MF_NOT_CONFIGURED')
    return new MFApiError(status, body.code, 'Mutual fund investing is coming soon.');
  const message =
    status === 0 ? 'Network problem. Please check your connection.' : body?.message || e?.message || fallback;
  return new MFApiError(status, body?.code ?? null, message, body?.details?.field);
};

// ── Types ───────────────────────────────────────────────────────────
export type StepState = 'DONE' | 'PENDING' | 'LOCKED' | 'FAILED' | 'VERIFYING' | 'INCLUDED' | 'IN_PROGRESS';
export type StepKey = 'UCC_REGISTRATION' | 'FATCA' | 'CONSENT' | 'AUTHORIZATION' | 'ACTIVATION';

export interface MFAccount {
  client_code: string;
  holder_name: string;
  pan: string;
  status: 'UCC_SUBMITTING' | 'UCC_UNKNOWN' | 'UCC_FAILED' | 'REGISTERED' | 'ACTIVE';
  status_remark: string | null;
  fatca_status: string;
  consent_status: string;
  paperless_flag: 'P' | 'Z';
  holding_nature: string;
  client_type: 'D' | 'P';
  activated_at: string | null;
}
export interface MFJourney {
  account: MFAccount | null;
  terms?: Terms;
  ready_to_invest: boolean;
  next_step: { key: StepKey; action: string } | null;
  steps: { key: StepKey; state: StepState; action: string }[];
}
export interface MFKycResult {
  pan: string;
  kyc_status: string | null;
  remark: string | null;
}
export interface MFBank {
  id: number;
  account_type: string;
  account_no: string;
  ifsc: string;
  is_default: boolean;
  status: string;
}
export type PurchaseRules = {
  min_new: number | null;
  min_additional: number | null;
  max_additional: number | null;
  multiple: number | null;
  cutoff: string | null;
};
export interface MFScheme {
  scheme_code: string;
  scheme_name: string;
  isin: string | null;
  amc_code: string | null;
  scheme_type: string | null;
  purchase_allowed: string | null;
  redemption_allowed: string | null;
  min_purchase_amount: string | null;
}
export interface MFOrder {
  id: number;
  order_type: 'PURCHASE' | 'REDEMPTION' | 'SWITCH';
  status: string;
  order_id: string | null;
  scheme_code: string;
  to_scheme_code: string | null;
  amount: string | null;
  units: string | null;
  all_units: boolean;
  folio_no: string | null;
  payment_status: string;
  nse_order_status: string | null;
  remark: string | null;
  allotted_nav: string | null;
  allotted_units: string | null;
  allotted_amount: string | null;
  created_at: string | null;
}
export interface MFPayment {
  id: number;
  payment_mode: PaymentMode;
  order_ids: number[];
  amount: string;
  status: string;
  payment_url: string | null;
  basket_id: string | null;
  remark: string | null;
}
export interface MFMandate {
  id: number;
  mandate_id: string | null;
  bank_id: number;
  mandate_type: 'E' | 'X';
  amount: string;
  start_date: string;
  end_date: string;
  status: string;
  nse_status: string | null;
  umrn: string | null;
  remark: string | null;
}
export interface MFPlan {
  id: number;
  plan_type: 'SIP' | 'XSIP' | 'STP' | 'SWP';
  status: string;
  registration_no: string | null;
  scheme_code: string;
  to_scheme_code: string | null;
  amount: string | null;
  units: string | null;
  frequency: string;
  start_date: string;
  end_date: string | null;
  installments: number | null;
  nse_status: string | null;
  remark: string | null;
}
export type PaymentMode = 'UPI' | 'NETBANKING' | 'MANDATE' | 'NEFT' | 'CHEQUE';
export type MFCreateResult<T> = { data: T; pending: boolean; replayed: boolean };

// ── Calls ───────────────────────────────────────────────────────────
async function call<T>(
  run: () => Promise<{ data: { success?: boolean; data?: T; message?: string; code?: string } }>,
  fallback: string,
): Promise<T> {
  try {
    const res = await run();
    if (res.data?.success === false)
      throw new MFApiError(0, res.data?.code ?? null, res.data?.message || fallback);
    return res.data.data as T;
  } catch (error) {
    throw toMFError(error, fallback);
  }
}

/** Idempotent create: 201 accepted, 200 repeat, 202 outcome unknown (refresh, never resubmit with a new key). */
async function create<T>(
  path: string,
  body: unknown,
  key: string,
  fallback: string,
): Promise<MFCreateResult<T>> {
  try {
    const res = await api.post(`${BASE}${path}`, body, {
      headers: { 'Idempotency-Key': key },
      validateStatus: s => (s >= 200 && s < 300) || s === 202,
    });
    if (res.data?.success === false)
      throw new MFApiError(res.status, res.data?.code ?? null, res.data?.message || fallback);
    return {
      data: res.data.data as T,
      pending: res.status === 202 || res.data?.pending === true,
      replayed: res.status === 200,
    };
  } catch (error) {
    throw toMFError(error, fallback);
  }
}

/** A fresh key per user action; reuse it only when retrying that same action. */
export const newIdempotencyKey = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}${Math.random()
    .toString(36)
    .slice(2, 8)}`.slice(0, 40);

export const getJourney = () =>
  call<MFJourney>(() => api.get(`${BASE}/journey`), 'Unable to load your investment account.');
export const checkKyc = (pan: string) =>
  call<MFKycResult>(() => api.post(`${BASE}/onboarding/kyc/status`, { pan }), 'Unable to check KYC.');
export const registerKyc = (body: { amc_code: string; pan: string; mobile: string; email: string }) =>
  call<{ link: string; message: string | null }>(
    () => api.post(`${BASE}/onboarding/kyc/register`, body),
    'Unable to start KYC.',
  );
export const registerAccount = (body: Record<string, unknown>) =>
  call<MFAccount>(() => api.post(`${BASE}/onboarding/ucc`, body), 'Unable to register your account.');
export const modifyAccount = (body: Record<string, unknown>) =>
  call<MFAccount>(() => api.post(`${BASE}/onboarding/ucc/modify`, body), 'Unable to update your account.');
export const reconcileAccount = () =>
  call<MFAccount>(() => api.post(`${BASE}/onboarding/ucc/reconcile`), 'Unable to check registration.');
export const submitFatca = (body: Record<string, unknown>) =>
  call<unknown>(() => api.post(`${BASE}/onboarding/fatca`, body), 'Unable to submit FATCA.');
export const submitConsent = () =>
  call<unknown>(() => api.post(`${BASE}/onboarding/consent`, { consent: true }), 'Unable to record consent.');
export const uploadAof = (file_extension: string, file_data: string) =>
  call<unknown>(
    () => api.post(`${BASE}/onboarding/aof`, { file_extension, file_data }),
    'Unable to upload the form.',
  );
export const refreshAccount = () =>
  call<MFAccount & { nse: { remediation: string | null } | null }>(
    () => api.post(`${BASE}/onboarding/refresh`),
    'Unable to refresh status.',
  );
export const getAuthLink = (body: {
  target: 'ACCOUNT' | 'ORDER' | 'PLAN' | 'MANDATE';
  id?: number;
  action?: string;
  resend?: boolean;
}) =>
  call<{ first_holder_link?: string; resent?: boolean }>(
    () => api.post(`${BASE}/links`, body),
    'Unable to get the authorisation link.',
  );

export const listBanks = () =>
  call<MFBank[]>(() => api.get(`${BASE}/banks`), 'Unable to load bank accounts.');
export const addBank = (body: {
  account_type: string;
  account_no: string;
  ifsc: string;
  is_default?: 'Y' | 'N';
}) => call<MFBank>(() => api.post(`${BASE}/banks`, body), 'Unable to add the bank account.');
export const removeBank = (id: number) =>
  call<unknown>(() => api.delete(`${BASE}/banks/${id}`), 'Unable to remove the bank account.');

export const searchSchemes = (params: {
  search?: string;
  amc_code?: string;
  limit?: number;
  offset?: number;
}) => call<MFScheme[]>(() => api.get(`${BASE}/schemes`, { params }), 'Unable to load funds.');

export const purchase = (
  body: {
    scheme_code: string;
    amount: string;
    buy_sell_type?: 'FRESH' | 'ADDITIONAL';
    folio_no?: string;
    mandate_id?: number;
  },
  key: string,
) => create<MFOrder>('/orders/purchase', body, key, 'Unable to place the order.');
export const redeem = (
  body: {
    scheme_code: string;
    folio_no?: string;
    amount?: string;
    units?: string;
    all_units?: 'Y';
    bank_id?: number;
  },
  key: string,
) => create<MFOrder>('/orders/redeem', body, key, 'Unable to place the redemption.');
export const listOrders = () => call<MFOrder[]>(() => api.get(`${BASE}/orders`), 'Unable to load orders.');
export const getOrder = (id: number) =>
  call<MFOrder>(() => api.get(`${BASE}/orders/${id}`), 'Unable to load the order.');
export const refreshOrder = (id: number) =>
  call<MFOrder>(() => api.post(`${BASE}/orders/${id}/refresh`), 'Unable to refresh the order.');
export const cancelOrder = (id: number) =>
  call<MFOrder>(() => api.post(`${BASE}/orders/${id}/cancel`, {}), 'Unable to cancel the order.');

export const createPayment = (
  body: {
    payment_mode: PaymentMode;
    order_ids: number[];
    bank_id?: number;
    vpa?: string;
    mandate_id?: number;
    utr_no?: string;
  },
  key: string,
) => create<MFPayment>('/payments', body, key, 'Unable to start the payment.');
export const getPayment = (id: number) =>
  call<MFPayment>(() => api.get(`${BASE}/payments/${id}`), 'Unable to load the payment.');

export const listMandates = () =>
  call<MFMandate[]>(() => api.get(`${BASE}/mandates`), 'Unable to load mandates.');
export const createMandate = (
  body: { bank_id: number; mandate_type: 'E' | 'X'; amount: string; start_date: string; end_date: string },
  key: string,
) => create<MFMandate>('/mandates', body, key, 'Unable to create the mandate.');
export const refreshMandate = (id: number) =>
  call<MFMandate>(() => api.post(`${BASE}/mandates/${id}/refresh`), 'Unable to refresh the mandate.');

export const listPlans = () => call<MFPlan[]>(() => api.get(`${BASE}/plans`), 'Unable to load SIPs.');
export const createSip = (body: Record<string, unknown>, key: string) =>
  create<MFPlan>('/plans/sip', body, key, 'Unable to register the SIP.');
export const createXsip = (body: Record<string, unknown>, key: string) =>
  create<MFPlan>('/plans/xsip', body, key, 'Unable to register the SIP.');
export const refreshPlan = (id: number) =>
  call<MFPlan>(() => api.post(`${BASE}/plans/${id}/refresh`), 'Unable to refresh the SIP.');
export const cancelPlan = (id: number, body: { reason_code: string; remarks?: string }) =>
  call<MFPlan>(() => api.post(`${BASE}/plans/${id}/cancel`, body), 'Unable to cancel the SIP.');

interface Terms {
  required: boolean;
  accepted: boolean;
  version: string;
  url: string | null;
}
export interface Fund {
  scheme_class?: string; fund_house?: string|null;
  scheme_code: string;
  name: string;
  category: string;
  option: string;
  plan: string;
  nav: number | null;
  nav_date: string | null;
  purchase_allowed: boolean;
  min_purchase_amount: number | null;
  returns: Record<string, number | null>;
}
interface Holding {
  scheme_code: string;
  scheme_name: string;
  folio_no: string | null;
  units: number;
  invested: number;
  current_value: number;
  gain: number;
  gain_percent: number | null;
  needs_review: boolean;
  nav_source: string;
}
interface Activity {
  type: 'ORDER' | 'MANDATE' | 'PLAN' | 'PAYMENT';
  at: string;
  id: number;
  title: string;
  subtitle: string | null;
  detail: string;
  amount: number | null;
  status_group: string;
}
type Master = { label: string; options: { code: string; label: string }[] };
function read<T>(path: string, params?: object) {
  return call<T>(() => api.get(BASE + path, { params }), 'Unable to load mutual fund data.');
}
export const getMasters = () =>
  read<{ ready_for_launch: boolean; groups: Record<string, Master> }>('/masters');
export const acceptTerms = (version: string) =>
  call(() => api.post(BASE + '/terms/accept', { version }), 'Unable to accept terms.');
export const getFunds = (search: string, sort: string, offset: number, category?: string, asset?: string) =>
  read<{ funds: Fund[]; total: number }>('/funds', {
    category,
    class: asset,
    search: search || undefined,
    sort,
    limit: 15,
    offset,
  });
export const getWatchlist = () => read<Fund[]>('/watchlist');
export const saveFund = (code: string, saved: boolean) =>
  call(
    () =>
      saved
        ? api.delete(BASE + '/watchlist/' + encodeURIComponent(code))
        : api.post(BASE + '/watchlist', { scheme_code: code }),
    'Unable to update watchlist.',
  );
export const getFund = (code: string) =>
  read<
    Fund & {
      sip: { frequency: string; min_amount: number | null }[];
      rules: { purchase: PurchaseRules };
    }
  >('/funds/' + encodeURIComponent(code));
export const getNav = (code: string, range: string) =>
  read<{ points: { date: string; nav: number }[] }>('/schemes/' + encodeURIComponent(code) + '/nav', {
    range,
  });
export const getPortfolio = () =>
  read<{
    holdings: Holding[];
    notes: unknown[];
    totals: Pick<Holding, 'invested' | 'current_value' | 'gain' | 'gain_percent'>;
  }>('/portfolio');
export const getActivity = (before?: string) =>
  read<{ events: Activity[]; next_before: string | null }>('/activity', { before, limit: 30 });

export const getDue = () =>
  read<{
    counts: { total: number };
    actions: {
      type: string;
      priority: number;
      title: string;
      message: string;
      reference_id: number;
      action: { label: string; url?: string };
    }[];
    sips: {
      plan_id: number;
      scheme_name: string;
      amount: string;
      due_date: string;
      warning: string | null;
    }[];
    mandates_expiring: { mandate_id: number; amount: string; end_date: string }[];
  }>('/due');
type Shelf = { key: string; title: string; ranked_by?: string; funds: (Fund & { reason?: string })[] };
export const getRecommended = () => read<{ shelves: Shelf[]; disclaimer: string }>('/recommended');
export const getCollections = () => read<Shelf[]>('/funds/collections');
export const getCategories = () =>
  read<{ scheme_class: string; categories: { category: string }[] }[]>('/funds/categories');
export const compareFunds = (codes: string[]) => read<Fund[]>('/funds/compare', { codes: codes.join(',') });
export const marketStatus = (scheme_code: string) =>
  read<{
    available: boolean;
    purchase?: { cutoff: string; processed_on: string };
    redemption?: { expected_payout_date: string };
  }>('/market/status', { scheme_code });
export const portfolioHistory = () =>
  read<{ points: { date: string; invested: number; value: number }[]; note: string }>('/portfolio/history', {
    range: '1Y',
  });
export type StatementKind = 'transactions' | 'holdings' | 'gains';
export const statement = (kind: StatementKind) =>
  read<{ note: string; warnings?: unknown[]; rows: Record<string, string | number | null>[] }>(
    '/statements/' + kind,
  );
export const changePlan = (id: number, action: 'pause' | 'modify', body: Record<string, string>) =>
  call<MFPlan>(() => api.post(BASE + '/plans/' + id + '/' + action, body), 'Unable to update SIP.');
export const switchFund = (
  body: { from_scheme_code: string; to_scheme_code: string; folio_no: string; units: string },
  key: string,
) => create<MFOrder>('/orders/switch', body, key, 'Unable to switch funds.');

export const topUpPlan = (
  id: number,
  body: { topup_amount: string; start_date: string; end_date: string },
  key: string,
) => create<MFPlan>('/plans/' + id + '/topup', body, key, 'Unable to submit top-up.');
