import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  LayoutAnimation,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import type { HealthStackParamList } from '../../navigation/types';

type NavigationProp = NativeStackNavigationProp<HealthStackParamList>;
type ScreenRouteProp = RouteProp<HealthStackParamList, 'LabTestsPackagesScreen'>;

// Left Rail Category Icons (clean native PNGs)
const WomenCatImg = require('../../assets/images/women.png');
const MenCatImg = require('../../assets/images/men.png');
const ChildrenCatImg = require('../../assets/images/children.png');
const ScanningCatImg = require('../../assets/images/scanning.png');
const FeverCatImg = require('../../assets/images/fever.png');
const CheckupsCatImg = require('../../assets/images/checkups.png');
const MyHealthCatImg = require('../../assets/images/my_health.png');
const OrgansCatImg = require('../../assets/images/organs.png');
const TestsCatImg = require('../../assets/images/tests.png');

// Right Column Filter Package Images (native PNGs / JPGs)
// 1. Women
const WomenImg1 = require('../../assets/images/womenimg1.png');
const WomenImg2 = require('../../assets/images/womenimg2.png');
const WomenImg3 = require('../../assets/images/womenimg3.png');

// 2. Men
const MenImg1 = require('../../assets/images/menimg1.png');
const MenImg2 = require('../../assets/images/menimg2.png');
const MenImg3 = require('../../assets/images/menimg3.png');

// 3. Children
const ChildImg1 = require('../../assets/images/childimg1.png');
const ChildImg2 = require('../../assets/images/childimg2.png');
const ChildImg3 = require('../../assets/images/childimg3.png');

// 4. Scanning
const ScanningImg1 = require('../../assets/images/scanningimg1.jpg');
const ScanningImg2 = require('../../assets/images/scanningimg2.jpg');
const ScanningImg3 = require('../../assets/images/scanningimg3.png');

// 5. Fever
const FeverImg1 = require('../../assets/images/fever1.jpg');
const FeverImg2 = require('../../assets/images/fever2.jpg');
const FeverImg3 = require('../../assets/images/vaccination1.png');

// 6. Checkups
const CheckupsImg1 = require('../../assets/images/packagesimg1.jpg');
const CheckupsImg2 = require('../../assets/images/packagesimg2.jpg');
const CheckupsImg3 = require('../../assets/images/packages3.jpg');

// 7. My Health
const HealthImg1 = require('../../assets/images/cbc.png');
const HealthImg2 = require('../../assets/images/lft.png');
const HealthImg3 = require('../../assets/images/vaccination2.png');

// 8. Organs
const OrganImg1 = require('../../assets/images/lft.png');
const OrganImg2 = require('../../assets/images/cbc.png');
const OrganImg3 = require('../../assets/images/scan5.png');

// 9. Tests
const TestsImg1 = require('../../assets/images/tests1.png');
const TestsImg2 = require('../../assets/images/tests2.png');
const TestsImg3 = require('../../assets/images/tests3.png');
const TestsImg4 = require('../../assets/images/tests4.png');

interface CategoryItem {
  id: string;
  title: string;
  image: any;
}

interface FilterCardItem {
  id: string;
  title: string;
  image: any;
  bgColor: string;
}

const BASE_CATEGORIES: CategoryItem[] = [
  { id: 'women', title: 'Women', image: WomenCatImg },
  { id: 'men', title: 'Men', image: MenCatImg },
  { id: 'children', title: 'Children', image: ChildrenCatImg },
  { id: 'scanning', title: 'Scanning', image: ScanningCatImg },
  { id: 'fever', title: 'Fever', image: FeverCatImg },
  { id: 'checkups', title: 'Checkups', image: CheckupsCatImg },
  { id: 'my_health', title: 'My Health', image: MyHealthCatImg },
  { id: 'organs', title: 'Organs', image: OrgansCatImg },
  { id: 'tests', title: 'Tests', image: TestsCatImg },
];

