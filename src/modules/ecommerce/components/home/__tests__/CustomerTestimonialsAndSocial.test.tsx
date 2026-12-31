import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import CustomerTestimonialsSection, {
  DUMMY_TESTIMONIALS,
} from '../CustomerTestimonialsSection';
import SocialFollowSection, {
  REWARDS_PLANNERS_SOCIAL_CHANNELS,
} from '../SocialFollowSection';
import {
  buildEcommerceHomeSections,
  DEFAULT_DASHBOARD_LAYOUTS,
  normaliseDashboardLayout,
} from '../../../../common/cms/dashboardLayout';

let mockIsDark = false;

jest.mock('../../../../../theme/ThemeContext', () => ({
  useAppTheme: () => ({
    isDark: mockIsDark,
    theme: {
      background: mockIsDark ? '#09090B' : '#FFFFFF',
      card: mockIsDark ? '#26262B' : '#F9FAFB',
      text: mockIsDark ? '#FFFFFF' : '#111827',
      secondaryText: mockIsDark ? '#A1A1AA' : '#6B7280',
      border: '#E5E7EB',
      primary: '#8B5CF6',
    },
  }),
}));

jest.mock('react-native-svg', () => {
  const ReactLib = require('react');
  const { View: RNView } = require('react-native');
  const MockSvg = (name: string) =>
    function MockedSvg(props: Record<string, unknown>) {
      return ReactLib.createElement(RNView, { ...props, accessibilityRole: name });
    };
  return {
    __esModule: true,
    default: MockSvg('Svg'),
    Path: MockSvg('Path'),
    Rect: MockSvg('Rect'),
    Circle: MockSvg('Circle'),
    Defs: MockSvg('Defs'),
    LinearGradient: MockSvg('LinearGradient'),
    Stop: MockSvg('Stop'),
  };
});

function collectTexts(node: TestRenderer.ReactTestInstance): string[] {
  const out: string[] = [];
  node.findAll((el) => String(el.type) === 'Text').forEach((el) => {
    const joined = el.children
      .filter((c) => typeof c === 'string' || typeof c === 'number')
      .map(String)
      .join('');
    if (joined) out.push(joined);
  });
  return out;
}

