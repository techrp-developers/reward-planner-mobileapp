import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import OrderItemCard from '../../../../modules/common/order/OrderItemCard';
import {
  getServiceCancellationReasons,
  requestServiceOrderCancellation,
  type ServiceCancellationReason,
} from '../../api/OrderAPI';
import type { HomeStackParamList } from '../../navigation/type';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import OrderHeading from '../../../../modules/ecommerce/constants/heading/OrderHeading';
import { ORDER_PAYMENT_FLOW_ROUTES } from '../../../../modules/common/order/returnToModuleHome';

type Nav = NativeStackNavigationProp<HomeStackParamList>;
type RouteT = RouteProp<HomeStackParamList, 'ServiceCancellationRequest'>;

const NAVY = '#111111';

/** A friendly icon per reason, picked from the wording (falls back to a neutral one). */
const reasonIcon = (text: string): string => {
  const t = text.toLowerCase();
  if (/(price|cost|expens|cheap|afford|amount|fee)/.test(t)) return 'cash-multiple';
  if (/(time|delay|late|wait|slow|long)/.test(t)) return 'clock-outline';
  if (/(mistake|wrong|accident|by error|duplicate)/.test(t)) return 'alert-circle-outline';
  if (/(need|require|no longer|not required|change.*mind)/.test(t)) return 'close-circle-outline';
  if (/(another|alternative|other|competitor|better)/.test(t)) return 'swap-horizontal';
  if (/(document|detail|information|form)/.test(t)) return 'file-document-outline';
  return 'help-circle-outline';
};

