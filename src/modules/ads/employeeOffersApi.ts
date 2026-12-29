import { Platform } from 'react-native';
import api from '../common/auth/api/axios';
import { normalizeLocalCmsImageUrl } from '../../config/apiConfig';

export type AdPlacement =
  | 'home' | 'shopping' | 'services' | 'recharge' | 'travel' | 'payment_success'
  | 'rewards' | 'quiz' | 'fitness' | 'flea_market' | 'offers';

export type AdCreative = {
  format: string;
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
  claimed: boolean;
  redeemed: boolean;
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
  contentId: number | null;
  destination: Record<string, any> | null;
  navigation: Record<string, any> | null;
};

export type EmployeeOffersFeed = { ads: EmployeeAd[]; channels: LinkedChannel[] };
export type OfferAction = 'view' | 'click' | 'save' | 'unsave' | 'claim';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const record = (value: unknown): Record<string, any> | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : null;
const positiveId = (value: unknown) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function parseAd(value: unknown): EmployeeAd | null {
  const row = record(value);
  const creative = record(row?.creative);
  const id = positiveId(row?.id);
  const ends = Number(row?.ends);
  if (!row || !creative || !id || !text(creative.title) || !Number.isFinite(ends)) return null;
  const format = text(creative.format);
  return {
    id,
    ends,
    saved: Boolean(row.saved),
    soldOut: Boolean(row.soldOut),
    claimed: Boolean(row.claimed),
    redeemed: Boolean(row.redeemed),
    creative: {
      format,
      title: text(creative.title),
      brand: text(creative.brand),
      description: text(creative.description),
      terms: text(creative.terms),
      button: text(creative.button),
      url: text(creative.url),
      src: normalizeLocalCmsImageUrl(text(creative.src)) ?? '',
      isVideo: text(creative.media).endsWith('.mp4'),
      festival: text(creative.festival),
      // The contract labels paid campaigns and the product/service formats as Sponsored.
      sponsored:
        creative.sponsored === true ||
        creative.campaignType === 'EXTERNAL_ADVERTISER' ||
        format === 'product' ||
        format === 'service',
      coupon: creative.coupon === true,
    },
  };
}

function parseChannel(value: unknown): LinkedChannel | null {
  const row = record(value);
  const adId = positiveId(row?.ad_id);
  const sourceId = positiveId(row?.source_id);
  const ends = Number(row?.ends);
  if (!row || !adId || !sourceId || !text(row.kind) || !Number.isFinite(ends)) return null;
  return {
    ad_id: adId,
    source_id: sourceId,
    kind: text(row.kind),
    placement: text(row.placement),
    title: text(row.title),
    src: normalizeLocalCmsImageUrl(text(row.src)) ?? '',
    brand: text(row.brand),
    festival: text(row.festival),
    sponsored: row.sponsored === true,
    url: text(row.url),
    module: text(row.module),
    ends,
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
  const { data } = await api.get('/v1/employee-offers', {
    params: { placement, platform: Platform.OS },
    signal,
  });
  return {
    ads: list(data?.ads).map(parseAd).filter((ad): ad is EmployeeAd => ad !== null),
    channels: list(data?.channels).map(parseChannel).filter((row): row is LinkedChannel => row !== null),
  };
}

const pending = new Map<string, Promise<any>>();

/** Identical actions already in flight share one request. */
function post(path: string, body?: Record<string, unknown>): Promise<any> {
  const key = `${path}:${JSON.stringify(body ?? null)}`;
  const running = pending.get(key);
  if (running) return running;
  const request = api
    .post(path, body)
    .then(response => response.data)
    .finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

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
