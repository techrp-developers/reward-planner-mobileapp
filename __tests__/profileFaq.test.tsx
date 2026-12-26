import React from 'react';
import { ScrollView } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import FAQScreen, { APP_FAQS } from '../src/modules/ecommerce/profile/FAQScreen';

const mockGoBack = jest.fn();
const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: mockNavigate }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 16, left: 0 }),
}));

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

jest.mock('../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({
    isDark: false,
    theme: { background: '#FFFFFF', text: '#111827', secondaryText: '#6B7280' },
  }),
}));

function extractNodeText(
  child: TestRenderer.ReactTestInstance | string | number,
): string {
  if (typeof child === 'string' || typeof child === 'number') {
    return String(child);
  }
  const inner = child.children.map((c) => extractNodeText(c)).join('');
  return child.type === 'View' || child.type === 'RCTScrollView'
    ? `${inner} `
    : inner;
}

function collectText(node: TestRenderer.ReactTestInstance): string {
  return extractNodeText(node).replace(/\s+/g, ' ').trim();
}

describe('FAQScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('contains all 9 ordered FAQs with Services-specific booking copy in Q3 and no replay text in Q1', () => {
    expect(APP_FAQS).toHaveLength(9);
    expect(APP_FAQS[0].question).toBe('How do I explore app services?');
    expect(APP_FAQS[0].question).not.toContain('replay the Home screen guide');
    expect(APP_FAQS[1].question).toContain('daily steps synced');
    expect(APP_FAQS[2].question).toContain('book a service or package bundle');
    expect(APP_FAQS[2].answer).toContain('Services');
    expect(APP_FAQS[2].answer).not.toContain('Laundry');
    expect(APP_FAQS[2].answer).not.toContain('Salon');
  });

  it('shows all questions collapsed initially and toggles each answer on press', () => {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
      tree = TestRenderer.create(<FAQScreen />);
    });

    const initialText = collectText(tree.root);
    expect(initialText).not.toContain('Quick Answers');
    expect(initialText).not.toContain('01');
    expect(initialText).not.toContain('02');
    const faqTitle = tree.root.findByProps({ children: 'FAQs' });
    expect(faqTitle.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: '#DC2626' })]),
    );
    APP_FAQS.forEach((item) => {
      expect(initialText).toContain(item.question);
      expect(initialText).not.toContain(item.answer);
    });
    expect(tree.root.findAllByProps({ name: 'plus' })).toHaveLength(APP_FAQS.length);
    expect(tree.root.findAllByProps({ name: 'minus' })).toHaveLength(0);
    expect(tree.root.findAllByProps({ name: 'chevron-down' })).toHaveLength(0);

    const q1Btn = tree.root.findByProps({
      accessibilityLabel: APP_FAQS[0].question,
    });
    act(() => {
      q1Btn.props.onPress();
    });
    expect(tree.root.findByProps({ children: 'Bus Booking' }).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: '#DC2626' })]),
    );
    expect(tree.root.findByProps({ children: 'Products' }).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: '#CA8A04' })]),
    );
    const servicesSpans = tree.root.findAllByProps({ children: 'Services' });
    expect(servicesSpans.length).toBeGreaterThanOrEqual(2);
    servicesSpans.forEach((node) => {
      expect(node.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#2563EB' })]),
      );
    });
    expect(tree.root.findByProps({ children: 'Wellness' }).props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ color: '#16A34A' })]),
    );
    const skyBlueNames = ['Health', 'Labs', 'Consultancy', 'Gym'];
    skyBlueNames.forEach((label) => {
      const spans = tree.root.findAllByProps({ children: label });
      expect(spans.length).toBeGreaterThanOrEqual(1);
      spans.forEach((node) => {
        expect(node.props.style).toEqual(
          expect.arrayContaining([expect.objectContaining({ color: '#0284C7' })]),
        );
      });
    });

    const q3Btn = tree.root.findByProps({
      accessibilityLabel: APP_FAQS[2].question,
    });
    act(() => {
      q3Btn.props.onPress();
    });

    const afterExpandText = collectText(tree.root);
    expect(afterExpandText).toContain(APP_FAQS[2].answer);
    expect(afterExpandText).not.toContain(APP_FAQS[0].answer);
    expect(tree.root.findAllByProps({ name: 'minus' })).toHaveLength(1);
    expect(tree.root.findAllByProps({ name: 'plus' })).toHaveLength(APP_FAQS.length - 1);

    act(() => {
      q3Btn.props.onPress();
    });
    expect(collectText(tree.root)).not.toContain(APP_FAQS[2].answer);
    expect(tree.root.findAllByProps({ name: 'minus' })).toHaveLength(0);
    expect(tree.root.findAllByProps({ name: 'plus' })).toHaveLength(APP_FAQS.length);

    const supportBtn = tree.root.findByProps({
      accessibilityLabel: 'Contact support',
    });
    const scrollViews = tree.root.findAllByType(ScrollView);
    expect(scrollViews).toHaveLength(1);
    expect(collectText(scrollViews[0])).not.toContain('Still have a question?');
    expect(collectText(tree.root)).toContain('Still have a question?');
    act(() => {
      supportBtn.props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('HelpForm', {
      context: 'dashboard',
    });

    const backBtn = tree.root.findByProps({ accessibilityLabel: 'Back' });
    act(() => {
      backBtn.props.onPress();
    });
    expect(mockGoBack).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
  });
});
