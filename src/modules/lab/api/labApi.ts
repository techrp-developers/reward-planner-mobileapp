import { api } from '../../common/auth/api/axios';
import { getAuthHeaders } from '../../common/auth/api/AuthAPI';
import {
  getActiveAuthUserId,
  subscribeActiveAuthUserId,
} from '../../common/auth/utils/activeUserId';

export type LabWidgetType = 'lab' | 'gym';

export interface LabWidgetConfig {
  baseUrl: string;
  embedScriptUrl: string;
  consoleBaseUrl: string;
  defaultConfigId: number | null;
  gymConfigId: number | null;
  isConfigured: boolean;
  isGymConfigured: boolean;
}

export interface LabPolicyInput {
  planId: string;
  policyStartDate: string;
  policyEndDate: string;
}

export interface LabDependentInput {
  name: string;
  mobile?: string;
  uniqueId?: string;
  dateOfBirth?: string;
  email?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  policies?: LabPolicyInput[];
}

export interface LabMemberInput {
  name?: string;
  mobile?: string;
  dateOfBirth?: string;
  email?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  policies?: LabPolicyInput[];
  dependents?: LabDependentInput[];
}

export interface CreateLabWidgetTokenPayload {
  widgetType?: LabWidgetType;
  configId?: number;
  addressId?: number;
  flags?: string[];
  expiresInSeconds?: number;
  otpOnly?: boolean;
  requirePreVerified?: boolean;
  memberUniqueIds?: string[];
  member?: LabMemberInput;
}

export interface LabWidgetTokenSession {
  ok: boolean;
  token: string;
  launchUrl: string;
  baseUrl: string;
  embedScriptUrl: string;
  expiresAt: number | null;
  summary: {
    configId: number;
    flags: string[];
    singleUse: boolean;
    member: 'pre-verified' | 'none' | string;
  } | null;
  warnings: string[];
  member: {
    uniqueId: string;
    mode: 'member' | 'memberUniqueIds' | 'otp' | string;
  };
}

export class LabApiError extends Error {
  statusCode?: number;
  code?: string;
  missingUniqueIds?: string[];

  constructor(
    message: string,
    options?: {
      statusCode?: number;
      code?: string;
      missingUniqueIds?: string[];
    },
  ) {
    super(message);
    this.name = 'LabApiError';
    this.statusCode = options?.statusCode;
    this.code = options?.code;
    this.missingUniqueIds = options?.missingUniqueIds;
  }
}

