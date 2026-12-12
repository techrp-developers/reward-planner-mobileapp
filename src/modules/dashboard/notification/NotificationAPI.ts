import axios from "axios";

import api from "../../common/auth/api/axios";
import { getAuthHeaders, clearAuthToken } from "../../common/auth/api/AuthAPI";
import { BASE_API_URL } from "../../services/api/api";

export type NotificationItem = {
  notification_id: number;
  module: string;
  type: string;
  title: string;
  message: string;
  icon: string | null;
  reference_type: string | null;
  reference_id: string | null;
  action_url: string | null;
  metadata: Record<string, unknown> | string | null;
  image_url?: string | null;
  imageUrl?: string | null;
  destination_type?: string;
  destination_id?: number | string;
  campaign_id?: number | string;
  content_id?: number | string;
  priority: "low" | "normal" | "high" | string;
  is_read: number | boolean;
  created_at: string;
  // Notification Center tab, set by the backend (absent on older backends).
  inbox_category?: InboxCategory;
};

export type InboxCategory = "offers" | "orders" | "rewards" | "activity";
export type InboxTab = "all" | InboxCategory;
export const INBOX_TABS: InboxTab[] = ["all", "offers", "orders", "rewards", "activity"];

export type NotificationResponse = {
  success: boolean;
  data: NotificationItem[];
  message?: string;
};

export type NotificationBadgeResponse = {
  success: boolean;
  count: number;
  // Unread per tab; only when requested with byCategory and the backend supports it.
  byCategory?: Partial<Record<InboxCategory, number>>;
  message?: string;
};

export const NOTIFICATION_PAGE_SIZE = 20;

export const getMyNotifications = async (
  page: { limit?: number; beforeId?: number; category?: InboxTab } = {},
): Promise<NotificationResponse> => {
  try {
    const headers = await getAuthHeaders();

    const res = await axios.get(`${BASE_API_URL}/notification/my-notification`, {
      headers,
      params: {
        limit: page.limit ?? NOTIFICATION_PAGE_SIZE,
        ...(page.beforeId ? { before_id: page.beforeId } : {}),
        ...(page.category && page.category !== "all" ? { category: page.category } : {}),
      },
    });

    return {
      success: Boolean(res.data?.success),
      data: Array.isArray(res.data?.data) ? res.data.data : [],
      message: res.data?.message,
    };
  } catch (error: any) {
    if (Number(error?.response?.status) === 401) {
      await clearAuthToken();
    }

    console.error("Get Notifications Error:", error?.response || error);
    throw error?.response?.data || error;
  }
};

// Used directly as a React Query queryFn (navbar/header bell), which passes
// its own context argument, so it takes no options: the plain, cheaper count.
export const getNotificationBadge = (): Promise<NotificationBadgeResponse> => fetchNotificationBadge(false);

// Inbox screen: also unread counts per Notification Center tab.
export const getNotificationBadgeByCategory = (): Promise<NotificationBadgeResponse> => fetchNotificationBadge(true);

const fetchNotificationBadge = async (byCategory: boolean): Promise<NotificationBadgeResponse> => {
  try {
    const headers = await getAuthHeaders();

    const res = await axios.get(`${BASE_API_URL}/notification/notification-badge`, {
      headers,
      ...(byCategory ? { params: { by_category: 1 } } : {}),
    });

    const counts = res.data?.by_category && typeof res.data.by_category === "object"
      ? Object.fromEntries(Object.entries(res.data.by_category).map(([key, value]) => [key, Number(value) || 0]))
      : undefined;
    return {
      success: Boolean(res.data?.success),
      count: Number(res.data?.count || 0),
      ...(counts ? { byCategory: counts } : {}),
      message: res.data?.message,
    };
  } catch (error: any) {
    if (Number(error?.response?.status) === 401) {
      await clearAuthToken();
    }

    console.error("Get Notification Badge Error:", error?.response || error);
    throw error?.response?.data || error;
  }
};

export const markNotificationAsRead = async (notificationId: number) => {
  try {
    const headers = await getAuthHeaders();

    const res = await axios.put(
      `${BASE_API_URL}/notification/read/${notificationId}`,
      {},
      { headers }
    );

    return res.data;
  } catch (error: any) {
    if (Number(error?.response?.status) === 401) {
      await clearAuthToken();
    }

    console.error("Mark Notification Read Error:", error?.response || error);
    throw error?.response?.data || error;
  }
};

export const markAllNotificationsAsRead = async () => {
  try {
    const headers = await getAuthHeaders();

    const res = await axios.put(
      `${BASE_API_URL}/notification/read-all`,
      {},
      { headers }
    );

    return res.data;
  } catch (error: any) {
    if (Number(error?.response?.status) === 401) {
      await clearAuthToken();
    }

    console.error("Mark All Notifications Read Error:", error?.response || error);
    throw error?.response?.data || error;
  }
};

