export type DashboardLayoutId = 'main' | 'ecommerce' | 'services' | 'bbps';

export type MainDashboardSectionKey =
  | 'header'
  | 'promotionalBanner'
  | 'birthdays'
  | 'stepProgress'
  | 'investmentInsurance'
  | 'exploreModules'
  | 'moduleBanner'
  | 'rewardsOverview';

export type EcommerceDashboardSectionKey =
  | 'homeBanner'
  | 'categories'
  | 'shopByStyle'
  | 'bestSeller'
  | 'topRated'
  | 'offerHome'
  | 'newArrivals'
  | 'mostView'
  | 'recommended'
  | 'features'
  | 'recent'
  | 'testimonials'
  | 'socialFollow'
  | 'productCategory';

export type DashboardSectionKey =
  | MainDashboardSectionKey
  | EcommerceDashboardSectionKey
  | string;

export type DashboardSection = {
  key: DashboardSectionKey;
  enabled: boolean;
  order: number;
  variant?: string;
  content?: Record<string, unknown>;
};

export type DashboardLayout = {
  id: DashboardLayoutId;
  version: number;
  sections: DashboardSection[];
  updatedAt?: string;
};

const section = (key: DashboardSectionKey, order: number): DashboardSection => ({
  key,
  enabled: true,
  order,
});

export const DEFAULT_DASHBOARD_LAYOUTS: Record<DashboardLayoutId, DashboardLayout> = {
  main: {
    id: 'main',
    version: 1,
    sections: [
      section('header', 10),
      section('promotionalBanner', 15),
      section('birthdays', 20),
      section('stepProgress', 30),
      section('investmentInsurance', 35),
      section('exploreModules', 40),
      section('moduleBanner', 50),
      section('rewardsOverview', 60),
    ],
  },
  ecommerce: {
    id: 'ecommerce',
    version: 1,
    sections: [
      section('homeBanner', 10),
      section('categories', 20),
      section('shopByStyle', 25),
      section('bestSeller', 30),
      section('topRated', 40),
      section('offerHome', 50),
      section('newArrivals', 60),
      section('mostView', 70),
      section('recommended', 80),
      section('features', 90),
      section('recent', 100),
      section('testimonials', 102),
      section('socialFollow', 105),
      section('productCategory', 110),
    ],
  },
  services: { id: 'services', version: 1, sections: [] },
  bbps: { id: 'bbps', version: 1, sections: [] },
};

export function normaliseDashboardLayout(
  value: unknown,
  id: DashboardLayoutId,
  supportedKeys: readonly string[],
): DashboardLayout {
  const fallback = DEFAULT_DASHBOARD_LAYOUTS[id];
  if (!value || typeof value !== 'object') return fallback;

  const candidate = value as Partial<DashboardLayout>;
  if (!Array.isArray(candidate.sections)) return fallback;

  const supported = new Set(supportedKeys);
  const seen = new Set<string>();
  const sections = candidate.sections
    .filter((item): item is DashboardSection => {
      if (!item || typeof item !== 'object') return false;
      const key = String((item as DashboardSection).key ?? '');
      if (!supported.has(key) || seen.has(key)) return false;
      seen.add(key);
      return (item as DashboardSection).enabled !== false;
    })
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));

  // A cached or backend-published layout can predate a section that was
  // added to the app later (e.g. a new frontend-only card) — `seen` only
  // contains keys the candidate actually mentioned (including ones it
  // explicitly disabled), so anything supported-but-unmentioned here is
  // genuinely missing from the candidate, not intentionally hidden. Carry
  // those in from the default template at their default position instead
  // of silently dropping them.
  fallback.sections.forEach((defaultSection) => {
    const key = String(defaultSection.key);
    if (seen.has(key) || !supported.has(key)) return;
    sections.push({ ...defaultSection });
    seen.add(key);
  });
  sections.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));

  // Keep ecommerce community sections strictly between 'recent' and 'productCategory'
  // even when CMS uses arbitrary order ranges (e.g. 1..12 vs 10..110).
  if (id === 'ecommerce') {
    const anchorKeys = new Set(['testimonials', 'socialFollow']);
    const hasMissingOrder =
      (!candidate.sections.some((s) => String((s as DashboardSection)?.key) === 'testimonials') &&
        seen.has('testimonials')) ||
      (!candidate.sections.some((s) => String((s as DashboardSection)?.key) === 'socialFollow') &&
        seen.has('socialFollow'));
    if (hasMissingOrder) {
      const pulled = sections.filter((s) => anchorKeys.has(String(s.key)));
      const remaining = sections.filter((s) => !anchorKeys.has(String(s.key)));
      const recentIdx = remaining.findIndex((s) => String(s.key) === 'recent');
      const catIdx = remaining.findIndex((s) => String(s.key) === 'productCategory');
      const insertAt = recentIdx !== -1 ? recentIdx + 1 : catIdx !== -1 ? catIdx : remaining.length;
      remaining.splice(insertAt, 0, ...pulled);
      sections.splice(0, sections.length, ...remaining);
    }
  }

  return {
    id,
    version: Number(candidate.version) || fallback.version,
    updatedAt: candidate.updatedAt,
    sections,
  };
}

/**
 * Resolves the ecommerce home feed section sequence while keeping
 * 'testimonials' and 'socialFollow' anchored right after 'recent' and
 * before 'productCategory' regardless of stale cached order numbers.
 */
export function buildEcommerceHomeSections(
  layoutSections: ReadonlyArray<{ key: string }>,
): Array<{ key: EcommerceDashboardSectionKey }> {
  const sections: Array<{ key: EcommerceDashboardSectionKey }> = [{ key: 'homeBanner' }];
  for (const key of ['shopByStyle', 'bestSeller'] as const) {
    if (layoutSections.some((s) => s.key === key)) sections.push({ key });
  }

  const includeTestimonials = layoutSections.some((s) => s.key === 'testimonials');
  const includeSocial = layoutSections.some((s) => s.key === 'socialFollow');
  const rest: Array<{ key: EcommerceDashboardSectionKey }> = layoutSections
    .filter(
      ({ key }) =>
        ![
          'categories',
          'homeBanner',
          'shopByStyle',
          'bestSeller',
          'testimonials',
          'socialFollow',
        ].includes(key),
    )
    .map(({ key }) => ({ key: key as EcommerceDashboardSectionKey }));

  const betweenSections: Array<{ key: EcommerceDashboardSectionKey }> = [
    ...(includeTestimonials ? [{ key: 'testimonials' as const }] : []),
    ...(includeSocial ? [{ key: 'socialFollow' as const }] : []),
  ];

  if (betweenSections.length > 0) {
    const recentIdx = rest.findIndex((s) => s.key === 'recent');
    const categoryIdx = rest.findIndex((s) => s.key === 'productCategory');
    if (recentIdx !== -1) {
      rest.splice(recentIdx + 1, 0, ...betweenSections);
    } else if (categoryIdx !== -1) {
      rest.splice(categoryIdx, 0, ...betweenSections);
    } else {
      rest.push(...betweenSections);
    }
  }

  return sections.concat(rest);
}
