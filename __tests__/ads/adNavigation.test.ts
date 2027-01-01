import { isSafeAdUrl, resolveChannelDestination, resolveRpLink } from '../../src/modules/ads/adNavigation';
import { isOffersPage, READY_LISTENER_SCRIPT, sessionScript } from '../../src/modules/ads/offersBridge';
import { OFFERS_WEB_URL } from '../../src/config/apiConfig';

const channel = (overrides: any = {}): any => ({
  ad_id: 1, kind: 'poster', source_id: 2, placement: 'home', title: 'Sale', src: '', brand: '', festival: '',
  sponsored: false, url: '', module: 'product', ends: 1, contentId: null, destination: null, navigation: null, ...overrides,
});
const nested = (module: string, screen: string, params: any) =>
  ({ route: 'Home', params: { screen: module, params: { screen, params } } });

test('accepts only plain https destinations', () => {
  expect(isSafeAdUrl('https://shop.example/a?b=1')).toBe(true);
  ['http://a.b', 'javascript:alert(1)', 'intent://x', 'https://user:pw@a.b', 'https://a.b\\@c', 'https://a b', '', null]
    .forEach(url => expect(isSafeAdUrl(url)).toBe(false));
});

test('maps supported rp:// links and rejects the rest', () => {
  expect(resolveRpLink('rp://product-collection/5')).toEqual(nested('ProductModule', 'FestivalCollection', {module:'product',id:5}));
  expect(resolveRpLink('rp://service-collection/8')).toEqual(nested('ServicesModule', 'FestivalCollection', {module:'service',id:8}));
  expect(resolveRpLink('rp://product/5')).toMatchObject(nested('ProductModule', 'ProductDescription', { productId: 5 }));
  expect(resolveRpLink('rp://promotion/6')).toMatchObject(nested('ProductModule', 'CampaignProducts', { campaignId: 6 }));
  expect(resolveRpLink('rp://offers/7')).toMatchObject(nested('ProductModule', 'CampaignProducts', { contentId: 7 }));
  expect(resolveRpLink('rp://service/8')).toMatchObject(nested('ServicesModule', 'ServiceDescription', { serviceId: 8 }));
  expect(resolveRpLink('rp://wallet')).toEqual({ route: 'WalletHistory' });
  ['rp://order/1', 'rp://product/abc', 'rp://unknown', 'rp://checkout', 'https://product/5']
    .forEach(link => expect(resolveRpLink(link)).toBeNull());
});

test('channel destinations are limited to approved routes', () => {
  const route = (path: string[]) => channel({ destination: { target_route: { path, params: {} } } });
  expect(resolveChannelDestination(route(['App', 'Cart']))).toMatchObject({ route: 'Cart' });
  expect(resolveChannelDestination(route(['App', 'Checkout']))).toBeNull();
  expect(resolveChannelDestination(channel({ navigation: { destination: 'product_offer', targetIds: [1, 2], campaignId: 2 } })))
    .toEqual(nested('ProductModule', 'CampaignProducts', { campaignId: 2, title: 'Sale' }));
  expect(resolveChannelDestination(channel({ module: 'service', navigation: { destination: 'service_offer', contentId: 4 } })))
    .toEqual(nested('ServicesModule', 'ServiceCampaign', { contentId: 4, title: 'Sale' }));
  expect(resolveChannelDestination(channel({ url: 'https://a.example' }))).toEqual({ url: 'https://a.example' });
  expect(resolveChannelDestination(channel({ navigation: { destination: 'external_url', url: 'http://a.example' } }))).toBeNull();
});

test('trusts only the exact Offers page', () => {
  expect(isOffersPage(OFFERS_WEB_URL)).toBe(true);
  expect(isOffersPage(`${OFFERS_WEB_URL}/?a=1#b`)).toBe(true);
  [`${OFFERS_WEB_URL}x`, `${OFFERS_WEB_URL}/../login`, 'https://evil.example/crm/employee-offers',
    OFFERS_WEB_URL.replace('://', '://user@'), undefined].forEach(url => expect(isOffersPage(url)).toBe(false));
});

test('hands the session over only on the Offers page, after its ready event', () => {
  const page = (href: string) => {
    const { origin, pathname } = { origin: href.split('/').slice(0, 3).join('/'), pathname: `/${href.split('/').slice(3).join('/')}` };
    const listeners: Record<string, any> = {};
    const window: any = {
      addEventListener: (name: string, fn: any) => { listeners[name] = fn; },
      dispatchEvent: jest.fn(), ReactNativeWebView: { postMessage: jest.fn() },
    };
    const run = (script: string) =>
      // eslint-disable-next-line no-new-func
      new Function('window', 'location', 'CustomEvent', script)(window, { origin, pathname }, function (this: any, type: string, init: any) {
        this.type = type; this.detail = init.detail;
      });
    return { window, listeners, run };
  };
  const token = 'a"</script>\u2028b';
  const trusted = page(OFFERS_WEB_URL);
  trusted.run(READY_LISTENER_SCRIPT);
  expect(trusted.window.ReactNativeWebView.postMessage).not.toHaveBeenCalled();
  trusted.listeners['rp:offers-ready']();
  expect(trusted.window.ReactNativeWebView.postMessage).toHaveBeenCalledWith('rp:offers-ready');
  trusted.run(sessionScript(token));
  expect(trusted.window.dispatchEvent.mock.calls[0][0]).toMatchObject({ type: 'rp:employee-session', detail: token });

  const other = page('https://evil.example/crm/employee-offers');
  other.run(READY_LISTENER_SCRIPT);
  other.run(sessionScript(token));
  expect(other.listeners).toEqual({});
  expect(other.window.dispatchEvent).not.toHaveBeenCalled();
});