export const deleteNotification = async (notificationId: number) => {
  try {
    const headers = await getAuthHeaders();

    const res = await axios.delete(
      `${BASE_API_URL}/notification/${notificationId}`,
      { headers }
    );

    return res.data;
  } catch (error: any) {
    if (Number(error?.response?.status) === 401) {
      await clearAuthToken();
    }

    console.error("Delete Notification Error:", error?.response || error);
    throw error?.response?.data || error;
  }
};

export type NotificationOpenedPayload = {
  app_state: "foreground" | "background" | "terminated" | "inbox";
  outcome: "opened_target" | "fallback" | "login_required";
  destination_type?: string;
};

// Tap analytics only: callers fire and forget, never awaiting before navigation.
export const reportNotificationOpened = async (
  notificationId: number,
  payload: NotificationOpenedPayload,
) => {
  const res = await api.post(`/v1/notification/${notificationId}/opened`, payload);
  return res.data as { success: boolean; recorded?: boolean };
};

export type NotificationPreferences = {
  language: "en" | "hi" | "mr" | string;
  marketing_enabled: boolean;
  engagement_enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
  // false = backend defaults are being shown; that is NOT an opt-in.
  stored: boolean;
  // not_configured = the employee never chose; the boolean is what applies.
  // Older backends do not send these; they are derived from `stored`.
  marketing_state: ConsentState;
  engagement_state: ConsentState;
  // true = the server's default quiet hours are shown (none saved by the employee).
  quiet_hours_default: boolean;
};

export type ConsentState = "on" | "off" | "not_configured";

// Version of the consent wording shown next to the switches. Sent with every
// consent change and stored in the server's consent audit; bump it whenever
// the wording in notifications.json (consentDisclosure) changes.
export const CONSENT_DISCLOSURE_VERSION = "notif-consent-2026-12";

export type NotificationPreferencesUpdate = Partial<
  Pick<NotificationPreferences, "language" | "marketing_enabled" | "engagement_enabled">
> & {
  // The backend requires both quiet-hour bounds together.
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;
  consent_disclosure_version?: string;
};

const QUIET_HOUR_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// The backend requires quiet hours as a pair: both valid HH:MM, or both null.
// Returns the update to send, or null when the pair is invalid.
export const buildQuietHoursUpdate = (
  start: string | null,
  end: string | null,
): Pick<NotificationPreferencesUpdate, "quiet_hours_start" | "quiet_hours_end"> | null => {
  if (start === null && end === null) return { quiet_hours_start: null, quiet_hours_end: null };
  if (!start || !end || !QUIET_HOUR_PATTERN.test(start) || !QUIET_HOUR_PATTERN.test(end)) return null;
  if (start === end) return null;
  return { quiet_hours_start: start, quiet_hours_end: end };
};

// Backends may return TIME columns as HH:MM:SS; the UI and contract use HH:MM.
const toHourMinute = (value: unknown) =>
  typeof value === "string" && /^\d{2}:\d{2}/.test(value) ? value.slice(0, 5) : null;

const normalizePreferences = (data: any): NotificationPreferences => ({
  language: String(data?.language || "en"),
  // Anything other than an explicit true is treated as not consented.
  marketing_enabled: data?.marketing_enabled === true,
  engagement_enabled: data?.engagement_enabled === true,
  quiet_hours_start: toHourMinute(data?.quiet_hours_start),
  quiet_hours_end: toHourMinute(data?.quiet_hours_end),
  stored: data?.stored === true,
  marketing_state: consentState(data, "marketing"),
  engagement_state: consentState(data, "engagement"),
  quiet_hours_default: data?.quiet_hours_default === true,
});

function consentState(data: any, kind: "marketing" | "engagement"): ConsentState {
  const state = data?.[`${kind}_state`];
  if (state === "on" || state === "off" || state === "not_configured") return state;
  if (data?.stored !== true) return "not_configured";
  return data?.[`${kind}_enabled`] === true ? "on" : "off";
}

// A 2xx body that says success:false, or carries no preference object, is a
// rejection. Normalizing it would show both switches OFF (on load) or report a
// save as successful that the backend did not apply.
const unwrapPreferences = (body: any): NotificationPreferences => {
  const data = body?.data;
  if (body?.success === false || !data || typeof data !== "object" || Array.isArray(data)) {
    throw Object.assign(new Error(body?.message || "Notification preferences were not accepted"), {
      rejected: true,
    });
  }
  return normalizePreferences(data);
};

export const getNotificationPreferences = async (): Promise<NotificationPreferences> => {
  const res = await api.get("/v1/notification/preferences");
  return unwrapPreferences(res.data);
};

// Send only the fields the user explicitly changed.
export const updateNotificationPreferences = async (
  changes: NotificationPreferencesUpdate,
): Promise<NotificationPreferences> => {
  const res = await api.put("/v1/notification/preferences", changes);
  return unwrapPreferences(res.data);
};