function decodeBufferPayload(raw: unknown): Record<string, any> | null {
  if (!raw || typeof raw !== 'object') return null;

  if (raw instanceof ArrayBuffer || ArrayBuffer.isView(raw)) {
    try {
      const view =
        raw instanceof ArrayBuffer
          ? new Uint8Array(raw)
          : new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
      let text = '';
      for (let i = 0; i < view.length; i += 1) {
        text += String.fromCharCode(view[i]);
      }
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  return raw as Record<string, any>;
}

export function normalizeLabApiError(
  error: any,
  fallbackMessage: string,
): LabApiError {
  if (error instanceof LabApiError) return error;

  const statusCode = error?.response?.status;
  const decoded = decodeBufferPayload(error?.response?.data);
  const message =
    decoded?.message ||
    decoded?.error ||
    error?.message ||
    fallbackMessage;

  return new LabApiError(String(message), {
    statusCode,
    code: decoded?.code,
    missingUniqueIds: Array.isArray(decoded?.missingUniqueIds)
      ? decoded.missingUniqueIds
      : undefined,
  });
}

async function requireAuthHeaders() {
  const headers = await getAuthHeaders();
  if (!headers.Authorization) {
    throw new LabApiError('Please sign in to open Lab Diagnostics.', {
      statusCode: 401,
      code: 'AUTH_REQUIRED',
    });
  }
  return headers;
}

const LAB_SESSION_CACHE_TTL_MS = 15 * 60 * 1000;
const LAB_SESSION_EXPIRY_BUFFER_MS = 2 * 60 * 1000;

interface CachedLabSession {
  session: LabWidgetTokenSession;
  cachedAt: number;
}

export interface CreateLabWidgetTokenOptions {
  forceRefresh?: boolean;
}

const labSessionCache = new Map<string, CachedLabSession>();
const labSessionInFlight = new Map<string, Promise<LabWidgetTokenSession>>();
let lastActiveUserScope: number | string | null = getActiveAuthUserId();
let subscribedToAuthUser = false;

export function clearLabWidgetSessionCache(): void {
  labSessionCache.clear();
  labSessionInFlight.clear();
}

function ensureAuthUserCacheBinding(): void {
  if (!subscribedToAuthUser && typeof subscribeActiveAuthUserId === 'function') {
    subscribedToAuthUser = true;
    subscribeActiveAuthUserId(() => {
      clearLabWidgetSessionCache();
      lastActiveUserScope = getActiveAuthUserId();
    });
  }
  const currentScope = getActiveAuthUserId();
  if (currentScope !== lastActiveUserScope) {
    clearLabWidgetSessionCache();
    lastActiveUserScope = currentScope;
  }
}

function canonicalizeValue(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? '';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeValue(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalizeValue(v)}`).join(',')}}`;
}

function buildSessionCacheKey(
  authHeader: string,
  payload: CreateLabWidgetTokenPayload,
): string {
  return `${authHeader}::${String(getActiveAuthUserId() ?? '')}::${canonicalizeValue(payload)}`;
}

function isCachedSessionValid(entry: CachedLabSession): boolean {
  if (!entry?.session?.launchUrl || entry.session.summary?.singleUse === true) {
    return false;
  }
  const now = Date.now();
  if (now - entry.cachedAt >= LAB_SESSION_CACHE_TTL_MS) {
    return false;
  }
  if (
    typeof entry.session.expiresAt === 'number' &&
    entry.session.expiresAt - now <= LAB_SESSION_EXPIRY_BUFFER_MS
  ) {
    return false;
  }
  return true;
}

/**
 * Fetches non-secret LabStack widget configuration from the Reward Planners backend.
 */
export async function getLabWidgetConfig(): Promise<LabWidgetConfig> {
  try {
    const headers = await requireAuthHeaders();
    const res = await api.get('/v1/labstack/widget-config', { headers });
    const data = res?.data?.data || res?.data || {};
    return {
      baseUrl: data.baseUrl,
      embedScriptUrl: data.embedScriptUrl,
      consoleBaseUrl: data.consoleBaseUrl,
      defaultConfigId: data.defaultConfigId ?? null,
      gymConfigId: data.gymConfigId ?? null,
      isConfigured: Boolean(data.isConfigured),
      isGymConfigured: Boolean(data.isGymConfigured),
    };
  } catch (error) {
    throw normalizeLabApiError(error, 'Failed to load lab widget configuration.');
  }
}

/**
 * Requests a short-lived encrypted launch token and WebView launchUrl from the backend.
 * Reuses a valid cached session and deduplicates concurrent requests unless forceRefresh is set.
 */
export async function createLabWidgetToken(
  payload: CreateLabWidgetTokenPayload = {},
  options: CreateLabWidgetTokenOptions = {},
): Promise<LabWidgetTokenSession> {
  ensureAuthUserCacheBinding();
  try {
    const headers = await requireAuthHeaders();
    const canUseCache = !options.forceRefresh && payload.otpOnly !== true;
    const cacheKey = buildSessionCacheKey(headers.Authorization, payload);

    if (canUseCache) {
      const cached = labSessionCache.get(cacheKey);
      if (cached && isCachedSessionValid(cached)) {
        return cached.session;
      }
      if (cached) {
        labSessionCache.delete(cacheKey);
      }

      const existingRequest = labSessionInFlight.get(cacheKey);
      if (existingRequest) {
        return await existingRequest;
      }
    }

    const requestPromise = (async () => {
      const res = await api.post('/v1/labstack/widget-token', payload, { headers });
      const session = (res?.data?.data || res?.data) as LabWidgetTokenSession;
      if (!session?.token || !session?.launchUrl) {
        throw new LabApiError('Server did not return a valid LabStack launch session.');
      }
      if (canUseCache && session.summary?.singleUse !== true) {
        labSessionCache.set(cacheKey, {
          session,
          cachedAt: Date.now(),
        });
      }
      return session;
    })();

    if (canUseCache) {
      labSessionInFlight.set(cacheKey, requestPromise);
    }

    try {
      return await requestPromise;
    } finally {
      if (canUseCache) {
        labSessionInFlight.delete(cacheKey);
      }
    }
  } catch (error) {
    throw normalizeLabApiError(
      error,
      'Unable to launch LabStack booking widget right now.',
    );
  }
}

/**
 * Silently warms the default LabStack widget session in the background while the user
 * browses Explore so opening Labs does not block waiting for token generation.
 */
export async function prefetchLabWidgetSession(
  payload: CreateLabWidgetTokenPayload = {},
): Promise<void> {
  try {
    const headers = await getAuthHeaders();
    if (!headers?.Authorization) return;
    await createLabWidgetToken(payload);
  } catch {
    // Background warmup must never surface errors or disturb browsing.
  }
}
