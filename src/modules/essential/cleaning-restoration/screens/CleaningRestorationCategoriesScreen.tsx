import { createCareStyles } from '../theme/cleaningRestorationTokens';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import type { HomeStackParamList } from '../../../services/navigation/type';
import { getProviderCategories, getProviderTypes, isAcceptingEnquiries, isCatalogueItemActive, type CatalogueItem } from '../api/cleaningRestorationAPI';
import CleaningRestorationArtwork from '../components/CleaningRestorationArtwork';
import { Page, PrimaryButton, useCommonStyles } from '../components/CleaningRestorationShared';
import { lightPalette, elevation } from '../theme/cleaningRestorationTokens';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withTiming, useReducedMotion } from 'react-native-reanimated';

type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationCategories'>;

const STEPS = ['Choose', 'Tell us about it', 'Get a quote'];
export default function CleaningRestorationCategoriesScreen({ navigation, route }: Props) {
  const { styles, CARE, visualColors } = useStyles();
  const { styles: common } = useCommonStyles();
  const { providerId, providerName } = route.params;
  const [selectedTypeId, setSelectedTypeId] = React.useState(route.params.serviceType?.id || '');
  const [selectedCategoryIds, setSelectedCategoryIds] = React.useState<string[]>(() => route.params.selectedCategoryIds || []);
  const [tabsWidth, setTabsWidth] = React.useState(0);
  const position = useSharedValue(0);
  const reducedMotion = useReducedMotion();
  const typesQuery = useQuery({
    queryKey: ['cleaning-restoration', 'provider-types', providerId],
    queryFn: () => getProviderTypes(providerId),
    retry: false,
  });
  const types = (typesQuery.data || []).filter(isCatalogueItemActive);
  React.useEffect(() => {
    if (types.length && !types.some(type => String(type.id) === String(selectedTypeId))) {
      setSelectedTypeId(String(types[0].id));
    }
  }, [selectedTypeId, types]);
  const selectedType = types.find(type => String(type.id) === String(selectedTypeId));
  const selectedIndex = Math.max(0, types.findIndex(type => String(type.id) === String(selectedTypeId)));
  const tabCount = Math.max(types.length, 1);
  React.useEffect(() => {
    position.value = reducedMotion ? selectedIndex : withTiming(selectedIndex, { duration: 200 });
  }, [position, reducedMotion, selectedIndex]);
  const indicatorStyle = useAnimatedStyle(() => ({
    width: tabsWidth / tabCount,
    transform: [{ translateX: position.value * tabsWidth / tabCount }],
  }));
  const categoriesQuery = useQuery({
    queryKey: ['cleaning-restoration', 'categories', providerId, selectedType?.id],
    queryFn: () => getProviderCategories(providerId, String(selectedType?.id)),
    enabled: !!selectedType,
    retry: false,
  });
  const categories = React.useMemo(
    () => (categoriesQuery.data || []).filter(isCatalogueItemActive),
    [categoriesQuery.data],
  );
  React.useEffect(() => {
    if (!categoriesQuery.data) return;
    const selectableIds = new Set(categories.filter(isAcceptingEnquiries).map(item => String(item.id)));
    setSelectedCategoryIds(previous => {
      const next = previous.filter(id => selectableIds.has(id));
      return next.length === previous.length ? previous : next;
    });
  }, [categories, categoriesQuery.data]);
  const quickServices = categories.slice(0, 3);
  const isLoading = typesQuery.isLoading || (!!selectedType && categoriesQuery.isLoading);
  const hasError = typesQuery.isError || categoriesQuery.isError;
  const retry = () => {
    if (typesQuery.isError) typesQuery.refetch();
    else categoriesQuery.refetch();
  };

  const toggleCategory = (category: CatalogueItem) => {
    if (!isAcceptingEnquiries(category)) return;
    const categoryId = String(category.id);
    setSelectedCategoryIds(previous => previous.includes(categoryId)
      ? previous.filter(id => id !== categoryId)
      : [...previous, categoryId]);
  };
  const continueToEnquiry = () => {
    if (!selectedType || !selectedCategoryIds.length) return;
    navigation.navigate('CleaningRestorationEnquiry', {
      providerId,
      providerName,
      serviceType: selectedType,
      categories: categories.filter(category => selectedCategoryIds.includes(String(category.id)) && isAcceptingEnquiries(category)),
    });
  };

  return (
    <Page title="Cleaning & Restoration" back={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={[common.body, styles.content]} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>CARE FOR WHAT YOU LOVE</Text>
            <Text style={styles.heroTitle}>Make well-loved things feel new again</Text>
            <Text style={styles.heroSubtitle}>Thoughtful care for the things you love.</Text>
          </View>
          <Svg width="92" height="92" viewBox="0 0 112 112" accessibilityElementsHidden>
            <Rect x="23" y="19" width="70" height="70" rx="23" fill={lightPalette.shoes.background} transform="rotate(18 58 54)" />
            <Circle cx="64" cy="54" r="27" fill={CARE.accent} />
            <Path d="M19 79 C32 51 69 37 97 50" fill="none" stroke={lightPalette.ink} strokeWidth="2" />
            <Path d="M76 10 L79 19 M69 15 L75 20 M84 17 L80 22" stroke={lightPalette.ink} strokeWidth="2" strokeLinecap="round" />
          </Svg>
        </View>
        <View style={styles.providerRow}>
          <Text style={common.muted}>Care by {providerName}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="View my enquiries" style={styles.myEnquiries} onPress={() => navigation.navigate('CleaningRestorationEnquiries')}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={18} color={CARE.text} />
            <Text style={styles.myEnquiriesText}>My enquiries</Text>
          </TouchableOpacity>
        </View>
        {types.length > 0 && (
          <View accessibilityRole="tablist" style={styles.tabs} onLayout={event => setTabsWidth(event.nativeEvent.layout.width - 8)}>
            <Animated.View style={[styles.indicator, indicatorStyle]} />
            {types.map(type => {
              const isSelected = String(type.id) === String(selectedTypeId);
              return (
                <TouchableOpacity
                  key={String(type.id)}
                  accessibilityRole="tab"
                  accessibilityLabel={`${type.name} services`}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    setSelectedTypeId(String(type.id));
                    setSelectedCategoryIds([]);
                  }}
                  style={styles.tab}
                >
                  <Text style={[styles.tabText, isSelected && styles.tabTextSelected]}>{type.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {!typesQuery.isLoading && !typesQuery.isError && types.length === 0 && (
          <View style={styles.stateCard}>
            <Text style={common.text}>No service types are available for this provider.</Text>
          </View>
        )}
        {!isLoading && !hasError && quickServices.length > 0 && (
          <View style={styles.quickSection}>
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Quick services</Text>
                <Text style={styles.sectionSubtitle}>Jump straight into a service</Text>
              </View>
              <MaterialCommunityIcons name="lightning-bolt-outline" size={20} color={CARE.text} />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickList}
              accessibilityLabel="Quick services"
            >
              {quickServices.map((item, index) => (
                <Animated.View
                  key={`quick-${selectedTypeId}-${item.id}-${item.code}`}
                  entering={reducedMotion ? undefined : FadeInDown.delay(index * 45).duration(300)}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Quick service: ${item.name}${selectedCategoryIds.includes(String(item.id)) ? ', selected' : ''}`}
                    accessibilityState={{ selected: selectedCategoryIds.includes(String(item.id)), disabled: !isAcceptingEnquiries(item) }}
                    disabled={!isAcceptingEnquiries(item)}
                    onPress={() => toggleCategory(item)}
                    style={({ pressed }) => [styles.quickCard, selectedCategoryIds.includes(String(item.id)) && styles.quickCardSelected, pressed && styles.cardPressed]}
                  >
                    <CleaningRestorationArtwork item={item} size={48} />
                    <Text numberOfLines={1} style={styles.quickCardTitle}>{item.name}</Text>
                    <View style={styles.quickCardAction}>
                      <Text style={styles.quickCardActionText}>{!isAcceptingEnquiries(item) ? 'Unavailable' : selectedCategoryIds.includes(String(item.id)) ? 'Selected' : 'Select'}</Text>
                      <MaterialCommunityIcons name={selectedCategoryIds.includes(String(item.id)) ? 'check-circle' : 'arrow-right'} size={15} color={CARE.text} />
                    </View>
                  </Pressable>
                </Animated.View>
              ))}
            </ScrollView>
          </View>
        )}
        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Explore by category</Text>
            <Text style={styles.sectionSubtitle}>Choose an item for a tailored quote</Text>
          </View>
          <MaterialCommunityIcons name="view-grid-outline" size={20} color={CARE.text} />
        </View>
        {isLoading ? (
          <View style={styles.grid}>
            {[0, 1, 2, 3].map(key => <View key={key} accessibilityLabel="Loading category" style={styles.skeletonCard}><View style={styles.skeletonIcon} /><View style={styles.skeletonLine} /><View style={styles.skeletonLineShort} /></View>)}
          </View>
        ) : hasError ? (
          <View style={styles.stateCard}>
            <Text style={common.text}>We couldn’t load the categories.</Text>
            <Text style={common.muted}>Check your connection and try again.</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Retry loading categories" onPress={retry} style={styles.retry}><Text style={styles.retryText}>Try again</Text></TouchableOpacity>
          </View>
        ) : categories.length ? (
          <View style={styles.grid}>
            {categories.map((item, index) => {
              const isSelected = selectedCategoryIds.includes(String(item.id));
              const unavailable = !isAcceptingEnquiries(item);
              return (
              <Animated.View
                key={`${selectedTypeId}-${item.id}-${item.code}`}
                entering={reducedMotion ? undefined : FadeInDown.delay(index * 45).duration(300)}
                style={styles.categoryCardWrap}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}${item.shortDescription || item.description ? `, ${item.shortDescription || item.description}` : ''}${isSelected ? ', selected' : ''}${unavailable ? ', unavailable' : ''}`}
                  accessibilityState={{ selected: isSelected, disabled: unavailable }}
                  disabled={unavailable}
                  onPress={() => toggleCategory(item)}
                  style={({ pressed }) => [styles.card, isSelected && styles.cardSelected, unavailable && styles.cardUnavailable, pressed && styles.cardPressed]}
                >
                  <View style={styles.iconWell}>
                    <CleaningRestorationArtwork item={item} size={56} backgroundColor={isSelected ? CARE.accentSoft : undefined} />
                  </View>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardDescription}>{item.shortDescription || item.short_description || item.description || 'Care for your favourites.'}</Text>
                  {unavailable
                    ? <Text style={styles.unavailableLabel}>Unavailable</Text>
                    : <MaterialCommunityIcons name={isSelected ? 'check-circle' : 'circle-outline'} size={20} color={isSelected ? CARE.text : CARE.muted} style={styles.cardArrow} />}
                </Pressable>
              </Animated.View>
              );
            })}
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={common.text}>No categories are available right now.</Text>
            <Text style={common.muted}>Please check back in a little while.</Text>
          </View>
        )}
        {selectedCategoryIds.length > 0 && (
          <View style={styles.selectionFooter}>
            <Text style={styles.selectionCount}>{selectedCategoryIds.length} {selectedCategoryIds.length === 1 ? 'category' : 'categories'} selected</Text>
            <PrimaryButton label="Continue to enquiry" onPress={continueToEnquiry} />
          </View>
        )}
        <Text style={styles.howTitle}>How it works</Text>
        <View style={styles.trustRow}>{STEPS.map((step, index) => <View key={step} style={styles.trustItem}><View style={styles.stepDot}><Text style={styles.stepNumber}>{index + 1}</Text></View><Text style={styles.trustText}>{step}</Text></View>)}</View>
        {isLoading && <ActivityIndicator accessibilityLabel="Loading services" color={visualColors.c8A6A1C} />}
      </ScrollView>
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE, visualColors }) => StyleSheet.create({
  content: { paddingTop: 16, paddingBottom: 32 },
  hero: { minHeight: 144, backgroundColor: CARE.accentSoft, borderRadius: 24, padding: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', marginBottom: 16 },
  heroArt: { width: 88, height: 88, borderRadius: 26, backgroundColor: visualColors.cF8E8B9, alignItems: 'center', justifyContent: 'center', marginRight: 16, overflow: 'hidden' },
  heroCircle: { position: 'absolute', width: 72, height: 72, borderRadius: 36, borderWidth: 10, borderColor: visualColors.cE8D59D, right: -25, top: -22 },
  heroShape: { position: 'absolute', width: 42, height: 15, backgroundColor: visualColors.cF0D98F, borderRadius: 12, left: -12, bottom: 8, transform: [{ rotate: '-35deg' }] },
  heroCopy: { flex: 1 },
  eyebrow: { color: visualColors.c77652F, fontSize: 10, letterSpacing: 1.2, fontWeight: '800', marginBottom: 7 },
  heroSubtitle: { color: CARE.muted, fontSize: 13, lineHeight: 18, marginTop: 6 },
  indicator: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 999, backgroundColor: CARE.accent },
  quickSection: { marginBottom: 24 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionSubtitle: { color: CARE.muted, fontSize: 13, lineHeight: 18, marginTop: 3 },
  quickList: { gap: 10, paddingRight: 4, paddingBottom: 4 },
  quickCard: { width: 136, minHeight: 136, backgroundColor: visualColors.cFFFFFF, borderWidth: 1, borderColor: CARE.border, borderRadius: 18, padding: 12, justifyContent: 'space-between', ...elevation.card },
  quickCardSelected: { borderColor: CARE.accent, backgroundColor: CARE.accentSoft },
  quickCardTitle: { color: CARE.text, fontSize: 14, fontWeight: '700', marginTop: 9 },
  quickCardAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  quickCardActionText: { color: CARE.muted, fontSize: 11, fontWeight: '600' },
  howTitle: { color: CARE.text, fontSize: 17, fontWeight: '700', marginTop: 16 },
  stepDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center' },
  stepNumber: { color: CARE.text, fontWeight: '700', fontSize: 12 },
  heroTitle: { color: CARE.text, fontSize: 19, lineHeight: 25, fontWeight: '700' },
  providerRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  myEnquiries: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 },
  myEnquiriesText: { color: CARE.text, fontWeight: '600', fontSize: 13 },
  tabs: { flexDirection: 'row', backgroundColor: CARE.surfaceSoft, borderRadius: 16, padding: 4, marginBottom: 24 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, paddingHorizontal: 12 },
  tabSelected: { backgroundColor: CARE.accent },
  tabText: { fontSize: 15, color: CARE.muted, fontWeight: '600' },
  tabTextSelected: { color: lightPalette.ink },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: CARE.text },
  stateCard: { padding: 20, backgroundColor: CARE.surfaceSoft, borderRadius: 16, gap: 7 },
  selectionFooter: { padding: 16, backgroundColor: CARE.surfaceSoft, borderRadius: 18, marginTop: 16 },
  selectionCount: { color: CARE.text, fontSize: 14, fontWeight: '600', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 2 },
  categoryCardWrap: { width: '48%' },
  card: { width: '100%', minHeight: 150, backgroundColor: visualColors.cFFFFFF, borderWidth: 1, borderColor: CARE.border, borderRadius: 18, padding: 14, marginBottom: 12, ...elevation.card },
  cardSelected: { borderColor: CARE.accent, backgroundColor: CARE.accentSoft },
  cardUnavailable: { opacity: 0.6 },
  unavailableLabel: { color: CARE.muted, fontSize: 11, fontWeight: '700', marginTop: 6 },
  cardPressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
  iconWell: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  cardTitle: { color: CARE.text, fontSize: 16, lineHeight: 21, fontWeight: '700', marginBottom: 4, paddingRight: 12 },
  cardDescription: { color: CARE.muted, fontSize: 13, lineHeight: 18, paddingRight: 14 },
  cardArrow: { position: 'absolute', right: 10, bottom: 10 },
  skeletonCard: { width: '48%', height: 150, backgroundColor: visualColors.cF5F4F0, borderRadius: 18, padding: 14, marginBottom: 12 },
  skeletonIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: visualColors.cE8E6DF, marginBottom: 16 },
  skeletonLine: { height: 12, width: '80%', backgroundColor: visualColors.cE8E6DF, borderRadius: 6, marginBottom: 8 },
  skeletonLineShort: { height: 10, width: '60%', backgroundColor: visualColors.cE8E6DF, borderRadius: 6 },
  retry: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { color: CARE.text, fontWeight: '700' },
  trustRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 16, paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: CARE.border },
  trustItem: { flex: 1, minHeight: 44, alignItems: 'center', gap: 6, marginVertical: 4 },
  trustText: { color: CARE.muted, fontSize: 12, flexShrink: 1, textAlign: 'center' },
}));
