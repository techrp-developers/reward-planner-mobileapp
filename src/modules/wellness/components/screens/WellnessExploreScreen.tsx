import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useWellnessTheme } from '../../constants/wellnessTheme';
import {
  PRATYAYA_PROGRAM_NOTES,
  type WellnessService,
} from '../../constants/wellnessData';
import { useWellness } from '../../context/WellnessContext';
import type {
  ExploreFilterKey,
  WellnessStackParamList,
  WellnessTabKey,
} from '../../navigation/types';
import {
  WELLNESS_TAB_BAR_HEIGHT,
  WellnessBottomTabs,
} from '../WellnessBottomTabs';
import { WellnessScreenBackground } from '../WellnessScreenBackground';
import { ServiceDetailsAccordion } from '../ServiceDetailsAccordion';
import {
  formatRupees,
  formatServiceDurationSummary,
  getServicePriceBreakdown,
} from '../../utils/wellnessFormat';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

type Props = NativeStackScreenProps<WellnessStackParamList, 'WellnessExplore'>;

const FILTERS: ExploreFilterKey[] = ['All', 'Online', 'In person', 'Packages'];

export default function WellnessExploreScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const { services, isLoadingData, refreshWellnessData, startBookingDraft } = useWellness();

  const [searchQuery, setSearchQuery] = useState(
    route.params?.initialConcern ?? '',
  );
  const [activeFilter, setActiveFilter] = useState<ExploreFilterKey>(
    route.params?.initialFilter ?? 'All',
  );
  const highlightServiceId = route.params?.highlightServiceId;
  const [expandedServiceIds, setExpandedServiceIds] = useState<
    Record<string, boolean>
  >({});

  const toggleExpanded = useCallback((serviceId: string) => {
    setExpandedServiceIds(prev => ({
      ...prev,
      [serviceId]: !prev[serviceId],
    }));
  }, []);

  useEffect(() => {
    if (route.params?.initialConcern !== undefined) {
      setSearchQuery(route.params.initialConcern);
    }
    if (route.params?.initialFilter) {
      setActiveFilter(route.params.initialFilter);
    }
  }, [route.params?.initialConcern, route.params?.initialFilter]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = useCallback(
    (service: WellnessService) => {
      if (!normalizedQuery) return true;
      return (
        service.title.toLowerCase().includes(normalizedQuery) ||
        service.description.toLowerCase().includes(normalizedQuery) ||
        service.tags.some(tag => tag.includes(normalizedQuery)) ||
        service.modeTags.some(tag => tag.toLowerCase().includes(normalizedQuery))
      );
    },
    [normalizedQuery],
  );

  const matchesFilter = useCallback(
    (service: WellnessService) => {
      if (activeFilter === 'All') return true;
      if (activeFilter === 'Online') return service.modes.includes('online');
      if (activeFilter === 'In person') return service.modes.includes('in_person');
      if (activeFilter === 'Packages') return service.kind === 'package';
      return true;
    },
    [activeFilter],
  );

  const singleSessions = useMemo(
    () =>
      services.filter(
        item =>
          item.kind === 'single' &&
          item.id !== 'free-intro-15' &&
          item.targetAudience !== 'first_time_users' &&
          item.targetAudience !== 'all_users_once' &&
          matchesFilter(item) &&
          matchesSearch(item),
      ),
    [matchesFilter, matchesSearch, services],
  );

  const packageSessions = useMemo(
    () =>
      services.filter(
        item =>
          item.kind === 'package' && matchesFilter(item) && matchesSearch(item),
      ),
    [matchesFilter, matchesSearch, services],
  );

  const handleOpenService = useCallback(
    (service: WellnessService) => {
      startBookingDraft({ serviceId: service.id });
      navigation.navigate('BookSession', { serviceId: service.id });
    },
    [navigation, startBookingDraft],
  );

  const handleTabPress = useCallback(
    (tab: WellnessTabKey) => {
      if (tab === 'Explore') return;
      if (tab === 'Home') navigation.navigate('WellnessHome');
      if (tab === 'Sessions') navigation.navigate('MySessions');
      if (tab === 'Help') navigation.navigate('WellnessHelp');
    },
    [navigation],
  );

  const handleGoToDashboard = useCallback(() => {
    const parent = navigation.getParent() as any;
    parent?.navigate?.('Dashboard');
  }, [navigation]);

  const hasAnyResults = singleSessions.length > 0 || packageSessions.length > 0;

  const renderPriceBadge = (service: WellnessService, isGradientCard: boolean) => {
    const pricing = getServicePriceBreakdown(service);
    const preferOffline =
      activeFilter === 'In person' && pricing.offlinePrice !== null;
    const primaryAmount =
      preferOffline && pricing.offlinePrice !== null
        ? pricing.offlinePrice
        : pricing.onlinePrice;
    const primaryMode = preferOffline
      ? 'Offline'
      : pricing.hasDistinctOfflinePrice
      ? 'Online'
      : '';
    const secondaryText = pricing.hasDistinctOfflinePrice
      ? preferOffline
        ? `${formatRupees(pricing.onlinePrice)} Online`
        : `${formatRupees(pricing.offlinePrice!)} Offline`
      : null;

    return (
      <View style={styles.priceBadgeCol}>
        <Text
          style={[
            styles.cardPrice,
            { color: isGradientCard ? w.heroTitleColor : w.text },
          ]}
        >
          {formatRupees(primaryAmount)}
          {primaryMode ? (
            <Text style={styles.cardPriceMode}> {primaryMode}</Text>
          ) : null}
        </Text>
        {secondaryText ? (
          <Text
            style={[
              styles.cardAltPrice,
              { color: isGradientCard ? w.heroSubtle : w.textSecondary },
            ]}
          >
            {secondaryText}
          </Text>
        ) : null}
      </View>
    );
  };

  const renderServiceExtras = (
    service: WellnessService,
    isHighlighted: boolean,
    isGradientCard: boolean,
  ) => (
    <ServiceDetailsAccordion
      suitableFor={service.suitableFor}
      whatToExpect={service.whatToExpect}
      expanded={expandedServiceIds[service.id] ?? isHighlighted}
      onToggle={() => toggleExpanded(service.id)}
      accessibilityLabel={`Suitable for and what to expect for ${service.title}`}
      variant={isGradientCard ? 'hero' : 'default'}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: w.surface }]}>
      <WellnessScreenBackground />
      <SafeAreaView style={styles.flex} edges={['top']}>
        <StatusBar
          barStyle={w.isDark ? 'light-content' : 'dark-content'}
          backgroundColor={w.bg}
        />

        <ScrollView
          style={styles.flex}
          refreshControl={
            <RefreshControl
              refreshing={isLoadingData}
              onRefresh={() => {
                refreshWellnessData();
              }}
              tintColor={w.primary}
            />
          }
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom:
                WELLNESS_TAB_BAR_HEIGHT + Math.max(insets.bottom, 8) + rs(18),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={hitSlop(10)}
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
                return;
              }
              navigation.navigate('WellnessHome');
            }}
            style={[
              styles.backBtn,
              { backgroundColor: w.surface, borderColor: w.cardBorder },
            ]}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={rs(22)}
              color={w.text}
            />
          </TouchableOpacity>
          <View style={styles.headerTitleCol}>
            <Text style={[styles.headerTitle, { color: w.text }]}>
              Counselling services
            </Text>
            <Text style={[styles.headerSub, { color: w.textSecondary }]}>
              Confidential 1-on-1 sessions & bundles
            </Text>
          </View>
        </View>

        {/* Search Bar */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: w.surface, borderColor: w.cardBorder },
          ]}
        >
          <MaterialCommunityIcons
            name="magnify"
            size={rs(20)}
            color={w.textMuted}
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search services or concerns"
            placeholderTextColor={w.textMuted}
            returnKeyType="search"
            style={[styles.searchInput, { color: w.text }]}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={hitSlop(8)}
              accessibilityLabel="Clear search"
            >
              <MaterialCommunityIcons
                name="close-circle"
                size={rs(18)}
                color={w.textMuted}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map(filter => {
            const active = activeFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                activeOpacity={0.84}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setActiveFilter(filter)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? w.neutralControl : w.surface,
                    borderColor: active ? w.neutralControl : w.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: active ? w.neutralControlText : w.text },
                  ]}
                >
                  {filter}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* SINGLE SESSIONS */}
        {singleSessions.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionEyebrow, { color: w.text }]}>
              Single sessions
            </Text>

            {singleSessions.map(service => {
              const isHighlighted = highlightServiceId === service.id;
              const pricing = getServicePriceBreakdown(service);
              const durationText = formatServiceDurationSummary(
                service.sessionsCount,
                service.durationMinutes,
              );
              return (
                <TouchableOpacity
                  key={service.id}
                  activeOpacity={0.86}
                  accessibilityRole="button"
                  accessibilityLabel={`${service.title}, ${pricing.summaryText}`}
                  onPress={() => handleOpenService(service)}
                  style={[
                    styles.serviceCard,
                    isHighlighted && styles.serviceCardHighlighted,
                    {
                      backgroundColor: w.surface,
                      borderColor: isHighlighted ? w.borderStrong : w.cardBorder,
                    },
                  ]}
                >
                  <View style={styles.cardTopRow}>
                    <MaterialCommunityIcons name="account-voice" size={rs(21)} color={w.text} />
                    <Text style={[styles.cardTitle, { color: w.text }]}>
                      {service.title}
                    </Text>
                    {renderPriceBadge(service, false)}
                  </View>

                  <Text style={[styles.cardDesc, { color: w.textSecondary }]}>
                    {service.description}
                  </Text>

                  <View style={styles.tagRow}>
                    {service.modeTags.map(tag => (
                      <View
                        key={tag}
                        style={[
                          styles.modeTag,
                          {
                            backgroundColor: w.mutedPill,
                            borderColor: w.cardBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.modeTagText,
                            { color: w.textSecondary },
                          ]}
                        >
                          {tag}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {renderServiceExtras(service, isHighlighted, false)}

                  <View style={[styles.cardFooterBar, { borderTopColor: w.divider }]}>
                    <MaterialCommunityIcons name="clock-outline" size={rs(16)} color={w.textSecondary} />
                    <Text style={[styles.cardFooterDuration, { color: w.textSecondary }]}>
                      {durationText} · Confidential
                    </Text>
                    <View style={[styles.cardActionHint, { backgroundColor: w.neutralControl }]}>
                      <Text style={[styles.cardActionText, { color: w.neutralControlText }]}>
                        Book
                      </Text>
                      <MaterialCommunityIcons
                        name="arrow-right"
                        size={rs(14)}
                        color={w.neutralControlText}
                      />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {/* PACKAGES BY PRATYAYA */}
        {packageSessions.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionEyebrow, { color: w.text }]}>
              Packages by Pratyaya
            </Text>

            {packageSessions.map(pkg => {
              const isCareForHer = pkg.id === 'care-for-her';
              const isHighlighted = highlightServiceId === pkg.id;
              const pricing = getServicePriceBreakdown(pkg);
              const durationText = formatServiceDurationSummary(
                pkg.sessionsCount,
                pkg.durationMinutes,
              );

              if (isCareForHer) {
                return (
                  <TouchableOpacity
                    key={pkg.id}
                    activeOpacity={0.88}
                    accessibilityRole="button"
                    accessibilityLabel={`${pkg.title}, ${pricing.summaryText}`}
                    onPress={() => handleOpenService(pkg)}
                    style={styles.careHerCardShadow}
                  >
                    <LinearGradient
                      colors={w.heroGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.careHerCard}
                    >
                      <LinearGradient
                        pointerEvents="none"
                        colors={w.heroGloss}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 0.75, y: 1 }}
                        style={styles.careHerGlossOverlay}
                      />
                      <View
                        pointerEvents="none"
                        style={styles.careHerOrbRight}
                      />

                      <View style={styles.cardTopRow}>
                        <Text
                          style={[
                            styles.cardTitle,
                            { color: w.heroTitleColor },
                          ]}
                        >
                          {pkg.title} · {pkg.sessionsCount} sessions
                        </Text>
                        {renderPriceBadge(pkg, true)}
                      </View>

                      <Text style={[styles.cardDesc, { color: w.heroSubtle }]}>
                        {pkg.description} · {pkg.durationMinutes} min each · valid{' '}
                        {pkg.validityWeeks ?? 12} weeks
                      </Text>

                      <View style={styles.tagRow}>
                        {pkg.modeTags.map(tag => (
                          <View
                            key={tag}
                            style={[
                              styles.careHerTagPill,
                              { backgroundColor: w.accentPeach },
                            ]}
                          >
                            <Text
                              style={[
                                styles.modeTagText,
                                { color: w.accentPeachText },
                              ]}
                            >
                              {tag}
                            </Text>
                          </View>
                        ))}
                      </View>

                      {renderServiceExtras(pkg, isHighlighted, true)}
                    </LinearGradient>
                  </TouchableOpacity>
                );
              }

              return (
                <TouchableOpacity
                  key={pkg.id}
                  activeOpacity={0.88}
                  accessibilityRole="button"
                  accessibilityLabel={`${pkg.title}, ${pricing.summaryText}`}
                  onPress={() => handleOpenService(pkg)}
                  style={[
                    styles.packageCard,
                    {
                      backgroundColor: w.surface,
                      borderColor: isHighlighted
                        ? w.borderStrong
                        : w.cardBorderStrong,
                    },
                  ]}
                >
                  <View style={styles.cardTopRow}>
                    <MaterialCommunityIcons name="layers-outline" size={rs(21)} color={w.text} />
                    <Text style={[styles.cardTitle, { color: w.text }]}>
                      {pkg.title} · {pkg.sessionsCount} sessions
                    </Text>
                    {renderPriceBadge(pkg, false)}
                  </View>

                  <Text style={[styles.cardDesc, { color: w.textSecondary }]}>
                    {pkg.description}
                  </Text>

                  <View style={styles.tagRow}>
                    {pkg.modeTags.map(tag => (
                      <View
                        key={tag}
                        style={[
                          styles.modeTag,
                          { backgroundColor: w.surface, borderColor: w.border },
                        ]}
                      >
                        <Text style={[styles.modeTagText, { color: w.text }]}>
                          {tag}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {renderServiceExtras(pkg, isHighlighted, false)}

                  <View style={[styles.cardFooterBar, { borderTopColor: w.divider }]}>
                    <MaterialCommunityIcons name="clock-outline" size={rs(16)} color={w.textSecondary} />
                    <Text style={[styles.cardFooterDuration, { color: w.textSecondary }]}>
                      {durationText} · Valid {pkg.validityWeeks ?? 12} weeks
                    </Text>
                    <View style={[styles.cardActionHint, { backgroundColor: w.neutralControl }]}>
                      <Text style={[styles.cardActionText, { color: w.neutralControlText }]}>
                        Book
                      </Text>
                      <MaterialCommunityIcons
                        name="arrow-right"
                        size={rs(14)}
                        color={w.neutralControlText}
                      />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {hasAnyResults ? (
          <View
            style={[
              styles.programNotesCard,
              { backgroundColor: w.surface, borderColor: w.cardBorder },
            ]}
          >
            <Text style={[styles.programNotesTitle, { color: w.text }]}>
              About Pratyaya counselling
            </Text>
            {PRATYAYA_PROGRAM_NOTES.map(note => (
              <Text
                key={note.label}
                style={[styles.programNoteLine, { color: w.textSecondary }]}
              >
                <Text style={[styles.programNoteLabel, { color: w.text }]}>
                  {note.label}:{' '}
                </Text>
                {note.text}
              </Text>
            ))}
          </View>
        ) : null}

        {!hasAnyResults ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <MaterialCommunityIcons
              name="text-search"
              size={rs(28)}
              color={w.textMuted}
            />
            <Text style={[styles.emptyTitle, { color: w.text }]}>
              No matching counselling services
            </Text>
            <Text style={[styles.emptyDesc, { color: w.textSecondary }]}>
              Try clearing your search or switching back to All services.
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSearchQuery('');
                setActiveFilter('All');
              }}
              style={[styles.resetBtn, { backgroundColor: w.primary }]}
            >
              <Text style={[styles.resetBtnText, { color: w.primaryText }]}>
                Show all services
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>

      <WellnessBottomTabs
        activeTab="Explore"
        onSelectTab={handleTabPress}
        onDashboardPress={handleGoToDashboard}
      />
    </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {
    paddingHorizontal: rs(18),
    paddingTop: rs(12),
    paddingBottom: rs(24),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    marginBottom: rs(16),
  },
  backBtn: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
    gap: rs(2),
  },
  headerTitle: {
    fontSize: fs(17),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: fs(12),
    fontWeight: '500',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(24),
    borderWidth: 1,
    paddingHorizontal: rs(14),
    minHeight: rs(44),
    gap: rs(10),
    marginBottom: rs(14),
  },
  searchInput: {
    flex: 1,
    fontSize: fs(14),
    paddingVertical: 0,
  },
  filterRow: {
    gap: rs(10),
    paddingBottom: rs(18),
  },
  filterChip: {
    paddingHorizontal: rs(16),
    paddingVertical: rs(9),
    borderRadius: rs(10),
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: fs(13),
    fontWeight: '600',
  },
  section: {
    marginBottom: rs(18),
  },
  sectionEyebrow: {
    fontSize: fs(16),
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: rs(12),
  },
  serviceCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(16),
    marginBottom: rs(12),
  },
  serviceCardHighlighted: {
    borderWidth: 1.5,
  },
  packageCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(16),
    marginBottom: rs(12),
  },
  careHerCardShadow: {
    borderRadius: rs(20),
    marginBottom: rs(12),
  },
  careHerCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.38)',
    paddingHorizontal: rs(16),
    paddingVertical: rs(20),
    minHeight: rs(136),
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  careHerGlossOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '62%',
  },
  careHerOrbRight: {
    position: 'absolute',
    top: -rs(24),
    right: -rs(18),
    width: rs(96),
    height: rs(96),
    borderRadius: rs(48),
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  careHerTagPill: {
    borderRadius: rs(8),
    paddingHorizontal: rs(10),
    paddingVertical: rs(5),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: rs(10),
    marginBottom: rs(6),
  },
  cardTitle: {
    flex: 1,
    fontSize: fs(15),
    fontWeight: '700',
    lineHeight: rs(22),
  },
  cardPrice: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  priceBadgeCol: {
    alignItems: 'flex-end',
    gap: rs(2),
  },
  cardPriceMode: {
    fontSize: fs(11.5),
    fontWeight: '600',
  },
  cardAltPrice: {
    fontSize: fs(11.5),
    fontWeight: '600',
  },
  programNotesCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(16),
    marginBottom: rs(14),
    gap: rs(8),
  },
  programNotesTitle: {
    fontSize: fs(14),
    fontWeight: '700',
    marginBottom: rs(2),
  },
  programNoteLine: {
    fontSize: fs(12),
    lineHeight: rs(17.5),
  },
  programNoteLabel: {
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: fs(13),
    lineHeight: rs(19),
    marginBottom: rs(12),
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  modeTag: {
    borderRadius: rs(16),
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: rs(5),
  },
  modeTagText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  cardFooterBar: {
    marginTop: rs(12),
    paddingTop: rs(10),
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardFooterDuration: {
    flex: 1,
    marginHorizontal: rs(6),
    fontSize: fs(12),
    fontWeight: '500',
  },
  cardActionHint: {
    minHeight: rs(34),
    paddingHorizontal: rs(15),
    borderRadius: rs(20),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(4),
  },
  cardActionText: {
    fontSize: fs(12.5),
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(24),
    alignItems: 'center',
    marginTop: rs(12),
  },
  emptyTitle: {
    fontSize: fs(16),
    fontWeight: '700',
    marginTop: rs(10),
    marginBottom: rs(6),
  },
  emptyDesc: {
    fontSize: fs(13),
    textAlign: 'center',
    marginBottom: rs(16),
  },
  resetBtn: {
    borderRadius: rs(12),
    paddingHorizontal: rs(18),
    paddingVertical: rs(10),
  },
  resetBtnText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
});
