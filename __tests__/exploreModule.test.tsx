import React from 'react';
import { Image, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TestRenderer, { act } from 'react-test-renderer';
import ExploreModule from '../src/modules/dashboard/explore/ExploreModule';
import {
  computeSectionHoverIndex,
  computeSlotTopY,
} from '../src/modules/dashboard/explore/DraggableSectionList';
import { computeTileTargetIndex } from '../src/modules/dashboard/explore/EditableTileRow';
import {
  DEFAULT_SECTION_ORDER,
  DEFAULT_TILE_ORDER,
  getExploreLayoutStorageKey,
  loadExploreLayout,
  moveArrayItem,
  normalizeExploreLayout,
  resetExploreLayout,
  saveExploreLayout,
} from '../src/modules/dashboard/explore/exploreLayoutPrefs';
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

function makeTouchEvent(
  prevX: number,
  prevY: number,
  x: number,
  y: number,
  ts: number,
) {
  return {
    nativeEvent: { touches: [{ pageX: x, pageY: y }] },
    touchHistory: {
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: ts,
      touchBank: [
        {
          touchActive: true,
          currentPageX: x,
          currentPageY: y,
          previousPageX: prevX,
          previousPageY: prevY,
          currentTimeStamp: ts,
          previousTimeStamp: Math.max(0, ts - 16),
        },
      ],
    },
  };
}

function findPanContainer(
  node: TestRenderer.ReactTestInstance,
): TestRenderer.ReactTestInstance {
  let cursor: TestRenderer.ReactTestInstance | null = node.parent;
  while (cursor) {
    if (
      typeof cursor.props?.onMoveShouldSetResponderCapture === 'function' &&
      typeof cursor.props?.onResponderMove === 'function'
    ) {
      return cursor;
    }
    cursor = cursor.parent;
  }
  throw new Error('Expected ancestor Animated.View with PanResponder handlers');
}

function runDirectPanDrag(
  panNode: TestRenderer.ReactTestInstance,
  deltaX: number,
  deltaY: number,
  startX = 120,
  startY = 400,
) {
  act(() => {
    panNode.props.onStartShouldSetResponderCapture?.(
      makeTouchEvent(startX, startY, startX, startY, 100),
    );
    const claimed = panNode.props.onMoveShouldSetResponderCapture?.(
      makeTouchEvent(startX, startY, startX + 2, startY + 2, 200),
    );
    if (!claimed) {
      throw new Error('Expected PanResponder to capture armed drag after long-press');
    }
    panNode.props.onResponderGrant?.(
      makeTouchEvent(startX, startY, startX + 2, startY + 2, 200),
    );
  });

  act(() => {
    panNode.props.onResponderMove?.(
      makeTouchEvent(
        startX + 2,
        startY + 2,
        startX + 2 + deltaX,
        startY + 2 + deltaY,
        240,
      ),
    );
  });

  act(() => {
    panNode.props.onResponderRelease?.(
      makeTouchEvent(
        startX + 2 + deltaX,
        startY + 2 + deltaY,
        startX + 2 + deltaX,
        startY + 2 + deltaY,
        280,
      ),
    );
  });
}

describe('ExploreModule dashboard home experience', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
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
      'Consultancy',
      'Turf Booking',
    ]) {
      expect(findTouchablesByLabel(tree.root, staticLabel)).toHaveLength(0);
    }

    act(() => {
      findByAccessibilityLabel(tree.root, 'Cleaning & Restoration').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('CleaningRestorationStack');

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
      findByAccessibilityLabel(tree.root, 'View All Discover Health').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('LabStack', {
      screen: 'HealthHome',
    });
    act(() => {
      findByAccessibilityLabel(tree.root, 'Labs').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('LabStack', {
      screen: 'LabWidget', params: { title: 'Labs' },
    });
    act(() => {
      findByAccessibilityLabel(tree.root, 'Gym').props.onPress();
    });
    expect(mockNavigate).toHaveBeenCalledWith('LabStack', {
      screen: 'LabWidget', params: { title: 'Gym', widgetType: 'gym' },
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

  it('normalizes, reorders, and persists Explore layout preferences per user', async () => {
    const movedSections = moveArrayItem(DEFAULT_SECTION_ORDER, 2, 0);
    expect(movedSections[0]).toBe('essentials');
    expect(movedSections[1]).toBe('discover_services');

    const movedServices = moveArrayItem(DEFAULT_TILE_ORDER.discover_services, 2, 0);
    expect(movedServices).toEqual([
      'insurance',
      'mutual_fund',
      'govt_doc',
      'tax_filing',
    ]);

    const normalized = normalizeExploreLayout({
      sectionOrder: ['essentials', 'essentials', 'bogus_section'],
      tileOrder: { discover_services: ['insurance', 'invalid_tile'] },
    });
    expect(normalized.sectionOrder).toEqual([
      'essentials',
      'discover_services',
      'discover_products',
      'discover_health',
      'travel_play',
    ]);
    expect(normalized.tileOrder.discover_services).toEqual([
      'insurance',
      'mutual_fund',
      'govt_doc',
      'tax_filing',
    ]);

    expect(getExploreLayoutStorageKey(77)).toContain('77');
    await saveExploreLayout(normalized, 77);
    const loaded = await loadExploreLayout(77);
    expect(loaded.sectionOrder[0]).toBe('essentials');
    expect(loaded.tileOrder.discover_services[0]).toBe('insurance');

    const afterReset = await resetExploreLayout(77);
    expect(afterReset.sectionOrder).toEqual(DEFAULT_SECTION_ORDER);
    expect(afterReset.tileOrder.discover_services).toEqual(
      DEFAULT_TILE_ORDER.discover_services,
    );
  });

  it('calculates section and tile drag target indices across variable heights and card widths', () => {
    const frames = [
      { y: 0, height: 140 },
      { y: 168, height: 140 },
      { y: 336, height: 170 },
      { y: 534, height: 140 },
      { y: 702, height: 270 },
    ];
    // Leading-edge overlap swaps Discover Services down into slot 1 with ~85px drag
    expect(computeSectionHoverIndex(frames, 0, 85)).toBe(1);
    expect(computeSectionHoverIndex(frames, 0, 30)).toBe(0);
    // Essentials (index 2, top = 336) dragged up past index 0 (upThreshold = 88)
    expect(computeSectionHoverIndex(frames, 2, -365)).toBe(0);
    // Essentials dragged slightly up across Products only (upThreshold = 256)
    expect(computeSectionHoverIndex(frames, 2, -210)).toBe(1);
    // Discover Services (index 0) dragged down past Travel & Play (downThreshold = 754)
    expect(computeSectionHoverIndex(frames, 0, 790)).toBe(4);

    expect(computeSlotTopY(frames, 0, 1, 28)).toBe(168);
    expect(computeSlotTopY(frames, 2, 0, 28)).toBe(0);

    expect(computeTileTargetIndex(2, -195, 95, 4)).toBe(0);
    expect(computeTileTargetIndex(0, 290, 95, 4)).toBe(3);
  });

  it('reorders whole sections and individual tiles directly via long-press drag-and-drop without buttons or arrows', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(<ExploreModule />);
      await Promise.resolve();
      await Promise.resolve();
    });

    // No mode toggle button, Done/Reset bar, or up/down section arrow buttons
    for (const forbiddenLabel of [
      'Customize Explore layout',
      'Finish customizing layout',
      'Done editing layout',
      'Reset default layout',
      'Move Essentials up',
      'Move Essentials down',
    ]) {
      expect(findTouchablesByLabel(tree.root, forbiddenLabel)).toHaveLength(0);
    }

    // Populate measured section frames on the PanResponder section slots
    const panSections = tree.root.findAll(
      node =>
        node.type === View &&
        typeof node.props?.onLayout === 'function' &&
        typeof node.props?.onMoveShouldSetResponderCapture === 'function',
    );
    expect(panSections).toHaveLength(5);
    const mockFrames = [
      { y: 0, height: 140 },
      { y: 168, height: 140 },
      { y: 336, height: 170 },
      { y: 534, height: 140 },
      { y: 702, height: 270 },
    ];
    act(() => {
      panSections.forEach((sec, idx) => {
        sec.props.onLayout({ nativeEvent: { layout: mockFrames[idx] } });
      });
    });

    // Dragging without long-press must NOT hijack ScrollView
    expect(
      panSections[2].props.onMoveShouldSetResponderCapture?.(
        makeTouchEvent(100, 400, 100, 200, 120),
      ),
    ).toBe(false);

    // 1. Long-press Essentials heading and drag up past Discover Services
    const headerPressables = tree.root.findAll(
      node =>
        typeof node.props?.onLongPress === 'function' &&
        node.props?.accessibilityHint === 'Long press and drag to reorder section' &&
        collectText(node).includes('Essentials'),
    );
    expect(headerPressables.length).toBeGreaterThan(0);
    const essentialsHeaderPressable = headerPressables[0];
    const essentialsSectionPan = findPanContainer(essentialsHeaderPressable);

    act(() => {
      essentialsHeaderPressable.props.onLongPress();
    });
    // First drag Essentials (index 2) into slot 1 between Discover Services and Discover Products
    runDirectPanDrag(essentialsSectionPan, 0, -210);

    const textBetweenServicesAndProducts = collectText(tree.root);
    expect(textBetweenServicesAndProducts.indexOf('Discover Services')).toBeLessThan(
      textBetweenServicesAndProducts.indexOf('Essentials'),
    );
    expect(textBetweenServicesAndProducts.indexOf('Essentials')).toBeLessThan(
      textBetweenServicesAndProducts.indexOf('Discover Products'),
    );

    // Confirm uniform top/bottom section gaps across reordered slots 0..3
    const reorderedSectionSlots = tree.root.findAll(
      node =>
        node.type === View &&
        typeof node.props?.onLayout === 'function' &&
        typeof node.props?.onMoveShouldSetResponderCapture === 'function',
    );
    const marginGaps = reorderedSectionSlots.slice(0, 4).map(slot => {
      const flat = Array.isArray(slot.props.style)
        ? Object.assign({}, ...slot.props.style.filter(Boolean))
        : slot.props.style;
      return flat.marginBottom;
    });
    expect(new Set(marginGaps).size).toBe(1);

    // Now drag Essentials from slot 1 to slot 0 above Discover Services
    const essentialsAtSlotOne = tree.root.findAll(
      node =>
        typeof node.props?.onLongPress === 'function' &&
        node.props?.accessibilityHint === 'Long press and drag to reorder section' &&
        collectText(node).includes('Essentials'),
    )[0];
    act(() => {
      essentialsAtSlotOne.props.onLongPress();
    });
    runDirectPanDrag(findPanContainer(essentialsAtSlotOne), 0, -200);

    const textAfterSectionDrop = collectText(tree.root);
    expect(textAfterSectionDrop.indexOf('Essentials')).toBeLessThan(
      textAfterSectionDrop.indexOf('Discover Services'),
    );

    // 2. Long-press Insurance tile and drag left past Mutual Fund to slot 0
    // (default Jest window width is 750, so each 4-col slot step is ~177px)
    const insuranceTouchable = findByAccessibilityLabel(tree.root, 'Insurance');
    const insuranceTilePan = findPanContainer(insuranceTouchable);

    act(() => {
      insuranceTouchable.props.onLongPress();
    });
    runDirectPanDrag(insuranceTilePan, -380, 0);

    const textAfterTileDrop = collectText(tree.root);
    expect(textAfterTileDrop.indexOf('Insurance')).toBeLessThan(
      textAfterTileDrop.indexOf('Mutual Fund'),
    );

    // Partial section drag released below threshold must settle back to translateY = 0 without freezing
    const firstHeader = tree.root.findAll(
      node =>
        typeof node.props?.onLongPress === 'function' &&
        node.props?.accessibilityHint === 'Long press and drag to reorder section' &&
        collectText(node).includes('Essentials'),
    )[0];
    const firstPan = findPanContainer(firstHeader);
    act(() => {
      firstHeader.props.onLongPress();
    });
    runDirectPanDrag(firstPan, 0, 30);
    act(() => {
      tree.update(<ExploreModule />);
    });
    const settledFirstHeader = tree.root.findAll(
      node =>
        typeof node.props?.onLongPress === 'function' &&
        node.props?.accessibilityHint === 'Long press and drag to reorder section' &&
        collectText(node).includes('Essentials'),
    )[0];
    const settledStyle = findPanContainer(settledFirstHeader).props.style;
    expect(settledStyle).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          transform: expect.arrayContaining([
            expect.objectContaining({ translateY: 0 }),
          ]),
        }),
      ]),
    );

    // 3. Coming-soon tile supports long-press drag without turning into a navigation TouchableOpacity
    const laundryNodes = tree.root.findAll(
      node =>
        node.type !== TouchableOpacity &&
        typeof node.props?.onLongPress === 'function' &&
        node.props?.accessibilityLabel === 'Laundry, coming soon',
    );
    expect(laundryNodes.length).toBeGreaterThan(0);
    const laundryPressable = laundryNodes[0];
    expect(laundryPressable.props.onPress).toBeUndefined();
    act(() => {
      laundryPressable.props.onLongPress();
      laundryPressable.props.onPressOut?.({ nativeEvent: { touches: [] } });
    });

    await act(async () => {
      tree.unmount();
    });

    // 4. Remount and confirm reordered section & tile positions persisted
    let reloaded!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      reloaded = TestRenderer.create(<ExploreModule />);
      await Promise.resolve();
      await Promise.resolve();
    });

    const persistedText = collectText(reloaded.root);
    expect(persistedText.indexOf('Essentials')).toBeLessThan(
      persistedText.indexOf('Discover Services'),
    );
    expect(persistedText.indexOf('Insurance')).toBeLessThan(
      persistedText.indexOf('Mutual Fund'),
    );

    // Tapping moved Insurance tile navigates normally
    await act(async () => {
      findByAccessibilityLabel(reloaded.root, 'Insurance').props.onPress();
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
      reloaded.unmount();
    });
  });
});
