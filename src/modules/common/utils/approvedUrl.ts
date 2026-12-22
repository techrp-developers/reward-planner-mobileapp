// The app's approved-host policy for URLs that come from server data
// (notification media, Service Home external links). Keep this list in step
// with the backend's SERVICE_HOME_ALLOWED_URL_HOSTS.
export const APPROVED_URL_HOSTS = ['rewardplanners.com'];

const URL_PATTERN = /^(https?):\/\/([^/:?#]+)(:\d+)?([/?#].*)?$/i;

export const isApprovedHost = (hostname: string) => {
  const host = hostname.toLowerCase();
  return APPROVED_URL_HOSTS.some(allowed => host === allowed || host.endsWith(`.${allowed}`));
};

/** https on the default port, an approved host, no whitespace or backslashes, ≤ 2048 chars. */
export function isApprovedHttpsUrl(value: unknown): value is string {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw || raw.length > 2048 || /[\s\\]/u.test(raw)) return false;
  const match = URL_PATTERN.exec(raw);
  if (!match) return false;
  const [, protocol, host, port] = match;
  return protocol.toLowerCase() === 'https' && isApprovedHost(host) && (!port || port === ':443');
}
