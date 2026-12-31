import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text, TouchableOpacity } from 'react-native';
import {
  MFPortfolio,
  MFFund,
  MFSchemesScreen,
} from '../../src/modules/services/component/mutualfund/invest/Planner';
import Home from '../../src/modules/services/component/mutualfund/invest/MFInvestHome';

import { MFSips } from '../../src/modules/services/component/mutualfund/invest/Discover';
let mockDark = false;
const mockJourney = jest.fn();
const mockNavigate = jest.fn();
const mockParams: { code?: string; view?: string; returnCode?: string; startSetup?: boolean } = {};
jest.mock('../../src/modules/services/api/MutualFundInvestAPI', () => ({
  toMFError: (e: Error) => e,
  searchSchemes: async () => [{ scheme_code: 'DEMO', purchase_allowed: 'Y' }],
  getPortfolio: async () => ({
    holdings: [
      {
        scheme_code: 'DEMO',
        scheme_name: 'Demo fund',
        current_value: 120,
        invested: 100,
        gain: 20,
        units: 2,
        folio_no: '1',
      },
    ],
    totals: { invested: 100, current_value: 120, gain: 20, gain_percent: 20 },
    notes: [],
  }),
  listPlans: async () => [
    {
      plan_type: 'SIP',
      id: 7,
      frequency: 'MONTHLY',
      amount: '500',
      status: 'REGISTERED',
      scheme_code: 'Demo SIP',
    },
  ],
  getFund: async () => ({
    name: 'Demo fund',
    scheme_code: 'DEMO',
    purchase_allowed: true,
    sip: [{ frequency: 'MONTHLY', min_amount: 100 }],
    returns: { '3y': 4.5 },
  }),
  getNav: async () => ({
    points: [
      { date: '2026-11-01', nav: 20 },
      { date: '2026-12-01', nav: 21 },
    ],
  }),
  marketStatus: async () => ({ available: false }),
  getFunds: async () => ({ funds: [], total: 0 }),
  getCategories: async () => [],
  getCollections: async () => [],
  getWatchlist: async () => [
    { scheme_code: 'DEMO', name: 'Demo saved fund', returns: { '1y': 2.5, '3y': -1, '5y': null } },
  ],
  getDue: async () => ({
    counts: { total: 1 },
    actions: [],
    sips: [{ plan_id: 1, amount: '500', scheme_name: 'Demo monthly', due_date: '2027-01-01' }],
    mandates_expiring: [],
  }),
  getRecommended: async () => ({
    disclaimer: 'Past performance disclaimer',
    shelves: [
      {
        key: 'core',
        title: 'Core',
        ranked_by: '1-year return',
        funds: [{ scheme_code: 'ABC', name: 'Demo fund', returns: { '1y': null } }],
      },
    ],
  }),
  getJourney: () => mockJourney(),
}));
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({ params: mockParams }),
  useNavigation: () => ({
    isFocused: () => true,
    navigate: mockNavigate,
    setParams: jest.fn(),
    addListener: () => () => {},
  }),
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
  Ellipse: 'Ellipse',
  Polyline: 'Polyline',
  Circle: 'Circle',
  Line: 'Line',
}));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ bottom: 0, top: 0 }),
}));
jest.mock('../../src/modules/ecommerce/constants/heading/OrderHeading', () => 'OrderHeading');
jest.mock('../../src/bottombar/BottomTabsInsetContext', () => ({ useBottomTabsInset: () => 0 }));
jest.mock('../../src/modules/services/utils/useServicesTheme', () => ({
  useServicesTheme: () => ({ isDark: mockDark, colors: {} }),
}));

async function renderJourney(ready: boolean) {
  mockJourney.mockResolvedValueOnce({
    account: { status: ready ? 'ACTIVE' : 'REGISTERED' },
    ready_to_invest: ready,
    next_step: ready ? null : { key: 'ACTIVATION' },
    steps: [
      { key: 'CONSENT', state: 'INCLUDED' },
      { key: 'ACTIVATION', state: ready ? 'DONE' : 'IN_PROGRESS' },
    ],
  });
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(<Home />);
  });
  const screen = tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .join(' ');
  act(() => tree.unmount());
  return screen;
}

