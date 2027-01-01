import { Linking } from 'react-native';
import { resolveNotificationTarget } from '../common/notifications/notificationRouting';
import type { LinkedChannel } from './employeeOffersApi';

export type AdRoute = { route: string; params?: Record<string, unknown> };
export type AdDestination = AdRoute | { url: string };

/** Plain HTTPS with no embedded credentials, whitespace or backslashes. */
export const isSafeAdUrl = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 2048 &&
  /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::443)?(?:[/?#][^\s\\]*)?$/i.test(value);

const NO_TARGET = {
  module: '', type: '', referenceType: '', referenceId: '', actionUrl: '', screen: '',
};

// Notifications already validate backend destinations against the registered
// navigators, so ads go through the same allowlist instead of a second one.
const viaNotificationRouting = (
  fields: { destinationType?: string; destinationId?: string; metadata?: Record<string, unknown> },
): AdRoute | null => {
  const target = resolveNotificationTarget({ ...NO_TARGET, ...fields });
  return target.isFallback ? null : { route: target.route, params: target.params };
};

const byId = (destinationType: string, id: unknown) =>
  viaNotificationRouting({ destinationType, destinationId: String(id ?? '') });

const inModule = (module: string, screen: string, params?: Record<string, unknown>): AdRoute => ({
  route: 'Home',
  params: { screen: module, params: { screen, ...(params ? { params } : {}) } },
});

// Backend deep-link entity → the notification router's destination name.
const LINK_ENTITIES: Record<string, string> = {
  product: 'product',
  category: 'category',
  promotion: 'campaign',
  offers: 'promotion',
  service: 'service',
};

const LINK_SCREENS: Record<string, AdRoute> = {
  home: { route: 'Dashboard' },
  shop: inModule('ProductModule', 'Home'),
  services: inModule('ServicesModule', 'Home'),
  bills: inModule('PaymentsModule', 'Home'),
  bus: inModule('DineOutModule', 'BookingHomeScreen'),
  cart: { route: 'Cart' },
  wallet: { route: 'WalletHistory' },
  notifications: { route: 'Notification' },
  support: { route: 'MyTickets' },
  todo: { route: 'TodoList' },
  games: { route: 'Quiz' },
  quiz: { route: 'Quiz' },
  move: { route: 'RewardStack', params: { screen: 'Dashboard' } },
  chat: { route: 'Chat', params: { screen: 'ChatInbox' } },
};

/** Maps the backend's `rp://` links; unknown or unsupported links return null. */
export function resolveRpLink(link: string): AdRoute | null {
  const page = /^rp:\/\/(product|service)-collection\/([1-9]\d{0,9})$/.exec(link);
  if (page) return inModule(page[1] === 'product' ? 'ProductModule' : 'ServicesModule', 'FestivalCollection', {
    module: page[1], id: Number(page[2]),
  });
  const match = /^rp:\/\/([a-z-]+)(?:\/(\d+))?\/?$/i.exec(link);
  if (!match) return null;
  const name = match[1].toLowerCase();
  if (match[2] && (!Number.isSafeInteger(Number(match[2])) || Number(match[2]) <= 0)) return null;
  if (match[2]) return LINK_ENTITIES[name] ? byId(LINK_ENTITIES[name], match[2]) : null;
  return Object.prototype.hasOwnProperty.call(LINK_SCREENS, name) ? LINK_SCREENS[name] : null;
}

const fromCmsNavigation = (channel: LinkedChannel): AdDestination | null => {
  const nav = channel.navigation;
  if (!nav) return null;
  if (nav.destination === 'collection_page') return resolveRpLink('rp://' + nav.module + '-collection/' + nav.targetId);
  if (nav.destination === 'external_url') return isSafeAdUrl(nav.url) ? { url: nav.url } : null;
  if (nav.destination === 'product_details') return byId('product', nav.targetId);
  if (nav.destination === 'service_details') return byId('service', nav.targetId);

  const title = channel.title;
  if (nav.destination === 'service_bundle_details') {
    return Number(nav.targetId) > 0
      ? inModule('ServicesModule', 'PackScreen', { bundleId: Number(nav.targetId), title })
      : null;
  }
  // Everything else is a list the backend resolves from its CMS entry or campaign.
  const campaignId = Number(nav.destination === 'campaign' ? nav.targetId : nav.campaignId);
  const source = Number(nav.contentId) > 0
    ? { contentId: Number(nav.contentId) }
    : campaignId > 0 ? { campaignId } : null;
  if (!source) return null;
  return channel.module === 'service'
    ? inModule('ServicesModule', 'ServiceCampaign', { ...source, title })
    : inModule('ProductModule', 'CampaignProducts', { ...source, title });
};

export function resolveChannelDestination(channel: LinkedChannel): AdDestination | null {
  const routed = channel.destination?.target_route
    ? viaNotificationRouting({ metadata: { target_route: channel.destination.target_route } })
    : null;
  const deepLink = channel.destination?.deep_link;
  return routed ?? fromCmsNavigation(channel) ?? (typeof deepLink === 'string' ? resolveRpLink(deepLink) : null) ?? resolveRpLink(channel.url) ?? (isSafeAdUrl(channel.url) ? { url: channel.url } : null);
}

export function openAdDestination(navigation: any, destination: AdDestination) {
  if ('url' in destination) {
    Linking.openURL(destination.url).catch(() => undefined);
    return;
  }
  // Nested stacks have their own "Home", so always start from the App stack.
  (navigation.getParent?.('AppStack') ?? navigation).navigate(destination.route, destination.params);
}
