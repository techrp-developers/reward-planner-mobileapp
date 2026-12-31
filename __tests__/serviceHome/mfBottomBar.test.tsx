import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import MFBottomBar from '../../src/modules/services/component/mutualfund/MFBottomBar';

const mockNavigate = jest.fn();
let mockDark = false;
let mockTyping = false;
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: mockNavigate }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 27 }) }));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('../../src/modules/services/utils/useServicesTheme', () => ({
  useServicesTheme: () => ({ isDark: mockDark }),
}));
jest.mock('../../src/bottombar/hooks/useKeyboardVisibility', () => ({
  useKeyboardVisibility: () => ({ visible: mockTyping }),
}));

it.each([true, false])('renders safe-area navigation, dark mode %s', dark => {
  mockDark = dark;
  mockTyping = false;
  mockNavigate.mockClear();
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<MFBottomBar active="MFInvestHome" />);
  });
  const style = StyleSheet.flatten(tree.root.findAllByType(View)[0].props.style);
  expect(style.paddingBottom).toBe(27);
  expect(style.backgroundColor).toBe(dark ? '#17191A' : '#FFFFFF');
  const tabs = tree.root.findAllByType(TouchableOpacity);
  expect(tabs.filter(t => t.props.accessibilityState.selected).map(t => t.props.accessibilityLabel)).toEqual([
    'Mutual Funds',
  ]);
  tabs.forEach(t => t.props.onPress());
  expect(mockNavigate.mock.calls).toEqual([
    ['Home'],
    ['MutualFundCalculators'],
    ['MFInvestHome'],
    ['MFActivity'],
  ]);
  mockTyping = true;
  act(() => {
    tree.update(<MFBottomBar active="MFActivity" />);
  });
  expect(tree.toJSON()).toBeNull();
  act(() => tree.unmount());
});
