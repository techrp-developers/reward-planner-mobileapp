import { OFFERS_WEB_URL } from '../../config/apiConfig';

export const OFFERS_READY_MESSAGE = 'rp:offers-ready';

/** Exactly the first-party Offers page: same origin and path. */
export const isOffersPage = (url: unknown): boolean =>
  typeof url === 'string' && url.split(/[?#]/, 1)[0].replace(/\/$/, '') === OFFERS_WEB_URL;

const literal = (value: string) =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const ON_OFFERS_PAGE =
  `window.top === window.self && (location.origin + location.pathname).replace(/\\/$/, '') === ${literal(OFFERS_WEB_URL)}`;

/** Registered before page scripts run, so the page's ready event cannot be missed. */
export const READY_LISTENER_SCRIPT = `(function () {
  if (window.__rpOffersBridge || !(${ON_OFFERS_PAGE})) return;
  window.__rpOffersBridge = true;
  window.addEventListener('rp:offers-ready', function () {
    window.__rpOffersReady = true;
    window.ReactNativeWebView.postMessage(${literal(OFFERS_READY_MESSAGE)});
  });
})(); true;`;

/** Hands the session over in memory only; an empty token signs the page out. */
export const sessionScript = (accessToken: string) => `(function () {
  if (!window.__rpOffersReady || !(${ON_OFFERS_PAGE})) return;
  window.dispatchEvent(new CustomEvent('rp:employee-session', { detail: ${literal(accessToken)} }));
})(); true;`;
