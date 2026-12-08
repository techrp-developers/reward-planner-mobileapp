import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('../../src/modules/common/order/OfferDetails', () => () => null);
jest.mock('../../src/modules/services/api/ServiceAPI', () => ({ getAllServiceCategories: jest.fn(async () => []) }));

const { useServicesTheme } = require('../../src/modules/services/utils/useServicesTheme');
const { ServiceThemeProvider, SERVICE_THEME_SEEDS, getServiceCategoryTheme } = require('../../src/modules/services/theme/serviceTheme');
const CartCard = require('../../src/modules/services/component/cart/CartCard').default;

function Probe({ onTheme }: { onTheme: (t: any) => void }) {
  onTheme(useServicesTheme());
  return null;
}

const themeIn = (category: unknown) => {
  let seen: any;
  act(() => {
    TestRenderer.create(
      category === undefined
        ? <Probe onTheme={t => { seen = t; }} />
        : <ServiceThemeProvider category={category}><Probe onTheme={t => { seen = t; }} /></ServiceThemeProvider>,
    );
  });
  return seen;
};

const texts = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map(n => {
  const c = n.props.children;
  return Array.isArray(c) ? c.filter(x => typeof x === 'string').join('') : typeof c === 'string' ? c : '';
}).filter(Boolean);

describe('category colours reach inner booking components', () => {
  it('Government Documents: accents are orange, not the default purple', () => {
    const t = themeIn({ name: 'Government Documents' });
    const gov = getServiceCategoryTheme({ name: 'Government Documents' }, false);
    expect(t.colors.primary).toBe(SERVICE_THEME_SEEDS.government.primary);
    expect(t.colors.primaryDark).toBe(gov.accentText);
    expect(t.colors.iconBg).toBe(gov.iconBackground);
    expect(t.colors.border).toBe(gov.border);
    expect(t.category.key).toBe('government');
  });

  it('Tax Filing: accents are berry', () => {
    expect(themeIn({ name: 'Tax Filing' }).colors.primary).toBe(SERVICE_THEME_SEEDS.tax.primary);
  });

  it('outside a category journey (Service Home, mixed cart) the brand colours stay', () => {
    const t = themeIn(undefined);
    expect(t.category).toBeNull();
    expect(t.colors.primary).toBe('#8665FF');
  });

  it('exposes the named booking roles', () => {
    const gov = getServiceCategoryTheme({ name: 'Government Documents' }, false);
    for (const role of ['primarySoft', 'primaryBorder', 'selectedBackground', 'selectedText', 'iconBackground', 'iconColor',
      'sectionBackground', 'actionBackground', 'actionText', 'progressActive', 'progressCompleted', 'progressPending']) {
      expect(typeof gov[role]).toBe('string');
    }
  });
});

describe('service summary card', () => {
  const base = { id: 1, price: 1500, mrp: 1500, documents: [] };

  it('shows the option once when it repeats the service name', () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => { r = TestRenderer.create(<CartCard {...base} serviceName="Property Tax Name Change" variantName="property tax name change " />); });
    expect(texts(r).filter(t => /property tax name change/i.test(t))).toHaveLength(1);
  });

  it('keeps a different option name', () => {
    let r!: TestRenderer.ReactTestRenderer;
    act(() => { r = TestRenderer.create(<CartCard {...base} serviceName="Aadhaar Update & Correction" variantName="New Aadhaar Card" />); });
    expect(texts(r)).toEqual(expect.arrayContaining(['Aadhaar Update & Correction', 'New Aadhaar Card']));
  });
});
