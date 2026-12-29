import { Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

export type ApiEnvironment = 'local' | 'live';

/**
 * Release builds always use the live API. Debug builds use the local API
 * unless DEBUG_API_ENVIRONMENT_OVERRIDE says otherwise; the override can never
 * reach a release build.
 */
export const resolveApiEnvironment = (
  isDevBuild: boolean,
  debugOverride: ApiEnvironment | null,
): ApiEnvironment => (isDevBuild ? debugOverride ?? 'local' : 'live');

// Debug builds only. Leave null for the local API; set 'live' to point a
// debug build at production while testing.
const DEBUG_API_ENVIRONMENT_OVERRIDE: ApiEnvironment | null = 'live';
// const DEBUG_API_ENVIRONMENT_OVERRIDE: ApiEnvironment | null = null;

export const API_ENVIRONMENT: ApiEnvironment =
  resolveApiEnvironment(__DEV__, DEBUG_API_ENVIRONMENT_OVERRIDE);
export const LOCAL_API_PORT = 5000;

const isLocalEnvironment = (environment: ApiEnvironment) => environment === 'local';
const IS_LOCAL_ENVIRONMENT = isLocalEnvironment(API_ENVIRONMENT);

// The ONLY place to edit when your dev machine's LAN IP changes (DHCP
// renewal, new Wi-Fi network, etc). Run `ipconfig` (Windows) / `ifconfig`
// (Mac/Linux) to find it — physical devices need this because 'localhost'
// on-device points back at the device itself, not your PC.
export const LOCAL_API_HOST = '192.168.1.213';

// Debug + local API only (release builds never resolve a local host).
// Physical Android devices use `adb reverse tcp:5000 tcp:5000`.
// Set this to false for a device on the same LAN without USB forwarding.
export const USE_ADB_REVERSE_FOR_ANDROID_PHYSICAL = true;

// Resolve the right local host per target automatically:
// - Android emulator: 10.0.2.2 is the AVD's alias for the host machine.
// - iOS simulator: shares the host's network namespace, so localhost works.
// - Physical device (either OS): must hit the dev machine's real LAN IP.
const resolveLocalHost = (): string => {
  const isEmulator = DeviceInfo.isEmulatorSync();

  if (Platform.OS === 'android') {
    if (isEmulator) {
      return '10.0.2.2';
    }

    return USE_ADB_REVERSE_FOR_ANDROID_PHYSICAL ? '127.0.0.1' : LOCAL_API_HOST;
  }

  if (Platform.OS === 'ios') {
    return isEmulator ? 'localhost' : LOCAL_API_HOST;
  }

  return LOCAL_API_HOST;
};

export const LOCAL_SERVER_HOST = IS_LOCAL_ENVIRONMENT ? resolveLocalHost() : '';
const LOCAL_SERVER_URL = IS_LOCAL_ENVIRONMENT
  ? `http://${LOCAL_SERVER_HOST}:${LOCAL_API_PORT}`
  : '';

const LIVE_SERVER_URL = 'https://rewardplanners.com';
const LIVE_IMAGE_CDN_URL = 'https://cdn.rewardplanners.com';
/** The production API base every release build uses. */
export const LIVE_API_BASE_URL = `${LIVE_SERVER_URL}/api/crm`;

export const SERVER_URL = IS_LOCAL_ENVIRONMENT ? LOCAL_SERVER_URL : LIVE_SERVER_URL;
export const CHAT_SERVER_URL = SERVER_URL;
export const IMAGE_CDN_URL = IS_LOCAL_ENVIRONMENT ? SERVER_URL : LIVE_IMAGE_CDN_URL;

// Live traffic uses the reverse-proxy prefix; the local Express server does not.
export const API_BASE_URL =
  IS_LOCAL_ENVIRONMENT ? SERVER_URL : LIVE_API_BASE_URL;
// The employee Offers page belongs to the CRM web app. Locally that is its Vite
// dev server (`adb reverse tcp:5173 tcp:5173` on a physical Android device).
const LOCAL_CRM_WEB_PORT = 5173;
export const OFFERS_WEB_URL = `${
  IS_LOCAL_ENVIRONMENT ? `http://${LOCAL_SERVER_HOST}:${LOCAL_CRM_WEB_PORT}` : LIVE_SERVER_URL
}/crm/employee-offers`;
export const CHAT_API_BASE_URL = API_BASE_URL;
// Routed through the same /api/crm proxy as the REST API; the proxy must forward WebSocket upgrades.
export const CHAT_SOCKET_URL = `${API_BASE_URL.replace(/^http/, 'ws')}/ws/chat`;
export const API_V1_URL = `${API_BASE_URL}/v1`;
export const API_V1_URL_WITH_SLASH = `${API_V1_URL}/`;
export const UPLOADS_URL = IS_LOCAL_ENVIRONMENT
  ? `${SERVER_URL}/uploads/`
  : `${IMAGE_CDN_URL}/public/`;

const LOCAL_BACKEND_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  LOCAL_API_HOST,
]);

if (__DEV__) {
  console.log(`[API] Environment: ${API_ENVIRONMENT}`);
  console.log(`[API] Platform: ${Platform.OS} (${DeviceInfo.isEmulatorSync() ? 'emulator/simulator' : 'physical device'})`);
  console.log(`[API] Local host: ${LOCAL_SERVER_HOST || '(not used)'}`);
  console.log(`[API] Local port: ${IS_LOCAL_ENVIRONMENT ? LOCAL_API_PORT : '(not used)'}`);
  console.log(`[API] Base URL: ${API_BASE_URL}`);
}

export const normalizeLocalCmsImageUrl = (
  imageUrl: string | null | undefined,
): string | null => {
  if (!imageUrl || typeof imageUrl !== 'string') {
    return null;
  }

  const trimmed = imageUrl.trim();

  if (!trimmed) {
    return null;
  }

  const stripImageTrailingSlash = (value: string) =>
    value.replace(/(\.(?:png|jpe?g|webp|gif|svg|avif))\/(?=([?#]|$))/i, '$1');

  const normalizeUploadsPath = (path: string) =>
    stripImageTrailingSlash(
      path
        .replace(/^\/api\/crm\/uploads\//i, '/uploads/')
        .replace(/^\/uploads\//i, IS_LOCAL_ENVIRONMENT ? '/uploads/' : '/public/'),
    );

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const isLocalBackendHost = LOCAL_BACKEND_HOSTS.has(url.hostname);
      const isLocalCmsPort =
        url.port === String(LOCAL_API_PORT) ||
        (!url.port && url.protocol === 'http:');

      if (IS_LOCAL_ENVIRONMENT && isLocalBackendHost && isLocalCmsPort) {
        // RN's built-in URL polyfill force-appends a trailing "/" to
        // .pathname for any URL with no query/hash, corrupting file paths
        // (e.g. "...jpg" -> "...jpg/"). Slice the path off the original
        // string instead of trusting url.pathname/search/hash.
        const originMatch = trimmed.match(/^https?:\/\/[^/]+/i);
        const pathAndQuery = originMatch ? trimmed.slice(originMatch[0].length) : '';
        return encodeURI(`${SERVER_URL}${pathAndQuery}`);
      }

      const isRewardPlannersHost =
        url.hostname === 'rewardplanners.com' ||
        url.hostname.endsWith('.rewardplanners.com');
      const normalizedProtocol = isRewardPlannersHost ? 'https:' : url.protocol;
      const normalizedPath = normalizeUploadsPath(url.pathname);
      const origin =
        isRewardPlannersHost &&
        (normalizedPath.startsWith('/uploads/') || normalizedPath.startsWith('/public/'))
          ? IMAGE_CDN_URL
          : `${normalizedProtocol}//${url.host}`;

      return encodeURI(
        `${origin}${normalizedPath}${url.search}${url.hash}`,
      );
    } catch {
      return encodeURI(stripImageTrailingSlash(trimmed));
    }
  }

  if (/^\/?api\/crm\/uploads\//i.test(trimmed)) {
    return encodeURI(
      `${UPLOADS_URL}${stripImageTrailingSlash(trimmed).replace(/^\/?api\/crm\/uploads\//i, '')}`,
    );
  }

  if (/^\/?uploads\//i.test(trimmed)) {
    return encodeURI(
      `${UPLOADS_URL}${stripImageTrailingSlash(trimmed).replace(/^\/?uploads\//i, '')}`,
    );
  }

  return encodeURI(stripImageTrailingSlash(trimmed));
};
