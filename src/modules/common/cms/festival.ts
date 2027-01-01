import { cmsApi } from '../../../config/cmsApiClient';

export type FestivalModule = 'product' | 'service';
export type FestivalParams = { module: FestivalModule; id: number };
export type FestivalSection = {
  title: string;
  layout: 'grid' | 'rail' | 'category' | 'brand' | 'banner';
  image: string;
  ids: number[];
};
export type Listing = {
  id: number;
  title: string;
  image?: string;
  price: number | null;
  from?: boolean;
  enquiry?: boolean;
  product?: Record<string, unknown>;
};
export type Festival = FestivalParams & {
  pageType?: 'festival' | 'promotion';
  title: string;
  subtitle: string;
  image: string;
  starts: number;
  ends: number;
  background: string;
  accent: string;
  countdown: boolean;
  sections: FestivalSection[];
  services?: Listing[];
};
export type FestivalTile = Omit<Festival, 'services'>;

export async function festivalHome(module: FestivalModule): Promise<FestivalTile[]> {
  return (await cmsApi.get('/content/festivals/active/' + module)).data.data;
}
export async function festivalDetail({ module, id }: FestivalParams): Promise<Festival> {
  return (await cmsApi.get('/content/festivals/active/' + module + '/' + id)).data.data;
}

export function remaining(ends: number, now: number) {
  const seconds = Math.max(0, Math.ceil((ends - now) / 1000));
  const part = (n: number) => String(n).padStart(2, '0');
  const days = Math.floor(seconds / 86400);
  return (
    (days ? days + 'd ' : '') +
    part(Math.floor(seconds / 3600) % 24) +
    'h ' +
    part(Math.floor(seconds / 60) % 60) +
    'm ' +
    part(seconds % 60) +
    's'
  );
}

export function ink(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map(start => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#000000' : '#ffffff';
}

export function selectListings(items: Listing[], term: string, max: number | null, order: number) {
  const query = term.trim().toLowerCase();
  const rows = items.filter(
    item =>
      item.title.toLowerCase().includes(query) && (max == null || (item.price != null && item.price <= max)),
  );
  if (order)
    rows.sort((a, b) =>
      a.price == null ? Number(b.price != null) : b.price == null ? -1 : order * (a.price - b.price),
    );
  return rows;
}