export default function LabTestsPackagesScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ScreenRouteProp>();

  const routeInitialCategory = route?.params?.initialCategory;
  const initialCat = routeInitialCategory || 'women';

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});

  // Dynamic ordering of categories: selected category automatically moves to the top!
  const [orderedCategories, setOrderedCategories] = useState<CategoryItem[]>(() => {
    const selected = BASE_CATEGORIES.find(c => c.id === initialCat);
    if (!selected) return BASE_CATEGORIES;
    const others = BASE_CATEGORIES.filter(c => c.id !== initialCat);
    return [selected, ...others];
  });

  const leftRailScrollRef = useRef<ScrollView>(null);
  const rightContentScrollRef = useRef<ScrollView>(null);

  // Track the last route param handled so manual user taps within screen aren't overridden
  const lastHandledRouteCatRef = useRef<string | undefined>(routeInitialCategory);

  // Filter package options for each category matching mockups
  const filterPackagesMap: Record<string, FilterCardItem[]> = useMemo(
    () => ({
      women: [
        { id: 'w1', title: 'Adult Women', image: WomenImg1, bgColor: '#FCE7F3' },
        { id: 'w2', title: 'Senior Women', image: WomenImg2, bgColor: '#FCE7F3' },
        { id: 'w3', title: 'Fitness', image: WomenImg3, bgColor: '#FCE7F3' },
      ],
      men: [
        { id: 'm1', title: 'Adult Men', image: MenImg1, bgColor: '#EFF6FF' },
        { id: 'm2', title: 'Senior Men', image: MenImg2, bgColor: '#EFF6FF' },
        { id: 'm3', title: 'Fitness', image: MenImg3, bgColor: '#EFF6FF' },
      ],
      children: [
        { id: 'c1', title: 'Full Body', image: ChildImg1, bgColor: '#FEF3C7' },
        { id: 'c2', title: 'Growth & Nutrition', image: ChildImg2, bgColor: '#FEF3C7' },
        { id: 'c3', title: 'Allergy & Infection', image: ChildImg3, bgColor: '#FEF3C7' },
      ],
      scanning: [
        { id: 's1', title: 'X- Ray', image: ScanningImg1, bgColor: '#E2E8F0' },
        { id: 's2', title: 'USG', image: ScanningImg2, bgColor: '#FEF3C7' },
        { id: 's3', title: 'CT Scan', image: ScanningImg3, bgColor: '#F1F5F9' },
      ],
      fever: [
        { id: 'f1', title: 'Dengue & Malaria', image: FeverImg1, bgColor: '#FFEDD5' },
        { id: 'f2', title: 'Viral & Typhoid', image: FeverImg2, bgColor: '#FFEDD5' },
        { id: 'f3', title: 'Fever Profile', image: FeverImg3, bgColor: '#FFEDD5' },
      ],
      checkups: [
        { id: 'chk1', title: 'Basic Checkup', image: CheckupsImg1, bgColor: '#CCFBF1' },
        { id: 'chk2', title: 'Full Body Active', image: CheckupsImg2, bgColor: '#CCFBF1' },
        { id: 'chk3', title: 'Comprehensive', image: CheckupsImg3, bgColor: '#CCFBF1' },
      ],
      my_health: [
        { id: 'h1', title: 'Complete Profile', image: HealthImg1, bgColor: '#F3E8FF' },
        { id: 'h2', title: 'Liver & Kidney', image: HealthImg2, bgColor: '#F3E8FF' },
        { id: 'h3', title: 'Immunity Care', image: HealthImg3, bgColor: '#F3E8FF' },
      ],
      organs: [
        { id: 'o1', title: 'Liver Care', image: OrganImg1, bgColor: '#FFE4E6' },
        { id: 'o2', title: 'Heart & Blood', image: OrganImg2, bgColor: '#FFE4E6' },
        { id: 'o3', title: 'Lungs & Chest', image: OrganImg3, bgColor: '#FFE4E6' },
      ],
      tests: [
        { id: 't1', title: 'Lipid Profile', image: TestsImg1, bgColor: '#E0E7FF' },
        { id: 't2', title: 'Thyroid Total', image: TestsImg2, bgColor: '#E0E7FF' },
        { id: 't3', title: 'Vitamin D', image: TestsImg3, bgColor: '#E0E7FF' },
        { id: 't4', title: 'Diabetes HbA1c', image: TestsImg4, bgColor: '#E0E7FF' },
      ],
    }),
    [],
  );

  const currentFilters = filterPackagesMap[selectedCategory] || [];
  const currentCategorySelectedFilters = selectedFilters[selectedCategory] || [];

  // Packages ordering: selected package cards automatically move to the top row!
  const sortedFilters = useMemo(() => {
    if (currentCategorySelectedFilters.length === 0) {
      return currentFilters;
    }
    const selected = currentFilters.filter(f => currentCategorySelectedFilters.includes(f.id));
    const unselected = currentFilters.filter(f => !currentCategorySelectedFilters.includes(f.id));
    return [...selected, ...unselected];
  }, [currentFilters, currentCategorySelectedFilters]);

  const handleGoBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // When a package category is selected: automatically moves to the top row of the left rail!
  const handleCategorySelect = useCallback((categoryId: string) => {
    setSelectedCategory(categoryId);

    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    setOrderedCategories(prev => {
      const selectedItem = BASE_CATEGORIES.find(c => c.id === categoryId);
      if (!selectedItem) return prev;
      const otherItems = prev.filter(c => c.id !== categoryId);
      return [selectedItem, ...otherItems];
    });

    requestAnimationFrame(() => {
      leftRailScrollRef.current?.scrollTo({ y: 0, animated: true });
      rightContentScrollRef.current?.scrollTo({ y: 0, animated: true });
    });
  }, []);

  // ONLY sync when the external route parameter changes on fresh navigation
  useEffect(() => {
    if (routeInitialCategory && routeInitialCategory !== lastHandledRouteCatRef.current) {
      lastHandledRouteCatRef.current = routeInitialCategory;
      handleCategorySelect(routeInitialCategory);
    }
  }, [routeInitialCategory, handleCategorySelect]);

  // When a package card on the right is selected: it toggles and moves to the top row!
  const handleToggleFilter = useCallback(
    (filterId: string) => {
      if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

      setSelectedFilters(prev => {
        const catFilters = prev[selectedCategory] || [];
        const exists = catFilters.includes(filterId);
        const updated = exists
          ? catFilters.filter(id => id !== filterId)
          : [...catFilters, filterId];
        return {
          ...prev,
          [selectedCategory]: updated,
        };
      });

      requestAnimationFrame(() => {
        rightContentScrollRef.current?.scrollTo({ y: 0, animated: true });
      });
    },
    [selectedCategory],
  );

  const handleExplorePackages = useCallback(() => {
    const activeCat =
      orderedCategories.find(c => c.id === selectedCategory)?.title || selectedCategory;
    const chosenItems = currentFilters
      .filter(f => currentCategorySelectedFilters.includes(f.id))
      .map(f => f.title);

    const filterMsg =
      chosenItems.length > 0
        ? `Applied Filters: ${chosenItems.join(', ')}`
        : `Showing all ${activeCat} packages`;

    Alert.alert(
      `Explore ${activeCat} Packages`,
      filterMsg,
      [
        {
          text: 'View Packages',
          onPress: () => {
            navigation.navigate('LabSectionScreen');
          },
        },
      ],
    );
  }, [orderedCategories, selectedCategory, currentFilters, currentCategorySelectedFilters, navigation]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.backButton}
          onPress={handleGoBack}
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Popular Packages</Text>
      </View>

      {/* Title & Subtitle prompt */}
      <View style={styles.titleSection}>
        <Text style={styles.mainHeading}>Choose from the suggested packages</Text>
        <Text style={styles.subHeading}>
          Pick the right filters to personalise according to your needs.
        </Text>
      </View>

      {/* Main Split Screen Body */}
      <View style={styles.bodyContainer}>
        {/* Left Column: Vertical Category Rail */}
        <View style={styles.leftRail}>
          <ScrollView
            ref={leftRailScrollRef}
            style={styles.leftRailScroll}
            contentContainerStyle={styles.leftRailContent}
            showsVerticalScrollIndicator={false}
          >
            {orderedCategories.map((cat, index) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.8}
                  style={styles.categoryItem}
                  onPress={() => handleCategorySelect(cat.id)}
                >
                  <View style={styles.categoryImageWrap}>
                    <Image
                      source={cat.image}
                      style={styles.categoryImage}
                      resizeMode="cover"
                    />
                  </View>
                  <Text
                    style={[
                      styles.categoryTitle,
                      isSelected && styles.categoryTitleSelected,
                    ]}
                    numberOfLines={1}
                  >
                    {cat.title}
                  </Text>

                  {/* Active Indicator Bar on right edge */}
                  {isSelected && <View style={styles.activeIndicator} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Right Column: Filter Package Cards Grid */}
        <View style={styles.rightContent}>
          <ScrollView
            ref={rightContentScrollRef}
            style={styles.rightContentScroll}
            contentContainerStyle={styles.rightContentContainer}
            showsVerticalScrollIndicator={false}
          >
            {/* 2-Column Grid */}
            <View style={styles.cardsGrid}>
              {sortedFilters.map(item => {
                const isFilterSelected = currentCategorySelectedFilters.includes(item.id);
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.88}
                    style={styles.cardContainer}
                    onPress={() => handleToggleFilter(item.id)}
                  >
                    <View
                      style={[
                        styles.cardImageBox,
                        { backgroundColor: item.bgColor },
                        isFilterSelected && styles.cardImageBoxSelected,
                      ]}
                    >
                      <Image
                        source={item.image}
                        style={styles.cardImage}
                        resizeMode="cover"
                      />
                      {/* Selection Checkmark Badge */}
                      {isFilterSelected && (
                        <View style={styles.selectedBadge}>
                          <MaterialCommunityIcons
                            name="check"
                            size={14}
                            color="#FFFFFF"
                          />
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.cardLabel,
                        isFilterSelected && styles.cardLabelSelected,
                      ]}
                    >
                      {item.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Red Explore Packages Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.exploreButton}
              onPress={handleExplorePackages}
            >
              <Text style={styles.exploreButtonText}>Explore Packages</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={18}
                color="#FFFFFF"
                style={styles.exploreButtonIcon}
              />
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    padding: 4,
    marginRight: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '600',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  titleSection: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  mainHeading: {
    fontSize: 17.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  subHeading: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
    lineHeight: 18,
  },
  bodyContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
  },
  leftRail: {
    width: 86,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  leftRailScroll: {
    flex: 1,
  },
  leftRailContent: {
    paddingVertical: 4,
    paddingBottom: 30,
  },
  categoryItem: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 4,
  },
  categoryImageWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
  categoryImage: {
    width: 50,
    height: 50,
  },
  categoryTitle: {
    fontSize: 12,
    fontWeight: '400',
    color: '#475569',
    textAlign: 'center',
    marginTop: 6,
    letterSpacing: -0.1,
  },
  categoryTitleSelected: {
    fontWeight: '700',
    color: '#0F172A',
  },
  activeIndicator: {
    position: 'absolute',
    right: 0,
    top: 16,
    height: 38,
    width: 3.5,
    backgroundColor: '#0F172A',
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
  },
  rightContent: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  rightContentScroll: {
    flex: 1,
  },
  rightContentContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  cardContainer: {
    width: '47.5%',
    marginBottom: 20,
    alignItems: 'center',
  },
  cardImageBox: {
    width: '100%',
    height: 110,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImageBoxSelected: {
    borderColor: '#E11D48',
    borderWidth: 2,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
  cardLabelSelected: {
    fontWeight: '700',
    color: '#E11D48',
  },
  exploreButton: {
    height: 48,
    backgroundColor: '#DC2626',
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginTop: 12,
    marginBottom: 24,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  exploreButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  exploreButtonIcon: {
    marginLeft: 4,
  },
});
