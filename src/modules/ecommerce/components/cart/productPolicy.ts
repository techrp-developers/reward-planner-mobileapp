type Policy = {
  is_returnable?: unknown;
  is_replaceable?: unknown;
  return_window_days?: unknown;
  damaged_video_required?: unknown;
  open_box_delivery?: unknown;
};

export type ProductPolicy = Policy & {
  return_policy?: Policy;
  delivery_sla_min_days?: unknown;
  delivery_sla_max_days?: unknown;
  shipping_class?: string;
};

function days(value: unknown) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const n = Number(value);
  return String(value).trim() && Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export function deliveryWindow(product: ProductPolicy) {
  const min = days(product.delivery_sla_min_days);
  const max = days(product.delivery_sla_max_days);
  if (min !== null && max !== null && min <= max) {
    return { min, max, label: max === 0 ? 'Same day' :
      (min === max ? String(min) : min + '-' + max) + (max === 1 && min === 1 ? ' day' : ' days') };
  }
  return null;
}

export function productPolicy(product: ProductPolicy) {
  const policy = product.return_policy;
  const field = (key: keyof Policy) => policy?.[key] ?? product[key];
  const windowDays = days(field('return_window_days'));
  const canReturn = Number(field('is_returnable')) === 1 && !!windowDays;
  const canReplace = Number(field('is_replaceable')) === 1 && !!windowDays;
  return {
    windowDays, canReturn, canReplace,
    openBox: Number(field('open_box_delivery')) === 1,
    // Older product responses omit this flag, but the replacement form requires evidence.
    videoRequired: canReplace && Number(field('damaged_video_required') ?? 1) === 1,
  };
}
