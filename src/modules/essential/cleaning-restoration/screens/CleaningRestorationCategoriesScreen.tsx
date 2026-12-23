<<<<<<< HEAD
=======
import CleaningBottomBar from '../components/CleaningBottomBar';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import React from 'react';
import { LayoutAnimation, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
<<<<<<< HEAD
import type { HomeStackParamList } from '../../../services/navigation/type';
=======
import type { CleaningRestorationParamList } from '../navigation';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import {
  getCleaningRestorationError,
  getProviderCategories,
  getProviderTypes,
  getProviders,
  isAcceptingEnquiries,
  isCatalogueItemActive,
  type CatalogueItem,
} from '../api/cleaningRestorationAPI';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
import { Page } from '../components/CleaningRestorationShared';
import ServiceCategoryCard from '../components/ServiceCategoryCard';
import ServiceHeroBanner from '../components/ServiceHeroBanner';
import ServiceSegmentedTabs from '../components/ServiceSegmentedTabs';
import { createCareStyles } from '../theme/cleaningRestorationTokens';

<<<<<<< HEAD
type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationCategories'>;
=======
type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationCategories'>;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

const STEPS = [
  { icon: 'gesture-tap', label: 'Pick an item' },
  { icon: 'clipboard-text-outline', label: 'Share details' },
<<<<<<< HEAD
  { icon: 'tag-check-outline', label: 'Get a quote' },
=======
  { icon: 'tag-text-outline', label: 'Get a quote' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
];
const H_PADDING = 16;
const MAX_CONTENT = 720;

/** Card sizes for the current window: two columns on phones, three on wide screens. */
function useGridMetrics() {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_CONTENT) - H_PADDING * 2;
  const columns = contentWidth >= 560 ? 3 : 2;
  const gap = width < 360 ? 10 : 12;
  const columnWidth = Math.floor((contentWidth - gap * (columns - 1)) / columns);
  const cardHeight = Math.round(Math.min(118, Math.max(94, columnWidth * 0.6)));
  return { contentWidth, columns, gap, columnWidth, cardHeight };
}

export default function CleaningRestorationCategoriesScreen({ navigation, route }: Props) {
  const { styles, CARE } = useStyles();
  const reducedMotion = useReducedMotion();
  const { contentWidth, columns, gap, columnWidth, cardHeight } = useGridMetrics();

  // This is the module's entry screen: when it is opened without a provider,
  // it uses the first active provider that is accepting enquiries.
  const paramProviderId = route.params?.providerId;
  const providersQuery = useQuery({
    queryKey: ['cleaning-restoration', 'providers'],
    queryFn: getProviders,
    enabled: !paramProviderId,
    retry: false,
  });
  const provider = React.useMemo(() => {
    if (paramProviderId) return { id: paramProviderId, name: route.params?.providerName || '' };
    const active = (providersQuery.data || []).filter(isCatalogueItemActive);
    const accepting = active.find(isAcceptingEnquiries);
    return accepting ? { id: String(accepting.id), name: accepting.name } : undefined;
  }, [paramProviderId, route.params?.providerName, providersQuery.data]);
  const providerId = provider?.id || '';
  const providerName = provider?.name || '';

  const [selectedTypeId, setSelectedTypeId] = React.useState(route.params?.serviceType?.id || '');
  const [howOpen, setHowOpen] = React.useState(false);

  const typesQuery = useQuery({
    queryKey: ['cleaning-restoration', 'provider-types', providerId],
    queryFn: () => getProviderTypes(providerId),
    enabled: !!providerId,
    retry: false,
  });
  const types = React.useMemo(() => (typesQuery.data || []).filter(isCatalogueItemActive), [typesQuery.data]);
  React.useEffect(() => {
    if (types.length && !types.some(type => String(type.id) === String(selectedTypeId))) {
      setSelectedTypeId(String(types[0].id));
    }
  }, [selectedTypeId, types]);
  const selectedType = types.find(type => String(type.id) === String(selectedTypeId));
  const serviceKind = serviceKindOf(selectedType);

  const categoriesQuery = useQuery({
    queryKey: ['cleaning-restoration', 'categories', providerId, selectedType?.id],
    queryFn: () => getProviderCategories(providerId, String(selectedType?.id)),
    enabled: !!providerId && !!selectedType,
    retry: false,
  });
  const categories = React.useMemo(
    () => (categoriesQuery.data || []).filter(isCatalogueItemActive),
    [categoriesQuery.data],
  );

  const providersPending = !paramProviderId && providersQuery.isLoading;
  const noProvider = !paramProviderId && providersQuery.isSuccess && !provider;
  const failedQuery = [providersQuery, typesQuery, categoriesQuery].find(query => query.isError);
  const isLoading = providersPending || typesQuery.isLoading || (!!selectedType && categoriesQuery.isLoading);
  const errorMessage = failedQuery ? getCleaningRestorationError(failedQuery.error).message : undefined;
  const retry = () => failedQuery?.refetch();

  const openCategory = React.useCallback((category: CatalogueItem) => {
    if (!selectedType || !providerId || !isAcceptingEnquiries(category)) return;
    navigation.navigate('CleaningRestorationEnquiry', {
      providerId,
      providerName,
      serviceType: selectedType,
      category,
    });
  }, [navigation, providerId, providerName, selectedType]);

  const heading = serviceKind === 'restoration'
    ? 'What needs restoring?'
    : serviceKind === 'cleaning'
      ? 'What needs cleaning?'
      : 'What needs care?';
  // A lone card in the last row takes the full width.
  const lastIsAlone = categories.length % columns === 1;
<<<<<<< HEAD
  // Priced tiles add a price pill under the title and artwork.
  const priced = categories.some(item => !!item.pricing?.displayText);
  const tileHeight = priced ? Math.round(Math.min(160, Math.max(134, columnWidth * 0.78))) : cardHeight;
=======
  // Reserve the same price row across the grid.
  const priced = categories.some(item => !!item.pricing?.displayText);
  const tileHeight = cardHeight + (priced ? 72 : 52);
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

  const toggleHow = () => {
    if (!reducedMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setHowOpen(open => !open);
  };

  return (
    <Page title="Cleaning & Restoration" back={() => navigation.goBack()}>
      <ScrollView
        contentContainerStyle={[styles.content, { width: contentWidth + H_PADDING * 2 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ServiceHeroBanner width={contentWidth} kind={serviceKind === 'restoration' ? 'restoration' : 'cleaning'} />

<<<<<<< HEAD
        <View style={styles.serviceRow}>
          <Text accessibilityRole="header" style={styles.serviceTitle}>Choose a service</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="My enquiries, track your requests"
            activeOpacity={0.7}
            hitSlop={8}
            style={styles.enquiriesLink}
            onPress={() => navigation.navigate('CleaningRestorationEnquiries')}
          >
            <MaterialCommunityIcons name="clipboard-text-outline" size={20} color={CARE.text} />
            <Text style={styles.enquiriesText}>My enquiries</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={CARE.text} />
          </TouchableOpacity>
        </View>

        {types.length > 1 && (
          <ServiceSegmentedTabs types={types} selectedId={String(selectedTypeId)} onSelect={setSelectedTypeId} />
=======
        {types.length > 1 && (
          <View style={styles.serviceRow}>
            <ServiceSegmentedTabs types={types} selectedId={String(selectedTypeId)} onSelect={setSelectedTypeId} />
          </View>
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        )}

        {(isLoading || types.length > 0) && !failedQuery && !noProvider && (
          <Text accessibilityRole="header" style={styles.sectionTitle}>{heading}</Text>
        )}

        {isLoading ? (
          <View style={[styles.grid, { gap }]}>
            {[0, 1, 2, 3, 4, 5].map(key => (
<<<<<<< HEAD
              <View key={key} accessibilityLabel="Loading category" style={[styles.skeletonCard, { width: columnWidth, height: cardHeight }]}>
=======
              <View key={key} accessibilityLabel="Loading category" style={[styles.skeletonCard, { width: columnWidth, height: tileHeight }]}>
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
                <View style={styles.skeletonLines}>
                  <View style={styles.skeletonLine} />
                  <View style={styles.skeletonLineShort} />
                </View>
                <View style={[styles.skeletonArt, { width: columnWidth * 0.36, height: cardHeight * 0.62 }]} />
              </View>
            ))}
          </View>
        ) : failedQuery ? (
          <StateCard
<<<<<<< HEAD
            icon="cloud-alert-outline"
=======
            icon="wifi-alert"
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
            title="We couldn’t load the services"
            message={errorMessage || 'Check your connection and try again.'}
            actionLabel="Try again"
            onAction={retry}
          />
        ) : noProvider ? (
          <StateCard
            icon="shimmer"
            title="A little more care, coming soon"
            message="We aren’t taking new enquiries right now. Please check back soon."
          />
        ) : types.length === 0 ? (
          <StateCard icon="shimmer" title="No services yet" message="Services will appear here soon." />
        ) : categories.length ? (
          <View style={[styles.grid, { gap }]}>
            {categories.map((item, index) => {
              const fullWidth = lastIsAlone && index === categories.length - 1;
              return (
                <Animated.View
                  key={`${selectedTypeId}-${item.id}`}
                  entering={reducedMotion ? undefined : FadeIn.delay(Math.min(index, 8) * 30).duration(220)}
                >
                  <ServiceCategoryCard
                    item={item}
                    serviceKind={serviceKind}
                    width={fullWidth ? contentWidth : columnWidth}
                    columnWidth={columnWidth}
                    height={tileHeight}
                    unavailable={!isAcceptingEnquiries(item)}
                    onPress={openCategory}
                  />
                </Animated.View>
              );
            })}
          </View>
        ) : (
          <StateCard icon="shimmer" title="Nothing here yet" message="Please check back in a little while." />
        )}

        <View style={styles.howSection}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: howOpen }}
            accessibilityLabel="How it works"
            activeOpacity={0.7}
            onPress={toggleHow}
            style={styles.howHeader}
          >
            <Text style={styles.howTitle}>How it works</Text>
            <MaterialCommunityIcons name={howOpen ? 'chevron-up' : 'chevron-down'} size={24} color={CARE.text} />
          </TouchableOpacity>
          {howOpen && (
            <View style={styles.steps}>
              {STEPS.map((step, index) => (
                <React.Fragment key={step.label}>
                  {index > 0 && <View style={styles.stepLine} />}
                  <View style={styles.step}>
                    <View style={styles.stepIcon}>
                      <MaterialCommunityIcons name={step.icon} size={18} color={CARE.text} />
                    </View>
                    <Text style={styles.stepText}>{step.label}</Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
<<<<<<< HEAD
=======
      <CleaningBottomBar active="Home" />
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    </Page>
  );
}

function StateCard({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { styles, CARE } = useStyles();
  return (
    <View style={styles.stateCard}>
      <View style={styles.stateIcon}><MaterialCommunityIcons name={icon} size={24} color={CARE.text} /></View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateMessage}>{message}</Text>
      {!!actionLabel && !!onAction && (
        <TouchableOpacity accessibilityRole="button" activeOpacity={0.85} onPress={onAction} style={styles.stateAction}>
          <MaterialCommunityIcons name="refresh" size={16} color={CARE.onInk} />
          <Text style={styles.stateActionText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  content: { alignSelf: 'center', paddingHorizontal: H_PADDING, paddingTop: 4, paddingBottom: 32 },

<<<<<<< HEAD
  serviceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 14, gap: 8 },
  serviceTitle: { flexShrink: 1, color: CARE.text, fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.2 },
  enquiriesLink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  enquiriesText: { color: CARE.text, fontSize: 15, fontWeight: '600' },

  sectionTitle: { color: CARE.text, fontSize: 19, lineHeight: 25, fontWeight: '800', letterSpacing: -0.3, marginTop: 22, marginBottom: 14 },
=======
  serviceRow: { marginTop: 16 },
  sectionTitle: { color: CARE.text, fontSize: 17, lineHeight: 23, fontWeight: '700', textAlign: 'center', marginTop: 22, marginBottom: 14 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  skeletonCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, paddingHorizontal: 14, backgroundColor: CARE.surfaceSoft },
  skeletonLines: { flex: 1, gap: 8 },
  skeletonLine: { height: 12, width: '70%', backgroundColor: CARE.border, borderRadius: 6 },
  skeletonLineShort: { height: 12, width: '30%', backgroundColor: CARE.border, borderRadius: 6 },
  skeletonArt: { borderRadius: 12, backgroundColor: CARE.border },

  stateCard: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 22, backgroundColor: CARE.surfaceSoft, borderRadius: 20, marginTop: 20 },
  stateIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  stateTitle: { color: CARE.text, fontSize: 16, lineHeight: 22, fontWeight: '700', textAlign: 'center' },
<<<<<<< HEAD
  stateMessage: { color: CARE.muted, fontSize: 13.5, lineHeight: 20, textAlign: 'center', marginTop: 4 },
=======
  stateMessage: { color: CARE.muted, fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 4 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  stateAction: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 18, borderRadius: 999, backgroundColor: CARE.ink, marginTop: 16 },
  stateActionText: { color: CARE.onInk, fontWeight: '700', fontSize: 14 },

  howSection: { marginTop: 24, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border },
  howHeader: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
<<<<<<< HEAD
  howTitle: { color: CARE.text, fontSize: 16.5, fontWeight: '700' },
=======
  howTitle: { color: CARE.text, fontSize: 16, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  steps: { flexDirection: 'row', alignItems: 'flex-start', paddingBottom: 8 },
  step: { width: 84, alignItems: 'center', gap: 8 },
  stepIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center' },
  stepLine: { flex: 1, height: 1, backgroundColor: CARE.border, marginTop: 20 },
  stepText: { color: CARE.muted, fontSize: 12, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
}));

