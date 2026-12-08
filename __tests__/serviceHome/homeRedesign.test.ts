import { homeTilePastel } from '../../src/modules/services/theme/homePastels';
import { parseHomeSection } from '../../src/modules/services/utils/serviceHomeLayout';

describe('Explore tile pastels', () => {
  it('the manager colour always wins', () => {
    expect(homeTilePastel('Government Documents', '#6932BC', '#ABCDEF')).toBe('#ABCDEF');
  });

  it('known kinds of category get the Figma pastel', () => {
    expect(homeTilePastel('Mutual Fund', '#6932BC')).toBe('#FFE1EB');
    expect(homeTilePastel('MSEB Name Change', '#6932BC')).toBe('#D2F0FF');
    expect(homeTilePastel('Government Documents', '#6932BC')).toBe('#E4D5FF');
    expect(homeTilePastel('Insurance', '#6932BC')).toBe('#FFE8CD');
    expect(homeTilePastel('Tax Filing', '#6932BC')).toBe('#EDD7FF');
  });

  it('a new category gets a stable soft tint of its theme colour', () => {
    const first = homeTilePastel('Pet Care', '#0F766E');
    expect(first).toMatch(/^#[0-9A-F]{6}$/);
    expect(homeTilePastel('Pet Care', '#0F766E')).toBe(first);
    expect(first).not.toBe('#0F766E');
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
