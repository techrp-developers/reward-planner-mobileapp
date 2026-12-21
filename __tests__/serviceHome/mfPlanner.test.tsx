import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import Home from '../../src/modules/services/component/mutualfund/invest/MFInvestHome';

const mockJourney = jest.fn();
jest.mock('../../src/modules/services/api/MutualFundInvestAPI', () => ({
  getJourney: () => mockJourney(),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ addListener: () => () => {} }),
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
    steps: [{ key: 'CONSENT', state: 'INCLUDED' }, { key: 'ACTIVATION', state: ready ? 'DONE' : 'IN_PROGRESS' }],
  });
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => { tree = TestRenderer.create(<Home />); });
  const screen = tree.root.findAllByType(Text).map(node => node.props.children).join(' ');
  act(() => tree.unmount());
  return screen;
}

it('allows browsing while activation is pending and skips included consent', async () => {
  const screen = await renderJourney(false);
  expect(screen).toContain('Explore funds');
  expect(screen).toContain('Check status');
  expect(screen).not.toContain('Confirm your account opening form');
  expect(screen).not.toContain('Bank accounts');
});

it('shows portfolio and activity for active accounts', async () => {
  const screen = await renderJourney(true);
  expect(screen).toContain('Portfolio');
  expect(screen).toContain('Activity');
  expect(screen).not.toContain('Complete your setup');
});
