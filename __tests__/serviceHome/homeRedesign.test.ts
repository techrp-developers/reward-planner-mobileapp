import { homeTilePastel } from '../../src/modules/services/theme/homePastels';
import { getServiceCategoryTheme } from '../../src/modules/services/theme/serviceTheme';
import { parseHomeSection } from '../../src/modules/services/utils/serviceHomeLayout';

describe('Explore tile colours', () => {
  const themeOf = (name: string, color?: string) => getServiceCategoryTheme({ name, color }, false);

  it('the manager colour always wins', () => {
    expect(homeTilePastel(themeOf('Government Documents'), '#ABCDEF')).toBe('#ABCDEF');
  });

  it('a tile matches the header of the category page it opens', () => {
    for (const name of ['Mutual Fund', 'MSEB Name Change', 'Government Documents', 'Insurance', 'Tax Filing']) {
      const theme = themeOf(name);
      expect(homeTilePastel(theme)).toBe(theme.headerGradient[0]);
    }
    // e.g. Insurance pages are purple, so the tile is too (not a separate Home colour).
    expect(homeTilePastel(themeOf('Insurance'))).toBe('#E4D9FF');
    expect(homeTilePastel(themeOf('Government Documents'))).toBe('#FFE4C9');
  });

  it('a backend category colour flows to both the page and the tile', () => {
    const theme = themeOf('Pet Care', '#0F766E');
    expect(homeTilePastel(theme)).toBe(theme.headerGradient[0]);
    expect(homeTilePastel(themeOf('Pet Care', '#0F766E'))).toBe(homeTilePastel(theme));
  });
});

describe('bundle cards read optional pack details', () => {
  const parse = (extra: Record<string, unknown>, pricing: Record<string, unknown> = {}) => parseHomeSection({
    section_key: 'popular_offers',
    renderer: 'bundle_horizontal_cards',
    title: 'Bundle Services',
    subtitle: null,
    columns: null,
    aspect_ratio: null,
    see_all: { enabled: false },
    items: [{
      item_type: 'bundle', bundle_id: 1, title: 'New Home Set Up Pack',
      navigation: { type: 'bundle', bundle_id: 1 },
      pricing: { enquiry_only: false, from_price: '3800.00', price_basis: 'fixed_bundle', ...pricing },
      ...extra,
    }],
  });

  it('keeps service count, names and the backend individual total', () => {
    const section = parse(
      { service_count: 4, services: ['Rent Agreement', { name: 'MSEB Name Change' }, { title: 'Property Tax' }, 7] },
      { individual_total: '4500.00' },
    );
    const item = section?.renderer === 'bundle_horizontal_cards' ? section.items[0] : null;
    expect(item?.service_count).toBe(4);
    expect(item?.services).toEqual(['Rent Agreement', 'MSEB Name Change', 'Property Tax']);
    expect(item?.pricing.individual_total).toBe('4500.00');
  });

  it('older payloads without them still parse', () => {
    const section = parse({});
    const item = section?.renderer === 'bundle_horizontal_cards' ? section.items[0] : null;
    expect(item?.title).toBe('New Home Set Up Pack');
    expect(item?.service_count).toBeNull();
    expect(item?.services).toEqual([]);
    expect(item?.pricing.individual_total).toBeNull();
  });
});
