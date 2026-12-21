import React from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import ExploreModule from '../src/modules/dashboard/explore/ExploreModule';
import {
  extractProductCategories,
  matchByKeywords,
} from '../src/modules/dashboard/explore/exploreNavigation';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockCanGoBack = jest.fn(() => true);
let mockIsDark = false;

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 16, left: 0 }),
}));

jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    canGoBack: mockCanGoBack,
  }),
}));

jest.mock('../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({
    isDark: mockIsDark,
    theme: {
      background: mockIsDark ? '#000000' : '#FFFFFF',
      text: mockIsDark ? '#FFFFFF' : '#111827',
    },
  }),
}));

const mockGetAllServiceCategories = jest.fn();
const mockGetServiceByCategory = jest.fn();
const mockFetchAllCategories = jest.fn();
const mockFetchCategoriesScreenAll = jest.fn();
const mockFetchSearchSuggestions = jest.fn();
const mockPrefetchService = jest.fn();

jest.mock('../src/modules/services/api/ServiceAPI', () => ({
  getAllServiceCategories: () => mockGetAllServiceCategories(),
  getServiceByCategory: (id: number) => mockGetServiceByCategory(id),
}));

jest.mock('../src/modules/services/utils/serviceCache', () => ({
  prefetchService: (id: number) => mockPrefetchService(id),
}));

jest.mock('../src/modules/ecommerce/api/ProductApi', () => ({
  fetchAllCategories: () => mockFetchAllCategories(),
  fetchCategoriesScreenAll: () => mockFetchCategoriesScreenAll(),
  fetchSearchSuggestions: (q: string) => mockFetchSearchSuggestions(q),
}));

