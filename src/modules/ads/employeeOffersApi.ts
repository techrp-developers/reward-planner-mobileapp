import { Platform } from 'react-native';
import api from '../common/auth/api/axios';
import { normalizeLocalCmsImageUrl } from '../../config/apiConfig';

export type AdPlacement =
  | 'home' | 'shopping' | 'services' | 'recharge' | 'travel' | 'payment_success'
  | 'rewards' | 'quiz' | 'fitness' | 'flea_market' | 'offers';

export type AdCreative = {
  marketId?: number;
  format: string;
  campaignType?: 'IN_HOUSE' | 'EXTERNAL_ADVERTISER';
  category?: string;
  title: string;
  brand: string;
  description: string;
  terms: string;
  button: string;
  url: string;
  src: string;
  isVideo: boolean;
  festival: string;
  sponsored: boolean;
  coupon: boolean;
};

export type EmployeeAd = {
  id: number;
  creative: AdCreative;
  ends: number;
  saved: boolean;
  soldOut: boolean;
  claimed: number | null;
  redeemed: number | null;
};

export type LinkedChannel = {
  ad_id: number;
  kind: string;
  source_id: number;
  placement: string;
  title: string;
  src: string;
  brand: string;
  festival: string;
  sponsored: boolean;
  url: string;
  module: string;
  ends: number;
  color?: string;
  textColor?: string;
  page?: string;
  slot?: string;
  platform?: string;
  frequency?: string;
  seconds?: number;
  contentId: number | null;
  destination: Record<string, any> | null;
  navigation: Record<string, any> | null;
};

export type EmployeeOffersFeed = { ads: EmployeeAd[]; channels: LinkedChannel[]; wallet: EmployeeAd[] };
export type OfferAction = 'view' | 'click' | 'save' | 'unsave' | 'claim';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const record = (value: unknown): Record<string, any> | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : null;
const positiveId = (value: unknown) => {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const mediaUrl = (value: unknown) => {
  try {
    return normalizeLocalCmsImageUrl(text(value)) ?? '';
  } catch {
    return '';
  }
};

function parseAd(value: unknown): EmployeeAd | null {
  const row = record(value);
  const creative = record(row?.creative);
  const id = positiveId(row?.id);
  const ends = Number(row?.ends);
  if (!row || !creative || !id || !text(creative.title) || !Number.isSafeInteger(ends) || ends <= 0 || ends > 8640000000000000) return null;
  const format = text(creative.format);
  if (!['banner', 'offer', 'brand', 'story', 'video', 'product', 'service', 'deal', 'challenge', 'referral', 'popup'].includes(format)) return null;
  return {
    id,
    ends,
    saved: Boolean(row.saved),
    soldOut: Boolean(row.soldOut),
    claimed: positiveId(row.claimed),
    redeemed: positiveId(row.redeemed),
    creative: {
      format,
      ...(positiveId(creative.marketId) === id ? { marketId: id } : {}),
      category: text(creative.category),
      campaignType: creative.campaignType === 'EXTERNAL_ADVERTISER' ? 'EXTERNAL_ADVERTISER' : 'IN_HOUSE',
      title: text(creative.title),
      brand: text(creative.brand),
      description: text(creative.description),
      terms: text(creative.terms),
      button: text(creative.button),
      url: text(creative.url),
      src: mediaUrl(creative.src),
      isVideo: text(creative.media).endsWith('.mp4'),
      festival: text(creative.festival),
      sponsored: creative.sponsored === true || creative.campaignType === 'EXTERNAL_ADVERTISER',
      coupon: creative.coupon === true,
    },
  };
}

function parseChannel(value: unknown): LinkedChannel | null {
  const row = record(value);
  const adId = positiveId(row?.ad_id);
  const sourceId = positiveId(row?.source_id);
  const ends = Number(row?.ends);
  if (!row || !adId || !sourceId || !text(row.kind) || !Number.isSafeInteger(ends) || ends <= 0 || ends > 8640000000000000) return null;
  if (!['banner', 'offer', 'navbar', 'splash', 'product', 'service', 'poster', 'featured', 'flash'].includes(row.kind)) return null;
  return {
    ad_id: adId,
    source_id: sourceId,
    kind: text(row.kind),
    placement: text(row.placement),
    title: text(row.title),
    src: mediaUrl(row.src),
    brand: text(row.brand),
    festival: text(row.festival),
    sponsored: row.sponsored === true,
    url: text(row.url),
    module: text(row.module),
    ends,
    color: text(row.color),
    textColor: text(row.textColor),
    page: text(row.page),
    slot: text(row.slot),
    platform: text(row.platform),
    frequency: text(row.frequency),
    seconds: positiveId(row.seconds) ?? undefined,
    contentId: positiveId(row.contentId),
    destination: record(row.destination),
    navigation: record(row.navigation),
  };
}

/** Eligibility, company and consent are resolved by the backend from the bearer token. */
export async function fetchEmployeeOffers(
  placement: AdPlacement,
  signal?: AbortSignal,
): Promise<EmployeeOffersFeed> {
  const session = generation;
  const { data } = await api.get('/v1/employee-offers', {
    params: { placement, platform: Platform.OS },
    signal,
  });
  assertCurrent(session);
  return {
    // Only the first-party page needs the actual codes. Keep them out of React Query.
    wallet: placement === 'offers'
      ? list(data?.wallet).map(parseAd).filter((ad): ad is EmployeeAd => Boolean(ad?.claimed))
      : [],
    ads: list(data?.ads).map(parseAd).filter((ad): ad is EmployeeAd => ad !== null),
    channels: list(data?.channels).map(parseChannel).filter((row): row is LinkedChannel => row !== null && row.placement === placement && (!row.platform || row.platform === 'all' || row.platform === Platform.OS)),
  };
}

const pending = new Map<string, Promise<any>>();

let employee: number | null = null;
let generation = 0;

export function changeOfferSession(next: number | null) {
  if (employee === next && next !== null) return false;
  employee = next;
  generation++;
  pending.clear();
  return true;
}

function assertCurrent(session: number) {
  if (generation !== session) throw new Error('Offer session ended');
}

/** Identical actions already in flight share one request. */
function post(path: string, body?: Record<string, unknown>): Promise<any> {
  const session = generation;
  const key = `${employee}:${session}:${path}:${JSON.stringify(body ?? null)}`;
  const running = pending.get(key);
  if (running) return running;
  const request = api
    .post(path, body)
    .then(response => { assertCurrent(session); return response.data; })
    .finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

export const sendMarketEvent = (id: number, placement: AdPlacement, action: 'view' | 'click') =>
  post(`/v1/employee-offers/${id}/${action}`, { kind: `market_${placement}`, placement, source_id: id });

export const sendOfferAction = (id: number, action: OfferAction) =>
  post(`/v1/employee-offers/${id}/${action}`);

export async function claimOffer(id: number): Promise<string> {
  const data = await sendOfferAction(id, 'claim');
  const code = text(data?.code);
  if (!code) throw new Error('Claim response has no coupon code');
  return code;
}

export const sendChannelEvent = (channel: LinkedChannel, action: 'view' | 'click') =>
  post(`/v1/employee-offers/${channel.ad_id}/${action}`, {
    kind: channel.kind,
    source_id: channel.source_id,
    placement: channel.placement,
    platform: Platform.OS,
  });

export const offerErrorStatus = (error: unknown): number =>
  Number((error as any)?.response?.status || 0);
