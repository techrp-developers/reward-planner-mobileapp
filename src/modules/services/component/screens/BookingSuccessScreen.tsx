import EmployeeAds from '../../../ads/EmployeeAds';
import React, { useCallback } from 'react';
import { ActivityIndicator, BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '../../navigation/type';
import type { PaymentNextAction } from '../../types/ServiceBookingTypes';
import { fetchParentOrderDocuments } from '../../api/DocumentAPI';
import Successfully, { useConfirmationColors } from '../constant/Successfully';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import { nextActionFromDocuments } from '../../utils/nextActionFromDocuments';

// Kept exported from here too: existing callers and tests import it from this screen.
export { nextActionFromDocuments };

type RouteT = RouteProp<HomeStackParamList, 'BookingSuccess'>;
type Nav = NativeStackNavigationProp<HomeStackParamList>;

/** Shown only after server-verified payment. Actions follow the backend's next_action. */
export default function BookingSuccessScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<RouteT>();
  const colors = useConfirmationColors();
  const bottom = Math.max(useBottomTabsInset(), useSafeAreaInsets().bottom);

  // Confirmed through payment-status polling: ask the order what it needs.
  const docsQuery = useQuery({
    queryKey: ['service-order-documents', params.parent_order_id],
    queryFn: () => fetchParentOrderDocuments(params.parent_order_id),
    enabled: !params.next_action,
    staleTime: 0,
  });
  const nextAction: PaymentNextAction | null =
    params.next_action ?? (docsQuery.data?.data ? nextActionFromDocuments(docsQuery.data.data) : null);

  const trackService = useCallback(() => {
    navigation.reset({
      index: 1,
      routes: [{ name: 'Home' }, { name: 'ServiceOrderDetail', params: { parent_order_id: params.parent_order_id } }],
    });
  }, [navigation, params.parent_order_id]);

  const uploadDocuments = useCallback(() => {
    navigation.reset({
      index: 2,
      routes: [
        { name: 'Home' },
        { name: 'ServiceOrderDetail', params: { parent_order_id: params.parent_order_id } },
        { name: 'DocumentUpload', params: { order_id: params.order_id ?? 0, parent_order_id: params.parent_order_id } },
      ],
    });
  }, [navigation, params.order_id, params.parent_order_id]);

  // Hardware back never returns to the paid checkout.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      trackService();
      return true;
    });
    return () => sub.remove();
  }, [trackService]));

  const refs = params.booking_references ?? [];
  const docsNote =
    nextAction === 'upload_documents'
      ? `Upload ${params.documents_required ? `${params.documents_required} required document${params.documents_required === 1 ? '' : 's'}` : 'your documents'} to start your service.`
      : nextAction === 'upload_optional_documents_or_track'
        ? 'No documents are required. You can add optional documents if you have them.'
        : 'No documents are needed. We’ll keep you updated as your service progresses.';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Successfully
          title="Booking Successful!"
          description="Payment confirmed. Your booking is placed."
        />

        {refs.length ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardLabel, { color: colors.muted }]}>
              {refs.length === 1 ? 'Booking reference' : 'Booking references'}
            </Text>
            {refs.map(ref => (
              <Text key={ref} style={[styles.ref, { color: colors.text }]} selectable>{ref}</Text>
            ))}
          </View>
        ) : null}

        {params.service_names?.length ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardLabel, { color: colors.muted }]}>Services</Text>
            {params.service_names.map(name => (
              <Text key={name} style={[styles.serviceName, { color: colors.text }]}>{name}</Text>
            ))}
          </View>
        ) : null}

        <View style={[styles.card, styles.nextCard, { backgroundColor: colors.inset }]}>
          <MaterialIcons name={nextAction === 'upload_documents' ? 'upload-file' : 'track-changes'} size={22} color={colors.text} />
          <View style={styles.nextBody}>
            <Text style={[styles.nextTitle, { color: colors.text }]}>Next step</Text>
            {nextAction ? (
              <Text style={[styles.nextText, { color: colors.muted }]}>{docsNote}</Text>
            ) : (
              <ActivityIndicator style={styles.inlineLoader} color={colors.text} />
            )}
          </View>
        </View>
        {refs.length > 0 && <EmployeeAds placement="payment_success" />}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottom + 16, borderTopColor: colors.border, backgroundColor: colors.surface }]}>
        {nextAction === 'upload_documents' ? (
          <>
            <TouchableOpacity style={[styles.primary, { backgroundColor: colors.button }]} onPress={uploadDocuments} accessibilityRole="button">
              <Text style={[styles.primaryText, { color: colors.onButton }]}>Upload Documents</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={trackService} accessibilityRole="button">
              <Text style={[styles.secondaryText, { color: colors.text }]}>I'll Upload Later</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity
              disabled={!nextAction}
              style={[styles.primary, { backgroundColor: colors.button }, !nextAction && styles.disabled]}
              onPress={trackService}
              accessibilityRole="button"
            >
              <Text style={[styles.primaryText, { color: colors.onButton }]}>Track Service</Text>
            </TouchableOpacity>
            {nextAction === 'upload_optional_documents_or_track' ? (
              <TouchableOpacity style={styles.secondary} onPress={uploadDocuments} accessibilityRole="button">
                <Text style={[styles.secondaryText, { color: colors.text }]}>Upload Optional Documents</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 16, gap: 14 },
  card: { alignSelf: 'stretch', borderRadius: 16, borderWidth: 1, padding: 16 },
  cardLabel: { fontSize: 13, fontWeight: '500' },
  ref: { marginTop: 6, fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
  serviceName: { marginTop: 6, fontSize: 14, fontWeight: '500' },
  nextCard: { flexDirection: 'row', gap: 12, borderWidth: 0 },
  nextBody: { flex: 1 },
  nextTitle: { fontSize: 15, fontWeight: '700' },
  nextText: { marginTop: 4, fontSize: 14, lineHeight: 19 },
  inlineLoader: { alignSelf: 'flex-start', marginTop: 6 },
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  primary: { minHeight: 50, borderRadius: 25, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  primaryText: { textAlign: 'center', fontSize: 15, fontWeight: '700' },
  secondary: { minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.5 },
});