describe('Ecommerce Home Testimonials & Social Follow sections', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsDark = false;
  });

  it('orders testimonials and socialFollow right below recent in ecommerce dashboard layout', () => {
    const defaultKeys = DEFAULT_DASHBOARD_LAYOUTS.ecommerce.sections.map((s) => s.key);
    const idxRecent = defaultKeys.indexOf('recent');
    const idxTestimonials = defaultKeys.indexOf('testimonials');
    const idxSocial = defaultKeys.indexOf('socialFollow');
    const idxCategory = defaultKeys.indexOf('productCategory');

    expect(idxRecent).toBeGreaterThan(-1);
    expect(idxTestimonials).toBe(idxRecent + 1);
    expect(idxSocial).toBe(idxTestimonials + 1);
    expect(idxCategory).toBe(idxSocial + 1);

    // Even when a backend payload uses 1..12 numbering and omits the new keys,
    // normaliseDashboardLayout places them strictly between 'recent' and 'productCategory'
    const normalized = normaliseDashboardLayout(
      {
        id: 'ecommerce',
        version: 2,
        sections: [
          { key: 'homeBanner', enabled: true, order: 1 },
          { key: 'categories', enabled: true, order: 2 },
          { key: 'shopByStyle', enabled: true, order: 3 },
          { key: 'bestSeller', enabled: true, order: 4 },
          { key: 'topRated', enabled: true, order: 5 },
          { key: 'offerHome', enabled: true, order: 6 },
          { key: 'newArrivals', enabled: true, order: 7 },
          { key: 'mostView', enabled: true, order: 8 },
          { key: 'recommended', enabled: true, order: 9 },
          { key: 'features', enabled: true, order: 10 },
          { key: 'recent', enabled: true, order: 11 },
          { key: 'productCategory', enabled: true, order: 12 },
        ],
      },
      'ecommerce',
      defaultKeys,
    );
    const normKeys = normalized.sections.map((s) => s.key);
    expect(normKeys).toEqual([
      'homeBanner',
      'categories',
      'shopByStyle',
      'bestSeller',
      'topRated',
      'offerHome',
      'newArrivals',
      'mostView',
      'recommended',
      'features',
      'recent',
      'testimonials',
      'socialFollow',
      'productCategory',
    ]);

    // Even if a stale cache placed testimonials/socialFollow at the bottom after productCategory,
    // buildEcommerceHomeSections pulls them strictly between 'recent' and 'productCategory'
    const staleCachedOrder = buildEcommerceHomeSections([
      { key: 'homeBanner' },
      { key: 'categories' },
      { key: 'recent' },
      { key: 'productCategory' },
      { key: 'testimonials' },
      { key: 'socialFollow' },
    ]).map((s) => s.key);
    expect(staleCachedOrder).toEqual([
      'homeBanner',
      'recent',
      'testimonials',
      'socialFollow',
      'productCategory',
    ]);

    // When 'recent' is omitted, they still sit immediately above 'productCategory'
    const withoutRecent = buildEcommerceHomeSections([
      { key: 'homeBanner' },
      { key: 'productCategory' },
      { key: 'testimonials' },
      { key: 'socialFollow' },
    ]).map((s) => s.key);
    expect(withoutRecent).toEqual([
      'homeBanner',
      'testimonials',
      'socialFollow',
      'productCategory',
    ]);
  });

  it('renders 3 scrollable testimonials matching the review card layout and updates pagination dots', async () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(<CustomerTestimonialsSection />);
    });

    const texts = collectTexts(renderer.root);
    expect(texts).toContain('Read reviews from customers');
    const headingNode = renderer.root.findAll(
      (n) => n.props.accessibilityRole === 'header',
    )[0];
    expect(StyleSheet.flatten(headingNode.props.style).textAlign).toBe('center');
    expect(StyleSheet.flatten(headingNode.props.style).fontSize).toBeLessThan(20);
    expect(DUMMY_TESTIMONIALS).toHaveLength(3);
    DUMMY_TESTIMONIALS.forEach((item, idx) => {
      expect(texts).toContain(item.productTitle);
      expect(texts).toContain(item.quote);
      expect(texts).toContain(item.author);
      expect(
        renderer.root.findAll((n) => n.props.testID === `testimonial-card-${idx}`),
      ).not.toHaveLength(0);
    });

    const list = renderer.root.findAll((n) => n.props.testID === 'testimonials-list')[0];
    expect(list.props.horizontal).toBe(true);
    expect(list.props.pagingEnabled).toBe(true);

    // Dot 0 starts active (width: 22), dot 1 is idle (width: 6)
    const getDotWidth = (idx: number) => {
      const btn = renderer.root.findAll((n) => n.props.testID === `testimonial-dot-${idx}`)[0];
      const dotView = btn.findAll((n) => StyleSheet.flatten(n.props.style)?.borderRadius === 3)[0];
      return StyleSheet.flatten(dotView.props.style).width;
    };
    expect(getDotWidth(0)).toBe(22);
    expect(getDotWidth(1)).toBe(6);

    // Swiping to slide 2 updates active indicator cleanly
    await act(async () => {
      list.props.onMomentumScrollEnd({
        nativeEvent: { contentOffset: { x: 1500 } },
      });
    });
    expect(getDotWidth(2)).toBe(22);
    expect(getDotWidth(0)).toBe(6);

    // Tapping dot 1 moves indicator to slide 1
    await act(async () => {
      const dot1Btn = renderer.root.findAll((n) => n.props.testID === 'testimonial-dot-1')[0];
      dot1Btn.props.onPress();
    });
    expect(getDotWidth(1)).toBe(22);

    await act(async () => {
      renderer.unmount();
    });
  });

  it('supports dark theme styling cleanly on CustomerTestimonialsSection', async () => {
    mockIsDark = true;
    let renderer!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(<CustomerTestimonialsSection />);
    });

    const band = renderer.root.findAll((n) => n.props.testID === 'testimonials-section')[0];
    expect(StyleSheet.flatten(band.props.style).backgroundColor).toBe('#26262B');

    await act(async () => {
      renderer.unmount();
    });
  });

  it('renders SocialFollowSection with Reward Planners handle and opens each social link', async () => {
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    try {
      let renderer!: TestRenderer.ReactTestRenderer;
      await act(async () => {
        renderer = TestRenderer.create(<SocialFollowSection />);
      });

      const container = renderer.root.findAll(
        (n) => n.props.testID === 'social-follow-section',
      )[0];
      expect(StyleSheet.flatten(container.props.style).paddingBottom).toBeGreaterThanOrEqual(40);

      const texts = collectTexts(renderer.root);
      expect(texts).toContain('Get the latest from Reward Planners');
      expect(texts).toContain('@rewardplanners');

      expect(REWARDS_PLANNERS_SOCIAL_CHANNELS.map((c) => c.id)).toEqual([
        'instagram',
        'linkedin',
      ]);
      expect(renderer.root.findAll((n) => n.props.testID === 'social-btn-facebook')).toHaveLength(0);
      expect(renderer.root.findAll((n) => n.props.testID === 'social-btn-youtube')).toHaveLength(0);

      const allRects = renderer.root.findAll((n) => n.props.accessibilityRole === 'Rect');
      expect(allRects.some((r) => r.props.fill === '#0A66C2')).toBe(true);

      for (const channel of REWARDS_PLANNERS_SOCIAL_CHANNELS) {
        const btn = renderer.root.findAll((n) => n.props.testID === `social-btn-${channel.id}`)[0];
        await act(async () => {
          btn.props.onPress();
        });
        expect(openUrlSpy).toHaveBeenCalledWith(channel.url);
      }

      await act(async () => {
        renderer.unmount();
      });
    } finally {
      openUrlSpy.mockRestore();
    }
  });
});
