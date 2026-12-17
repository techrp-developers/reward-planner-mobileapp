import { createCareStyles } from '../theme/cleaningRestorationTokens';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import type { HomeStackParamList } from '../../../services/navigation/type';
import { getCleaningRestorationError, getProviderCategories, getProviderTypes, getProviders, isAcceptingEnquiries, isCatalogueItemActive } from '../api/cleaningRestorationAPI';
import CleaningRestorationArtwork from '../components/CleaningRestorationArtwork';
import { Page, PrimaryButton, useCommonStyles } from '../components/CleaningRestorationShared';
import { elevation } from '../theme/cleaningRestorationTokens';

type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationHome'>;

export default function CleaningRestorationHomeScreen({ navigation }: Props) {
  const { styles, CARE } = useStyles();
  const { styles: common } = useCommonStyles();
  const [providerId, setProviderId] = React.useState('');
  const [serviceTypeId, setServiceTypeId] = React.useState('');
  const providersQuery = useQuery({
    queryKey: ['cleaning-restoration', 'providers'],
    queryFn: getProviders,
    retry: false,
  });
  const providers = React.useMemo(
    () => (providersQuery.data || []).filter(isCatalogueItemActive),
    [providersQuery.data],
  );
  React.useEffect(() => {
    if (!providers.length) {
      setProviderId('');
      return;
    }
    if (!providers.some(provider => String(provider.id) === providerId)) {
      setProviderId(String((providers.find(isAcceptingEnquiries) || providers[0]).id));
    }
  }, [providerId, providers]);

  const selectedProvider = providers.find(provider => String(provider.id) === providerId);
  const typesQuery = useQuery({
    queryKey: ['cleaning-restoration', 'provider-types', providerId],
    queryFn: () => getProviderTypes(providerId),
    enabled: !!providerId,
    retry: false,
  });
  const types = React.useMemo(
    () => (typesQuery.data || []).filter(isCatalogueItemActive),
    [typesQuery.data],
  );
  React.useEffect(() => {
    if (!types.length) {
      setServiceTypeId('');
      return;
    }
    if (!types.some(type => String(type.id) === serviceTypeId)) {
      setServiceTypeId(String((types.find(isAcceptingEnquiries) || types[0]).id));
    }
  }, [serviceTypeId, types]);

  const selectedType = types.find(type => String(type.id) === serviceTypeId);
  const categoriesQuery = useQuery({
    queryKey: ['cleaning-restoration', 'categories', providerId, serviceTypeId],
    queryFn: () => getProviderCategories(providerId, serviceTypeId),
    enabled: !!providerId && !!selectedType && isAcceptingEnquiries(selectedType),
    retry: false,
  });
  const categories = (categoriesQuery.data || []).filter(isCatalogueItemActive);
  const canStart = Boolean(
    selectedProvider &&
    isAcceptingEnquiries(selectedProvider) &&
    selectedType &&
    isAcceptingEnquiries(selectedType),
  );
  const retryMessage = providersQuery.isError
    ? getCleaningRestorationError(providersQuery.error).message
    : getCleaningRestorationError(typesQuery.error).message;

  const startEnquiry = () => {
    if (!selectedProvider || !selectedType || !canStart) return;
    navigation.navigate('CleaningRestorationCategories', {
      providerId: String(selectedProvider.id),
      providerName: selectedProvider.name,
      serviceType: selectedType,
    });
  };
  const browseCategory = (categoryId?: string) => {
    if (!selectedProvider || !selectedType || !canStart) return;
    navigation.navigate('CleaningRestorationCategories', {
      providerId: String(selectedProvider.id),
      providerName: selectedProvider.name,
      serviceType: selectedType,
      ...(categoryId ? { selectedCategoryIds: [categoryId] } : {}),
    });
  };

  return (
    <Page title="Cleaning & Restoration" back={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={[common.body, styles.content]} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>ESSENTIAL CARE, MADE SIMPLE</Text>
            <Text style={styles.heroTitle}>A fresh start for the things you love.</Text>
            <Text style={styles.heroSubtitle}>Choose a service and a local provider to get a tailored quote.</Text>
          </View>
          <View style={styles.heroArt}>
            <MaterialCommunityIcons name="shimmer" size={40} color={CARE.text} />
          </View>
        </View>

        <View style={styles.headingRow}>
          <View>
            <Text style={styles.sectionTitle}>Choose your provider</Text>
            <Text style={styles.sectionSubtitle}>Available care partners</Text>
          </View>
          <MaterialCommunityIcons name="store-marker-outline" size={21} color={CARE.text} />
        </View>

        {providersQuery.isLoading ? (
          <View style={styles.loading}><ActivityIndicator color={CARE.text} /><Text style={common.muted}>Finding service providers…</Text></View>
        ) : providersQuery.isError ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>We couldn’t load providers.</Text>
            <Text style={common.muted}>{retryMessage || 'Check your connection and try again.'}</Text>
            <Pressable accessibilityRole="button" onPress={() => providersQuery.refetch()} style={styles.retry}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : providers.length ? (
          <View style={styles.providerList}>
            {providers.map(provider => {
              const isSelected = String(provider.id) === providerId;
              const accepting = isAcceptingEnquiries(provider);
              return (
                <Pressable
                  key={String(provider.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${provider.name}, ${accepting ? 'accepting enquiries' : 'not accepting enquiries'}`}
                  accessibilityState={{ selected: isSelected, disabled: !accepting }}
                  onPress={() => accepting && setProviderId(String(provider.id))}
                  style={({ pressed }) => [styles.providerCard, isSelected && styles.providerSelected, !accepting && styles.providerUnavailable, pressed && accepting && styles.pressed]}
                >
                  <View style={styles.providerIcon}>
                    <MaterialCommunityIcons name="storefront-outline" size={22} color={CARE.text} />
                  </View>
                  <View style={styles.providerCopy}>
                    <Text style={styles.providerName}>{provider.name}</Text>
                    <Text style={[styles.availability, accepting ? styles.accepting : styles.notAccepting]}>
                      {accepting ? 'Accepting enquiries' : 'Not accepting enquiries'}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name={isSelected ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={isSelected ? CARE.text : CARE.muted} />
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>No active providers right now.</Text>
            <Text style={common.muted}>Please check back soon.</Text>
          </View>
        )}

        <View style={[styles.headingRow, styles.typeHeading]}>
          <View>
            <Text style={styles.sectionTitle}>What do you need?</Text>
            <Text style={styles.sectionSubtitle}>Select a service type</Text>
          </View>
          <MaterialCommunityIcons name="layers-outline" size={21} color={CARE.text} />
        </View>
        {typesQuery.isLoading ? (
          <View style={styles.loading}><ActivityIndicator color={CARE.text} /><Text style={common.muted}>Loading services…</Text></View>
        ) : typesQuery.isError ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>We couldn’t load service types.</Text>
            <Text style={common.muted}>{retryMessage || 'Check your connection and try again.'}</Text>
            <Pressable accessibilityRole="button" onPress={() => typesQuery.refetch()} style={styles.retry}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : types.length ? (
          <View style={styles.typesList}>
            {types.map(type => {
              const isSelected = String(type.id) === serviceTypeId;
              const accepting = isAcceptingEnquiries(type);
              return (
                <Pressable
                  key={String(type.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${type.name} services${accepting ? '' : ', currently unavailable'}`}
                  accessibilityState={{ selected: isSelected, disabled: !accepting }}
                  onPress={() => accepting && setServiceTypeId(String(type.id))}
                  style={({ pressed }) => [styles.typeCard, isSelected && styles.typeSelected, !accepting && styles.providerUnavailable, pressed && accepting && styles.pressed]}
                >
                  <View style={[styles.typeIcon, isSelected && styles.typeIconSelected]}>
                    <MaterialCommunityIcons name={type.code.toLowerCase().includes('restor') ? 'tools' : 'spray-bottle'} size={23} color={CARE.text} />
                  </View>
                  <View style={styles.typeCopy}>
                    <Text style={styles.providerName}>{type.name}</Text>
                    {!!type.description && <Text style={styles.sectionSubtitle}>{type.description}</Text>}
                    {!accepting && <Text style={[styles.availability, styles.notAccepting]}>Currently unavailable</Text>}
                  </View>
                  <MaterialCommunityIcons name={isSelected ? 'check-circle' : 'circle-outline'} size={22} color={isSelected ? CARE.text : CARE.muted} />
                </Pressable>
              );
            })}
          </View>
        ) : !typesQuery.isLoading && selectedProvider ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>No service types are available.</Text>
            <Text style={common.muted}>Choose another provider or check back later.</Text>
          </View>
        ) : null}

        <View style={[styles.headingRow, styles.typeHeading]}>
          <View>
            <Text style={styles.sectionTitle}>Explore categories</Text>
            <Text style={styles.sectionSubtitle}>Browse items this provider can care for</Text>
          </View>
          <MaterialCommunityIcons name="view-grid-outline" size={21} color={CARE.text} />
        </View>
        {categoriesQuery.isLoading ? (
          <View style={styles.loading}><ActivityIndicator color={CARE.text} /><Text style={common.muted}>Loading categories…</Text></View>
        ) : categoriesQuery.isError ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>We couldn’t load categories.</Text>
            <Text style={common.muted}>{getCleaningRestorationError(categoriesQuery.error).message || 'Check your connection and try again.'}</Text>
            <Pressable accessibilityRole="button" onPress={() => categoriesQuery.refetch()} style={styles.retry}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : categories.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
            {categories.map(category => (
              <Pressable
                key={String(category.id)}
                accessibilityRole="button"
                accessibilityLabel={`Browse ${category.name}${isAcceptingEnquiries(category) ? '' : ', currently unavailable'}`}
                accessibilityState={{ disabled: !isAcceptingEnquiries(category) }}
                disabled={!isAcceptingEnquiries(category)}
                onPress={() => browseCategory(String(category.id))}
                style={({ pressed }) => [styles.categoryCard, pressed && styles.pressed]}
              >
                <CleaningRestorationArtwork item={category} size={44} />
                <Text numberOfLines={1} style={styles.categoryName}>{category.name}</Text>
                {!isAcceptingEnquiries(category) && <Text style={styles.categoryUnavailable}>Unavailable</Text>}
              </Pressable>
            ))}
          </ScrollView>
        ) : selectedType && !categoriesQuery.isLoading && !categoriesQuery.isError ? (
          <View style={styles.stateCard}>
            <Text style={common.muted}>No categories are available for this service type.</Text>
          </View>
        ) : null}

        <View style={styles.benefitRow}>
          <MaterialCommunityIcons name="format-list-checks" size={19} color={CARE.text} />
          <Text style={styles.benefitText}>Browse categories, add multiple items and request a quote.</Text>
        </View>
        <PrimaryButton label="Start enquiry" disabled={!canStart} onPress={startEnquiry} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View my enquiries"
          onPress={() => navigation.navigate('CleaningRestorationEnquiries')}
          style={styles.enquiriesButton}
        >
          <MaterialCommunityIcons name="clipboard-text-outline" size={19} color={CARE.text} />
          <Text style={styles.enquiriesText}>My enquiries</Text>
        </Pressable>
      </ScrollView>
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE, visualColors }) => StyleSheet.create({
  content: { paddingTop: 16, paddingBottom: 32 },
  hero: { minHeight: 174, borderRadius: 24, padding: 20, backgroundColor: CARE.accentSoft, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', marginBottom: 26 },
  heroCopy: { flex: 1, paddingRight: 8 },
  heroArt: { width: 68, height: 68, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: visualColors.cFFFFFF },
  eyebrow: { color: CARE.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 8 },
  heroTitle: { color: CARE.text, fontSize: 22, lineHeight: 28, fontWeight: '800' },
  heroSubtitle: { color: CARE.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  typeHeading: { marginTop: 25 },
  sectionTitle: { color: CARE.text, fontSize: 18, fontWeight: '700' },
  sectionSubtitle: { color: CARE.muted, fontSize: 13, lineHeight: 18, marginTop: 4 },
  providerList: { gap: 10 },
  providerCard: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: CARE.border, borderRadius: 18, backgroundColor: visualColors.cFFFFFF, ...elevation.card },
  providerSelected: { borderColor: CARE.accent, backgroundColor: CARE.accentSoft },
  providerUnavailable: { opacity: 0.62 },
  providerIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: CARE.surfaceSoft },
  providerCopy: { flex: 1, gap: 4 },
  providerName: { color: CARE.text, fontSize: 15, fontWeight: '700' },
  availability: { fontSize: 12, fontWeight: '600' },
  accepting: { color: CARE.success },
  notAccepting: { color: CARE.muted },
  typesList: { gap: 10 },
  categoryList: { gap: 10, paddingRight: 4, paddingBottom: 4 },
  categoryCard: { width: 112, minHeight: 112, alignItems: 'flex-start', justifyContent: 'space-between', padding: 12, borderWidth: 1, borderColor: CARE.border, borderRadius: 16, backgroundColor: visualColors.cFFFFFF, ...elevation.card },
  categoryName: { width: '100%', color: CARE.text, fontSize: 13, fontWeight: '700', marginTop: 8 },
  categoryUnavailable: { color: CARE.muted, fontSize: 11, marginTop: 4 },
  typeCard: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: CARE.border, borderRadius: 18, backgroundColor: visualColors.cFFFFFF, ...elevation.card },
  typeSelected: { borderColor: CARE.accent, backgroundColor: CARE.accentSoft },
  typeIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: CARE.surfaceSoft },
  typeIconSelected: { backgroundColor: CARE.accentSoft },
  typeCopy: { flex: 1 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  loading: { minHeight: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: CARE.surfaceSoft, borderRadius: 16 },
  stateCard: { gap: 8, padding: 16, borderRadius: 16, backgroundColor: CARE.surfaceSoft },
  stateTitle: { color: CARE.text, fontSize: 15, fontWeight: '700' },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 10 },
  retryText: { color: CARE.text, fontWeight: '700' },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 16, backgroundColor: CARE.surfaceSoft, marginTop: 22, marginBottom: 16 },
  benefitText: { flex: 1, color: CARE.text, fontSize: 13, lineHeight: 19 },
  enquiriesButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 },
  enquiriesText: { color: CARE.text, fontSize: 14, fontWeight: '700' },
}));