function collectText(node: TestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  node.findAll(() => true).forEach(el => {
    el.children.forEach(c => {
      if (typeof c === 'string' || typeof c === 'number') parts.push(String(c));
    });
  });
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function findTouchablesByLabel(
  root: TestRenderer.ReactTestInstance,
  label: string,
): TestRenderer.ReactTestInstance[] {
  return root.findAll(
    node =>
      node.type === TouchableOpacity && node.props.accessibilityLabel === label,
  );
}

function findByAccessibilityLabel(
  root: TestRenderer.ReactTestInstance,
  label: string,
): TestRenderer.ReactTestInstance {
  const matches = findTouchablesByLabel(root, label);
  if (matches.length === 0) {
    throw new Error(`Expected interactive TouchableOpacity for "${label}"`);
  }
  return matches[0];
}

describe('ExploreModule dashboard home experience', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsDark = false;
    mockCanGoBack.mockReturnValue(true);
    mockGetAllServiceCategories.mockResolvedValue([
      { id: 101, name: 'Government Documents', display_type: 'list' },
      { id: 102, name: 'Tax Filing', display_type: 'direct' },
      { id: 103, name: 'Insurance', display_type: 'list' },
    ]);
    mockGetServiceByCategory.mockResolvedValue({
      success: true,
      type: 'direct',
      service: { id: 501, name: 'Income Tax Return' },
      category: { id: 102, name: 'Tax Filing' },
      variants: [],
    });
    mockFetchCategoriesScreenAll.mockResolvedValue({
      data: [
        { id: 201, name: 'Beauty & Personal Care', subcategories: [] },
        { id: 202, name: 'Electronics', subcategories: [] },
        {
          id: 203,
          name: 'Home & Kitchen',
          subcategories: [{ id: 2031, name: 'Home Appliances' }],
        },
      ],
    });
    mockFetchAllCategories.mockResolvedValue({ data: [] });
    mockFetchSearchSuggestions.mockResolvedValue({ suggestions: [] });
  });

  it('navigates Discover Services, Discover Products, Wellness, and Bus Booking while keeping static tiles non-navigable', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<ExploreModule />);
      await Promise.resolve();
    });

    const renderedText = collectText(tree.root);
    expect(renderedText).toContain('Discover Services');
    expect(renderedText).toContain('Essentials');
    expect(renderedText).toContain('Discover Products');
    expect(renderedText).toContain('Discover Health');
    expect(renderedText).toContain('Travel & Play');
    expect(renderedText).toContain('Mutual Fund');
    expect(renderedText).toContain('Govt Doc');
    expect(renderedText).toContain('Insurance');
    expect(renderedText).toContain('Tax Filing');
    expect(renderedText).toContain('Laundry');
    expect(renderedText).toContain('Salon');
    expect(renderedText).toContain('House Cleaning');
    expect(renderedText).not.toContain('Car/Bike Washes');
    expect(renderedText).toContain('Cleaning & Restoration');
    expect(renderedText.indexOf('Cleaning & Restoration')).toBeLessThan(renderedText.indexOf('Laundry'));
    expect(renderedText).toContain('Beauty');
    expect(renderedText).toContain('Electronics');
    expect(renderedText).toContain('Fashion');
    expect(renderedText).toContain('Home Appliances');
    expect(renderedText).toContain('Labs');
    expect(renderedText).toContain('Gym');
    expect(renderedText).toContain('Consultancy');
    expect(renderedText).toContain('Wellness');
    expect(renderedText).toContain('Bus Booking');
    expect(renderedText).toContain('Turf Booking');

    const rootView = tree.root.findAllByType(View)[0];
    expect(rootView.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: '#FFFFFF' }),
      ]),
    );

    expect(tree.root.findAllByType(Image)).toHaveLength(19);

    // Static sections must not render navigation touchables
    for (const staticLabel of [
      'View All Essentials',
      'Laundry',
      'Saloon',
      'House Cleaning',
      'Gym',
      'Consultancy',
      'Turf Booking',
    ]) {
      expect(findTouchablesByLabel(tree.root, staticLabel)).toHaveLength(0);
    }

    act(() => {
      findByAccessibilityLabel(tree.root, 'Cleaning & Restoration').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ServicesModule',
      params: { screen: 'CleaningRestorationCategories', params: undefined },
      moduleName: 'Services',
    });

    // Discover Services -> Services Module routes using real id / name / display_type
    await act(async () => {
      findByAccessibilityLabel(tree.root, 'Mutual Fund').props.onPress();
      await Promise.resolve();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ServicesModule',
      params: { screen: 'MutualFundCalculators', params: undefined },
      moduleName: 'Services',
    });

    await act(async () => {
      findByAccessibilityLabel(tree.root, 'Govt Doc').props.onPress();
      await Promise.resolve();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ServicesModule',
      params: {
        screen: 'Government_Document_Screen',
        params: { categoryId: 101 },
      },
      moduleName: 'Services',
    });

    await act(async () => {
      findByAccessibilityLabel(tree.root, 'Insurance').props.onPress();
      await Promise.resolve();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ServicesModule',
      params: {
        screen: 'Government_Document_Screen',
        params: { categoryId: 103 },
      },
      moduleName: 'Services',
    });

    await act(async () => {
      findByAccessibilityLabel(tree.root, 'Tax Filing').props.onPress();
      await Promise.resolve();
    });
    expect(mockPrefetchService).toHaveBeenCalledWith(501);
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ServicesModule',
      params: {
        screen: 'ServiceDescription',
        params: { serviceId: 501, categoryId: 102, title: 'Tax Filing' },
      },
      moduleName: 'Services',
    });

    // Discover Products -> Ecommerce Module (top-level category + subcategory + fallback)
    await act(async () => {
      findByAccessibilityLabel(tree.root, 'Beauty').props.onPress();
      await Promise.resolve();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ProductModule',
      params: {
        screen: 'Category',
        params: { categoryId: 201, title: 'Beauty & Personal Care' },
      },
      moduleName: 'Product',
    });

    await act(async () => {
      findByAccessibilityLabel(tree.root, 'Home Appliances').props.onPress();
      await Promise.resolve();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ProductModule',
      params: {
        screen: 'Category',
        params: {
          categoryId: 203,
          title: 'Home & Kitchen',
          subcategoryId: 2031,
          subcategoryTitle: 'Home Appliances',
        },
      },
      moduleName: 'Product',
    });

    await act(async () => {
      findByAccessibilityLabel(tree.root, 'Fashion').props.onPress();
      await Promise.resolve();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ProductModule',
      params: { screen: 'CategoriesScreen', params: undefined },
      moduleName: 'Product',
    });

    // Discover Health
    act(() => {
      findByAccessibilityLabel(tree.root, 'Labs').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('LabStack', {
      screen: 'LabWidget', params: { title: 'Labs' },
    });
    act(() => {
      findByAccessibilityLabel(tree.root, 'Wellness').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('WellnessStack', {
      screen: 'WellnessHome',
    });

    // Travel & Play -> Only Bus Booking navigates
    act(() => {
      findByAccessibilityLabel(tree.root, 'Bus Booking').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'DineOutModule',
      params: { moduleName: 'DineOut' },
      moduleName: 'DineOut',
    });

    act(() => {
      findByAccessibilityLabel(tree.root, 'Back to Dashboard').props.onPress();
    });
    expect(mockGoBack).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
  });

  it('renders pure black surface, dark gradients, and Discover Products View All in dark theme', async () => {
    mockIsDark = true;
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<ExploreModule />);
      await Promise.resolve();
    });

    const rootView = tree.root.findAllByType(View)[0];
    expect(rootView.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: '#000000' }),
      ]),
    );

    expect(tree.root.findAllByType(Image)).toHaveLength(19);

    const viewAllProducts = findByAccessibilityLabel(
      tree.root,
      'View All Discover Products',
    );
    act(() => {
      viewAllProducts.props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('Home', {
      screen: 'ProductModule',
      params: { screen: 'Home', params: undefined },
      moduleName: 'Product',
    });

    act(() => {
      tree.unmount();
    });
  });

  it('extracts product categories and matches by priority keywords safely', () => {
    expect(extractProductCategories({ data: [{ id: 1, name: 'Audio' }] })).toEqual([
      { id: 1, name: 'Audio' },
    ]);
    expect(
      extractProductCategories({ categories: [{ category_id: 2, category_name: 'Beauty' }] }),
    ).toEqual([{ category_id: 2, category_name: 'Beauty' }]);
    expect(extractProductCategories(null)).toEqual([]);

    const matched = matchByKeywords(
      [{ name: 'Home Decor' }, { name: 'Home Appliances' }],
      x => x.name,
      ['home appliances', 'appliances', 'home'],
    );
    expect(matched?.name).toBe('Home Appliances');
  });
});