it('allows browsing while activation is pending and skips included consent', async () => {
  const screen = await renderJourney(false);
  expect(screen).toContain('All Mutual Funds');
  expect(screen).toContain('Dashboard');
  expect(screen).toContain('SIPs');
  expect(screen).toContain('Watchlist');
  expect(screen).toContain('Plan a monthly SIP');
  expect(screen).toContain('Check status');
  expect(screen).toContain('Correct account details');
  expect(screen).toContain('Portfolio');
  expect(screen).toContain('Activity');
  expect(screen).toContain('Demo monthly');
  expect(screen).toContain('Demo fund');
  expect(screen).toContain('Past performance disclaimer');
  expect(screen).toContain('1-year return');
  expect(screen).not.toContain('Confirm your account opening form');
  expect(screen).not.toContain('Bank accounts');
});

it('shows portfolio and activity for active accounts', async () => {
  const screen = await renderJourney(true);
  expect(screen).toContain('Portfolio');
  expect(screen).toContain('Activity');
  expect(screen).not.toContain('Complete your setup');
});

it('returns to the selected fund after activation without placing an order', async () => {
  mockParams.returnCode = 'DEMO-GR';
  await renderJourney(true);
  expect(mockNavigate).toHaveBeenCalledWith('MFFund', { code: 'DEMO-GR' });
  delete mockParams.returnCode;
});

it('distinguishes an empty catalogue from a saved fund and preserves unavailable returns', async () => {
  let tree!: TestRenderer.ReactTestRenderer;
  const labels = () =>
    tree.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' ');
  await act(async () => {
    tree = TestRenderer.create(<MFSchemesScreen />);
  });
  expect(labels()).toContain('No regular funds available');
  act(() => tree.unmount());
  mockParams.view = 'saved';
  await act(async () => {
    tree = TestRenderer.create(<MFSchemesScreen />);
  });
  expect(labels()).toContain('Demo saved fund');
  const cycle = () =>
    act(() =>
      tree.root
        .findAllByType(TouchableOpacity)
        .find(n => n.findAllByType(Text).some(x => String(x.props.children).includes('Returns')))!
        .props.onPress(),
    );
  expect(labels()).toContain('-1.00%');
  cycle();
  expect(labels()).toContain('+2.50%');
  cycle();
  expect(labels()).toContain('NA');
  act(() => tree.unmount());
  delete mockParams.view;
});

describe.each([true, false])('MF dark mode %s', dark => {
  beforeEach(() => {
    mockDark = dark;
    mockJourney.mockResolvedValue({ ready_to_invest: true, steps: [], account: { status: 'ACTIVE' } });
  });
  afterEach(() => {
    mockDark = false;
  });
  it('renders the dashboard, SIP overview and fund actions', async () => {
    for (const [el, labels] of [
      [<MFPortfolio />, ['HOLDINGS', 'Total returns']],
      [<MFSips />, ['MONTHLY SIP AMOUNT', 'Demo SIP']],
      [<MFFund />, ['4.5%', 'One-time', 'Start SIP', 'Peer comparison']],
    ] as const) {
      let tree!: TestRenderer.ReactTestRenderer;
      await act(async () => {
        tree = TestRenderer.create(el);
      });
      const visible = tree.root
        .findAllByType(Text)
        .map(x => x.props.children)
        .join(' ');
      labels.forEach(label => expect(visible).toContain(label));
      act(() => tree.unmount());
    }
  });
});

it('keeps collections and tools when journey is unavailable', async () => {
  mockJourney.mockRejectedValueOnce(new Error('Offline'));
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(<Home />);
  });
  const visible = tree.root
    .findAllByType(Text)
    .map(x => x.props.children)
    .join(' ');
  expect(visible).toContain('Offline');
  expect(visible).toContain('Collections');
  expect(visible).toContain('SIP calculator');
  act(() => tree.unmount());
});
it('changes chart period and forwards the selected investment mode to checkout', async () => {
  mockJourney.mockResolvedValueOnce({ ready_to_invest: true, steps: [] });
  mockParams.code = 'DEMO';
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(<MFFund />);
  });
  const tap = async (label: string) => {
    const el = tree.root
      .findAllByType(TouchableOpacity)
      .find(n => n.findAllByType(Text).some(x => x.props.children === label));
    await act(async () => {
      await el!.props.onPress();
    });
  };
  await tap('ALL');
  expect(
    tree.root
      .findAllByType(Text)
      .map(x => x.props.children)
      .join(' '),
  ).toContain('5%');
  for (const [label, mode] of [
    ['One-time', 'LUMPSUM'],
    ['Start SIP', 'SIP'],
  ]) {
    await tap(label);
    expect(mockNavigate).toHaveBeenLastCalledWith('MFBuy', expect.objectContaining({ initialMode: mode }));
  }
  act(() => tree.unmount());
  delete mockParams.code;
});
