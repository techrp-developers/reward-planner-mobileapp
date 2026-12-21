import { api } from '../../common/auth/api/axios';
import { getAuthHeaders } from '../../common/auth/api/AuthAPI';

export interface LabWidgetConfig {
  baseUrl: string;
  embedScriptUrl: string;
  consoleBaseUrl: string;
  defaultConfigId: number | null;
  isConfigured: boolean;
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
      isConfigured: Boolean(data.isConfigured),
    };
  } catch (error) {
    throw normalizeLabApiError(error, 'Failed to load lab widget configuration.');
  }
}

/**
 * Requests a short-lived encrypted launch token and WebView launchUrl from the backend.
 */
export async function createLabWidgetToken(
  payload: CreateLabWidgetTokenPayload = {},
): Promise<LabWidgetTokenSession> {
  try {
    const headers = await requireAuthHeaders();
    const res = await api.post('/v1/labstack/widget-token', payload, { headers });
    const session = (res?.data?.data || res?.data) as LabWidgetTokenSession;
    if (!session?.token || !session?.launchUrl) {
      throw new LabApiError('Server did not return a valid LabStack launch session.');
    }
    return session;
  } catch (error) {
    throw normalizeLabApiError(
      error,
      'Unable to launch LabStack booking widget right now.',
    );
  }
}
