import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { MFSchemesScreen } from '../../src/modules/services/component/mutualfund/invest/Planner';
import Home from '../../src/modules/services/component/mutualfund/invest/MFInvestHome';

const mockJourney = jest.fn();
const mockNavigate = jest.fn();
const mockParams: { view?: string; returnCode?: string; startSetup?: boolean } = {};
jest.mock('../../src/modules/services/api/MutualFundInvestAPI', () => ({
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
jest.mock('react-native-svg', () => 'Svg');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ bottom: 0, top: 0 }),
}));
jest.mock('../../src/modules/ecommerce/constants/heading/OrderHeading', () => 'OrderHeading');
jest.mock('../../src/bottombar/BottomTabsInsetContext', () => ({ useBottomTabsInset: () => 0 }));
jest.mock('../../src/modules/services/utils/useServicesTheme', () => ({
  useServicesTheme: () => ({ colors: {} }),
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
  expect(screen).toContain('Explore funds');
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
  expect(labels()).toContain('+2.50%');
  expect(labels()).toContain('-1.00%');
  expect(labels()).toContain('NA');
  act(() => tree.unmount());
  delete mockParams.view;
});
