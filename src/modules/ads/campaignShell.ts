import type { LinkedChannel } from './employeeOffersApi';
import { parseCmsBackground } from '../common/cms/cmsColors';
import { SPLASH_PAGE_KEY, SPLASH_SLOT_KEY, type SplashCampaign } from '../common/cms/splash/splashTypes';

const luminance = (hex: string) => {
  const rgb = [1, 3, 5].map(i => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};

export function campaignBanner(row: LinkedChannel) {
  const background = parseCmsBackground(row.color);
  if (row.kind !== 'navbar' || (!background && !row.src)) return null;
  const artwork = Boolean(row.src || background?.gradient);
  const color = background?.color ?? '#151525';
  const light = luminance(color);
  const requested = row.textColor && /^#[a-f0-9]{6}$/i.test(row.textColor) ? row.textColor : '';
  const ink = requested ? luminance(requested) : light;
  const contrast = (Math.max(light, ink) + 0.05) / (Math.min(light, ink) + 0.05);
  const darkText = artwork ? Boolean(requested && ink < 0.1) : light > 0.179;
  const textColor = !artwork && requested && contrast >= 4.5 ? requested : darkText ? '#000000' : '#FFFFFF';
  return { imageUrl: row.src || null, bgColor: color, gradient: background?.gradient, textColor,
    scrim: artwork ? darkText ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.58)' : undefined,
    lightText: luminance(textColor) > 0.179 };
}

export function linkedSplash(rows: LinkedChannel[], platform: string, now: number): SplashCampaign | null {
  for (const row of rows) {
    const rule = row.frequency;
    if (row.kind !== 'splash' || row.placement !== 'home' || row.ends <= now || !row.contentId || !row.src ||
        row.page !== SPLASH_PAGE_KEY || row.slot !== SPLASH_SLOT_KEY ||
        (row.platform !== 'all' && row.platform !== platform) ||
        (rule !== 'every_visit' && rule !== 'once_per_day' && rule !== 'once_per_session')) continue;
    return {
      placement_id: row.source_id, content_id: row.contentId, title: row.title, cta_text: null,
      image_url: row.src, display_mode: 'single', priority: 0, starts_at: null,
      expires_at: new Date(row.ends).toISOString(), link: row.url || null,
      navigation: typeof row.navigation?.destination === 'string'
        ? { ...row.navigation, destination: row.navigation.destination } : null,
      display: { frequency_rule: rule, display_seconds: row.seconds ?? 3, dismissible: true, auto_dismiss: true },
      channel: row,
    };
  }
  return null;
}