export default function ServiceCancellationRequest() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>();
  const servicesTheme = useServicesTheme();
  const bottomTabsInset = useBottomTabsInset();
  const route = useRoute<RouteT>();
  const {
    service_order_id,
    parent_order_id,
    order_ref,
    service_name,
    variant_name,
    image_url,
  } = route.params;

  const [reasons, setReasons] = useState<ServiceCancellationReason[]>([]);
  const [selectedReason, setSelectedReason] = useState<ServiceCancellationReason | null>(null);
  const [comment, setComment] = useState('');
  const [loadingReasons, setLoadingReasons] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const loadReasons = useCallback(async () => {
    setLoadingReasons(true);
    try {
      const res = await getServiceCancellationReasons();
      setReasons(res.reasons);
    } catch (err: any) {
      Alert.alert(
        'Unable to load reasons',
        err?.message || 'Please try again in a moment.'
      );
      setReasons([]);
    } finally {
      setLoadingReasons(false);
    }
  }, []);

  useEffect(() => {
    loadReasons();
  }, [loadReasons]);

  const isReasonOther = /isn.t listed|not listed|other/i.test(
    selectedReason?.reason_text || ''
  );
  const isSubmitDisabled =
    !selectedReason || submitting || (isReasonOther && comment.trim().length === 0);

  const submitCancellation = async () => {
    if (!selectedReason) {
      Alert.alert('Reason required', 'Please select a cancellation reason.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await requestServiceOrderCancellation({
        service_order_id,
        reason_id: selectedReason.reason_id,
        comment,
      });

      if (res?.success) {
        setSubmitted(true);
        return;
      }

      Alert.alert(translateUi('common:requestFailed'), res?.message || 'Unable to submit cancellation request.');
    } catch (err: any) {
      Alert.alert(
        translateUi('common:requestFailed'),
        err?.message || 'Unable to submit cancellation request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: servicesTheme.colors.background }]}>
        <ScrollView contentContainerStyle={[styles.confirmScroll, { paddingBottom: bottomTabsInset + 32, backgroundColor: servicesTheme.colors.background }]}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => navigation.navigate('ServiceOrderDetail', { parent_order_id })}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialCommunityIcons name="close" size={26} color={servicesTheme.colors.text} />
          </TouchableOpacity>

          <View style={styles.confirmCard}>
            <View style={styles.successBadge}>
              <View style={styles.successCircle}>
                <MaterialCommunityIcons name="check" size={38} color="#FFFFFF" />
              </View>
            </View>
            <Text style={[styles.confirmTitle, { color: servicesTheme.colors.textStrong }]}>Cancellation requested</Text>
            <Text style={[styles.confirmSubtitle, { color: servicesTheme.colors.muted }]}>
              We've received your request and our team will review it shortly. We'll keep you posted on the refund.
            </Text>
            <TouchableOpacity
              style={[styles.confirmPrimary, { backgroundColor: servicesTheme.colors.button }]}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('ServiceOrderDetail', { parent_order_id })}
            >
              <Text style={styles.confirmPrimaryText}>View order details</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.confirmContent}>
            <OrderItemCard
              image={
                image_url ? (
                  <Image source={{ uri: image_url }} style={styles.productImage} />
                ) : (
                  <MaterialCommunityIcons name="file-document-outline" size={34} color={servicesTheme.colors.primary} />
                )
              }
              title={service_name || 'Service'}
              weight={variant_name || 'Cancellation requested'}
              orderId={order_ref}
            />
          </View>

          <View style={[styles.confirmActions, { backgroundColor: servicesTheme.colors.surface }]}>
            <TouchableOpacity
              style={styles.confirmActionRow}
              onPress={() => navigation.navigate('Home')}
              activeOpacity={0.75}
            >
              <Text style={[styles.confirmActionText, { color: servicesTheme.colors.text }]}>Keep Shopping</Text>
              <MaterialCommunityIcons name="chevron-right" size={22} color={servicesTheme.colors.subtle} />
            </TouchableOpacity>

            <View style={[styles.confirmDivider, { backgroundColor: servicesTheme.colors.divider }]} />

            <TouchableOpacity
              style={styles.confirmActionRow}
              onPress={() => navigation.navigate('MyOrder')}
              activeOpacity={0.75}
            >
              <Text style={[styles.confirmActionText, { color: servicesTheme.colors.text }]}>View All Orders</Text>
              <MaterialCommunityIcons name="chevron-right" size={22} color={servicesTheme.colors.subtle} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: servicesTheme.colors.background }]}>
      <OrderHeading
        title="Request Cancellation"
        isDark={servicesTheme.isDark}
        interceptSystemBack
        fallbackRouteNames={['ServiceOrderDetail', 'MyOrder', 'Home']}
        blockedPreviousRouteNames={ORDER_PAYMENT_FLOW_ROUTES}
        onHelpPress={() => navigation.navigate('HelpForm', { context: 'services' })}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: 24 }]}
      >
        <OrderItemCard
          image={
            image_url ? (
              <Image source={{ uri: image_url }} style={styles.productImage} />
            ) : (
              <MaterialCommunityIcons name="file-document-outline" size={34} color={servicesTheme.colors.primary} />
            )
          }
          title={service_name || 'Service'}
          weight={variant_name || 'Service cancellation request'}
          orderId={order_ref}
        />

        <View style={[styles.introCard, { backgroundColor: servicesTheme.colors.surfaceAlt }]}>
          <View style={[styles.introIcon, { backgroundColor: servicesTheme.colors.surface }]}>
            <MaterialCommunityIcons name="heart-broken-outline" size={22} color={servicesTheme.colors.text} />
          </View>
          <View style={styles.introCopy}>
            <Text style={[styles.introTitle, { color: servicesTheme.colors.textStrong }]}>We're sorry to see you go</Text>
            <Text style={[styles.introText, { color: servicesTheme.colors.muted }]}>
              Tell us why so we can improve. Our team reviews every request.
            </Text>
          </View>
        </View>

        <View style={styles.steps}>
          <View style={[styles.stepDot, { backgroundColor: servicesTheme.colors.button }]}>
            <Text style={styles.stepDotText}>1</Text>
          </View>
          <Text style={[styles.stepLabel, { color: servicesTheme.colors.textStrong }]}>Choose a reason</Text>
          <View style={[styles.stepLine, { backgroundColor: selectedReason ? servicesTheme.colors.button : servicesTheme.colors.divider }]} />
          <View style={[styles.stepDot, { backgroundColor: selectedReason ? servicesTheme.colors.button : servicesTheme.colors.divider }]}>
            <Text style={[styles.stepDotText, !selectedReason && { color: servicesTheme.colors.muted }]}>2</Text>
          </View>
          <Text style={[styles.stepLabel, { color: selectedReason ? servicesTheme.colors.textStrong : servicesTheme.colors.muted }]}>Add a note</Text>
        </View>

        <View style={[styles.reasonCard, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.isDark ? servicesTheme.colors.border : 'transparent' }]}>
          <View style={styles.reasonHeader}>
            <Text style={[styles.reasonTitle, { color: servicesTheme.colors.textStrong }]}>Why are you cancelling?</Text>
          </View>

          {loadingReasons ? (
            <View style={styles.loadingReasons}>
              <ActivityIndicator color={servicesTheme.colors.primary} />
              <Text style={[styles.loadingReasonText, { color: servicesTheme.colors.muted }]}>Loading reasons...</Text>
            </View>
          ) : null}

          {!loadingReasons && reasons.map(reason => {
            const active = selectedReason?.reason_id === reason.reason_id;
            return (
              <TouchableOpacity
                key={reason.reason_id}
                style={[
                  styles.reasonRow,
                  { backgroundColor: active ? servicesTheme.colors.surfaceAlt : 'transparent', borderColor: active ? servicesTheme.colors.text : servicesTheme.colors.border },
                ]}
                activeOpacity={0.8}
                onPress={() => setSelectedReason(active ? null : reason)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <View style={[styles.reasonIcon, { backgroundColor: active ? servicesTheme.colors.button : servicesTheme.colors.surfaceAlt }]}>
                  <MaterialCommunityIcons name={reasonIcon(reason.reason_text)} size={19} color={active ? '#FFFFFF' : servicesTheme.colors.text} />
                </View>
                <Text style={[styles.reasonText, { color: servicesTheme.colors.text, fontWeight: active ? '700' : '500' }]}>{reason.reason_text}</Text>
                <MaterialCommunityIcons
                  name={active ? 'check-circle' : 'circle-outline'}
                  size={22}
                  color={active ? servicesTheme.colors.text : servicesTheme.colors.border}
                />
              </TouchableOpacity>
            );
          })}

          {!loadingReasons && !selectedReason && reasons.length === 0 ? (
            <View style={[styles.emptyReasonBox, { backgroundColor: servicesTheme.colors.surfaceAlt, borderColor: servicesTheme.colors.border }]}>
              <Text style={[styles.emptyReasonText, { color: servicesTheme.colors.muted }]}>
                No cancellation reasons are available right now.
              </Text>
              <TouchableOpacity onPress={loadReasons} style={styles.retryReasonsButton}>
                <Text style={[styles.retryReasonsText, { color: servicesTheme.colors.primary }]}>{translateUi('common:retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

        </View>

        {selectedReason ? (
          <View style={[styles.commentBox, { backgroundColor: servicesTheme.colors.surface, borderColor: servicesTheme.isDark ? servicesTheme.colors.border : 'transparent' }]}>
            <Text style={[styles.commentLabel, { color: servicesTheme.colors.text }]}>
              Add a note{isReasonOther ? ' *' : ' (optional)'}
            </Text>
            <TextInput
              placeholder="Anything else you'd like us to know?"
              placeholderTextColor={servicesTheme.colors.subtle}
              value={comment}
              onChangeText={setComment}
              multiline
              textAlignVertical="top"
              maxLength={300}
              style={[styles.commentInput, { color: servicesTheme.colors.text, backgroundColor: servicesTheme.colors.surfaceAlt }]}
            />
            <Text style={[styles.counter, { color: servicesTheme.colors.subtle }]}>{comment.length}/300</Text>
          </View>
        ) : null}

      </ScrollView>

      <View style={[styles.footer, { backgroundColor: servicesTheme.colors.surface, borderTopColor: servicesTheme.colors.divider, paddingBottom: bottomTabsInset + 12 }]}>
        <TouchableOpacity
          activeOpacity={0.9}
          disabled={isSubmitDisabled}
          onPress={submitCancellation}
          style={[styles.submitButton, styles.submitInFooter, { backgroundColor: servicesTheme.colors.button }, isSubmitDisabled && styles.submitButtonDisabled]}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>Submit Request</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  const servicesTheme = useServicesTheme();

  return (
    <View style={[styles.header, { backgroundColor: servicesTheme.colors.surface, borderBottomColor: servicesTheme.colors.divider }]}>
      <TouchableOpacity
        style={styles.headerBack}
        onPress={onBack}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <MaterialCommunityIcons name="chevron-left" size={34} color={servicesTheme.colors.text} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: servicesTheme.colors.textStrong }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E4E4E4',
    backgroundColor: '#FFFFFF',
  },
  headerBack: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  scroll: {
    padding: 16,
    paddingBottom: 32,
  },
  productImage: {
    width: 48,
    height: 48,
    resizeMode: 'contain',
  },
  introCard: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 14 },
  introIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  introCopy: { flex: 1 },
  introTitle: { fontSize: 15, fontFamily: 'Manrope', fontWeight: '700' },
  introText: { fontSize: 12.5, lineHeight: 18, marginTop: 2 },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, paddingHorizontal: 4 },
  stepDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepDotText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  stepLabel: { fontSize: 12.5, fontWeight: '700' },
  stepLine: { flex: 1, height: 2, borderRadius: 1 },
  reasonIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  counter: { alignSelf: 'flex-end', fontSize: 11, marginTop: 6 },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  submitInFooter: { marginTop: 0 },
  reasonCard: {
    marginTop: 16,
    backgroundColor: '#FFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  reasonHeader: {
    marginBottom: 12,
  },
  reasonTitle: {
    fontSize: 15.5,
    fontFamily: 'Manrope',
    fontWeight: '700',
    color: '#111827',
  },
  loadingReasons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  loadingReasonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 14,
    marginBottom: 8,
  },
  reasonRowSelected: {
    backgroundColor: '#FFFFFF',
    borderRadius: 0,
    paddingHorizontal: 0,
    marginBottom: 0,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioOuterActive: {
    borderColor: '#6D5AE6',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6D5AE6',
  },
  reasonText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
    color: '#374151',
  },
  changeReasonText: {
    fontSize: 12,
    color: NAVY,
    fontWeight: '700',
  },
  emptyReasonBox: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
  },
  emptyReasonText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  retryReasonsButton: {
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  retryReasonsText: {
    fontSize: 13,
    color: NAVY,
    fontWeight: '700',
  },
  commentBox: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    backgroundColor: '#FFFFFF',
  },
  commentLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  commentInput: {
    minHeight: 96,
    fontSize: 14,
    borderRadius: 14,
    padding: 12,
    color: '#111827',
  },
  submitButton: {
    height: 54,
    marginTop: 22,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  confirmScroll: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  confirmCard: {
    marginTop: 18,
    marginBottom: 22,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  confirmCopy: {
    flex: 1,
    alignItems: 'flex-start',
    paddingRight: 14,
  },
  confirmTitle: {
    marginTop: 18,
    fontSize: 22,
    lineHeight: 28,
    fontFamily: 'Manrope',
    fontWeight: '800',
    color: '#111111',
    textAlign: 'center',
  },
  confirmSubtitle: {
    marginTop: 8,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    color: '#6B7280',
    fontWeight: '500',
  },
  confirmLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  confirmLinkText: {
    color: '#6026B5',
    fontSize: 14,
    fontWeight: '700',
  },
  confirmPrimary: { marginTop: 20, minHeight: 50, borderRadius: 25, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
  confirmPrimaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  successBadge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F8ED',
  },
  successCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#18A957',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleOne: {
    position: 'absolute',
    left: 8,
    top: 9,
  },
  sparkleTwo: {
    position: 'absolute',
    right: 7,
    bottom: 10,
  },
  confirmContent: {
    marginBottom: 10,
  },
  confirmActions: {
    marginTop: 12,
    backgroundColor: '#FFF',
    paddingHorizontal: 0,
  },
  confirmActionRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4D4D4D',
  },
  confirmDivider: {
    height: 1,
    backgroundColor: '#D4D4D8',
  },
});
