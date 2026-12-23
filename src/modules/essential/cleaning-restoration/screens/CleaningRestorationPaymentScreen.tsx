import React from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import RazorpayCheckout from 'react-native-razorpay';
<<<<<<< HEAD
import type { HomeStackParamList } from '../../../services/navigation/type';
=======
import type { CleaningRestorationParamList } from '../navigation';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import { useAuth } from '../../../common/auth/context/AuthContext';
import {
  createEnquiryPaymentOrder,
  getCleaningRestorationError,
  getEnquiryBill,
  verifyEnquiryPayment,
} from '../api/cleaningRestorationAPI';
import CleaningRestorationArtwork from '../components/CleaningRestorationArtwork';
import { ErrorBanner, Page, PrimaryButton, useCommonStyles } from '../components/CleaningRestorationShared';
import { createCareStyles, footerContentPadding, lightPalette } from '../theme/cleaningRestorationTokens';
import { ENQUIRY_REFRESH_MS, formatEnquiryDate } from './CleaningRestorationEnquiriesScreen';
<<<<<<< HEAD
import { useServiceAutoRefresh } from '../../../services/hooks/useServiceAutoRefresh';
import { formatRupees } from '../utils/cleaningRestorationPricing';
import { isBillPaid, isCheckoutCancelled, paymentChoice, paymentErrorMessage, type PaymentChoice } from '../utils/cleaningRestorationPayment';

type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationPayment'>;
=======
import { useScreenAutoRefresh } from '../../../common/hooks/useScreenAutoRefresh';
import { formatRupees } from '../utils/cleaningRestorationPricing';
import { isBillPaid, isCheckoutCancelled, paymentChoice, paymentErrorMessage, type PaymentChoice } from '../utils/cleaningRestorationPayment';

type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationPayment'>;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
type Notice = { tone: 'info' | 'error'; text: string };

const COIN = '#B7791F';

/**
 * Pay the final bill after the service. The server sets the amount; the
 * customer only chooses whether to use the coins the bill allows. Razorpay
 * opens with the server's order; coins-only bills are settled without it.
 */
export default function CleaningRestorationPaymentScreen({ navigation, route }: Props) {
  const { enquiryId } = route.params;
  const { styles, CARE } = useStyles();
  const { styles: common } = useCommonStyles();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 720);
  const queryClient = useQueryClient();
  const [useCoins, setUseCoins] = React.useState(true);
  const [paying, setPaying] = React.useState(false);
  const payingRef = React.useRef(false);
  const [notice, setNotice] = React.useState<Notice | null>(null);
  const [footerHeight, setFooterHeight] = React.useState(0);
  const query = useQuery({
    queryKey: ['cleaning-restoration', 'bill', enquiryId],
    queryFn: () => getEnquiryBill(enquiryId),
    retry: false,
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const bill = query.data;
  const paid = isBillPaid(bill);
  const choice = paymentChoice(bill, useCoins);
  const canPay = !!bill?.canPay && !paid && !!choice;
  const sameChoice = (a?: PaymentChoice, b?: PaymentChoice) => !!a && !!b && a.coins === b.coins && a.payable === b.payable && a.total === b.total;

  // The team can edit the bill until it is paid. When a newer version arrives, say so and ask
  // the customer to confirm the new amount (the button reads "Confirm & pay").
  const seenVersion = React.useRef<number | undefined>(undefined);
  const [billUpdated, setBillUpdated] = React.useState(false);
  React.useEffect(() => {
    const version = bill?.billAvailable ? bill.billVersion : undefined;
    if (version === undefined) return;
    if (seenVersion.current !== undefined && version !== seenVersion.current && !isBillPaid(bill)) {
      setBillUpdated(true);
      setNotice({ tone: 'info', text: 'Your bill was updated by our team. Please review the new amount before paying.' });
    }
    seenVersion.current = version;
  }, [bill]);

  // Keep the bill current while the screen is open (focus, foreground, every 20 s while payable),
  // but never while a payment is in progress.
<<<<<<< HEAD
  useServiceAutoRefresh(() => query.refetch(), {
=======
  useScreenAutoRefresh(() => query.refetch(), {
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
    intervalMs: canPay ? ENQUIRY_REFRESH_MS : null,
    enabled: !query.isLoading && !paying,
  });

  const refreshAll = React.useCallback(async () => {
    queryClient.invalidateQueries({ queryKey: ['cleaning-restoration', 'enquiries'] });
    queryClient.invalidateQueries({ queryKey: ['cleaning-restoration', 'enquiry', enquiryId] });
    return query.refetch();
  }, [enquiryId, query, queryClient]);

  const pay = async () => {
    if (payingRef.current || !bill || !choice || !canPay) return;
    payingRef.current = true;
    setPaying(true);
    setNotice(null);
    try {
      // Fetch the latest bill first: if the amount the customer saw is no longer current, show
      // the new one and let them confirm it instead of paying.
      const fresh = (await query.refetch()).data;
      const freshChoice = paymentChoice(fresh, useCoins);
      if (!fresh || isBillPaid(fresh) || !fresh.canPay || fresh.billVersion !== bill.billVersion || !sameChoice(freshChoice, choice)) {
        if (!isBillPaid(fresh)) setNotice({ tone: 'info', text: fresh?.canPay ? 'Your bill was updated. Please review the new amount and tap Pay again.' : paymentErrorMessage('PAYMENT_NOT_OPEN') });
        return;
      }
      setBillUpdated(false);
      const order = await createEnquiryPaymentOrder(enquiryId, { coinsToUse: choice.coins, billVersion: bill.billVersion });
      if (!order.paymentRequired) {
        await refreshAll();
        setNotice({ tone: 'info', text: 'Paid with your coins. Thank you!' });
        return;
      }
      let result;
      try {
        result = await RazorpayCheckout.open({
          key: order.key,
          amount: order.amount,
          currency: order.currency || 'INR',
          order_id: order.orderId,
          name: 'Reward Planners',
          description: `Clean & Restoration ${bill.enquiryNo || ''}`.trim(),
          prefill: { name: user?.name || '', email: user?.email || '', contact: user?.phone || '' },
          theme: { color: lightPalette.brand },
        });
      } catch (checkoutError) {
        setNotice(isCheckoutCancelled(checkoutError)
          ? { tone: 'info', text: 'Payment cancelled. You can pay whenever you are ready.' }
          : { tone: 'error', text: (checkoutError as any)?.description || 'The payment did not go through. Please try again.' });
        return;
      }
      try {
        await verifyEnquiryPayment(enquiryId, result);
      } catch (verifyError) {
        // The webhook may still confirm it: check the bill before reporting a problem.
        const reconciled = await query.refetch();
        if (!isBillPaid(reconciled.data)) {
          const { code, message } = getCleaningRestorationError(verifyError);
          setNotice({ tone: 'error', text: code ? paymentErrorMessage(code, message) : 'Your payment is still being confirmed. Pull down to refresh in a moment.' });
          return;
        }
      }
      await refreshAll();
      setNotice({ tone: 'info', text: 'Payment successful. Thank you!' });
    } catch (error) {
      const { code, message } = getCleaningRestorationError(error);
      setNotice({ tone: 'error', text: paymentErrorMessage(code, message) });
      if (code === 'BILL_CHANGED' || code === 'ALREADY_PAID' || code === 'INSUFFICIENT_COINS' || code === 'PAYMENT_NOT_OPEN') await query.refetch();
    } finally {
      payingRef.current = false;
      setPaying(false);
    }
  };

  const renderBill = () => {
    if (!bill) return null;
    if (!bill.billAvailable) {
      return (
        <View style={styles.empty}>
<<<<<<< HEAD
          <MaterialCommunityIcons name="receipt-text-clock-outline" size={36} color={CARE.muted} />
=======
          <MaterialCommunityIcons name="receipt" size={36} color={CARE.muted} />
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
          <Text style={styles.emptyTitle}>No bill yet</Text>
          <Text style={[common.muted, styles.center]}>{bill.message || 'Your bill will be shared after the service is complete.'}</Text>
        </View>
      );
    }
    return (
      <>
        <View style={[styles.hero, paid && styles.heroPaid]}>
          <View style={[styles.heroIcon, paid && styles.heroIconPaid]}>
            <MaterialCommunityIcons name={paid ? 'check-decagram' : 'check-circle-outline'} size={26} color={paid ? '#FFFFFF' : lightPalette.ink} />
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle}>{paid ? 'Payment received' : 'Your service is complete'}</Text>
            <Text style={styles.heroText}>
              {paid ? 'Thank you! Our team will arrange delivery.' : 'Review your final bill and pay securely.'}
            </Text>
            {!!bill.enquiryNo && <Text style={styles.heroRef}>{bill.enquiryNo}</Text>}
          </View>
        </View>

        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.cardTitle}>Final bill</Text>
          {(bill.items || []).map(item => (
            <View key={item.id} style={styles.itemRow}>
              <CleaningRestorationArtwork item={{ code: '', name: item.categoryName || '' }} size={46} />
              <View style={styles.itemCopy}>
                <Text style={styles.itemName} numberOfLines={2}>{item.itemName || item.categoryName || 'Item'}{item.quantity && item.quantity > 1 ? ` × ${item.quantity}` : ''}</Text>
                {!!item.categoryName && <Text style={styles.itemMeta} numberOfLines={1}>{item.categoryName}</Text>}
              </View>
              <Text style={styles.itemPrice}>{formatRupees(item.finalPrice)}</Text>
            </View>
          ))}
          {!!bill.pickupFee && (
            <View style={styles.line}>
              <Text style={styles.lineLabel}>Pickup & delivery</Text>
              <Text style={styles.lineValue}>{formatRupees(bill.pickupFee)}</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.line}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatRupees(bill.totalAmount ?? 0)}</Text>
          </View>
          {!!bill.note && <Text style={styles.billNote}>{bill.note}</Text>}
        </View>

        {paid ? (
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Receipt</Text>
            {bill.payment ? (
              <>
                <View style={styles.line}>
                  <Text style={styles.lineLabel}>Paid online</Text>
                  <Text style={styles.lineValue}>{formatRupees(bill.payment.payableAmount)}</Text>
                </View>
                {!!bill.payment.coinsUsed && (
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Reward coins used</Text>
                    <Text style={[styles.lineValue, styles.saving]}>{bill.payment.coinsUsed} coins (−{formatRupees(bill.payment.coinsUsed)})</Text>
                  </View>
                )}
                {!!bill.payment.paymentId && (
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Payment ID</Text>
                    <Text selectable style={styles.lineValue}>{bill.payment.paymentId}</Text>
                  </View>
                )}
                {!!(bill.payment.paidAt || bill.paidAt) && (
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Paid on</Text>
                    <Text style={styles.lineValue}>{formatEnquiryDate(String(bill.payment.paidAt || bill.paidAt))}</Text>
                  </View>
                )}
              </>
            ) : (
              <Text style={common.muted}>This bill has been paid.</Text>
            )}
          </View>
        ) : (
          <>
            {!!bill.applicableCoins && bill.applicableCoins > 0 ? (
              <View style={[styles.card, styles.coinCard]}>
                <View style={styles.coinIcon}><MaterialCommunityIcons name="hand-coin" size={22} color={COIN} /></View>
                <View style={styles.coinCopy}>
                  <Text style={styles.coinTitle}>Use {bill.applicableCoins} reward coins</Text>
                  <Text style={styles.coinText}>Save {formatRupees(bill.applicableCoins)} · Balance {bill.walletBalance ?? 0} coins</Text>
                </View>
                <Switch
                  accessibilityLabel={`Use ${bill.applicableCoins} reward coins`}
                  value={useCoins}
                  onValueChange={setUseCoins}
                  disabled={paying}
                  trackColor={{ false: '#D5D2C9', true: CARE.accent }}
                  thumbColor={CARE.card}
                />
              </View>
            ) : !!bill.maxCoins && (
              <View style={styles.coinHint}>
                <MaterialCommunityIcons name="information-outline" size={16} color={CARE.muted} />
                <Text style={styles.coinHintText}>Up to {bill.maxCoins} coins can be used on this bill. You have no coins available right now.</Text>
              </View>
            )}
            {!!choice && (
              <View style={styles.card}>
                <View style={styles.line}>
                  <Text style={styles.lineLabel}>Bill total</Text>
                  <Text style={styles.lineValue}>{formatRupees(choice.total)}</Text>
                </View>
                {choice.coins > 0 && (
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Reward coins</Text>
                    <Text style={[styles.lineValue, styles.saving]}>−{formatRupees(choice.coins)}</Text>
                  </View>
                )}
                <View style={styles.divider} />
                <View style={styles.line}>
                  <Text style={styles.totalLabel}>To pay</Text>
                  <Text style={styles.payValue}>{formatRupees(choice.payable)}</Text>
                </View>
              </View>
            )}
            <View style={styles.secure}>
              <MaterialCommunityIcons name="shield-lock-outline" size={18} color={CARE.muted} />
              <Text style={styles.secureText}>
                Secure payment by Razorpay: UPI, cards, net banking and wallets. Coins are reserved when you tap Pay and returned if you change your choice.
              </Text>
            </View>
          </>
        )}
      </>
    );
  };

  const payLabel = !choice ? 'Pay' : `${billUpdated ? 'Confirm & pay' : 'Pay'}${choice.payable === 0 ? ' with coins' : ` ${formatRupees(choice.payable)}`}`;
  const showFooter = !!bill?.billAvailable;

  return (
    <Page title={paid ? 'Payment receipt' : 'Pay for service'} back={() => navigation.goBack()}>
      <ScrollView
        contentContainerStyle={[common.body, styles.content, { width: contentWidth, paddingBottom: footerContentPadding(footerHeight) }]}
        refreshControl={<RefreshControl refreshing={query.isRefetching && !paying} onRefresh={() => query.refetch()} />}
      >
        {query.isLoading ? (
          <View style={styles.loading}><ActivityIndicator color={CARE.muted} /><Text style={common.muted}>Loading your bill…</Text></View>
        ) : query.isError ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="wifi-alert" size={34} color={CARE.muted} />
            <Text style={styles.emptyTitle}>We couldn’t load your bill</Text>
            <Text style={[common.muted, styles.center]}>{getCleaningRestorationError(query.error).message || 'Check your connection and try again.'}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => query.refetch()} style={styles.retry}><Text style={styles.retryText}>Try again</Text></TouchableOpacity>
          </View>
        ) : renderBill()}
      </ScrollView>
      {showFooter && (
        <View onLayout={event => setFooterHeight(event.nativeEvent.layout.height)} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={[styles.footerInner, { width: contentWidth - 32 }]}>
            {notice?.tone === 'error' && <ErrorBanner message={notice.text} />}
            {notice?.tone === 'info' && (
              <View accessibilityRole="alert" style={styles.info}>
                <MaterialCommunityIcons name={paid ? 'check-circle' : 'information-outline'} size={18} color={paid ? CARE.success : CARE.text} />
                <Text style={styles.infoText}>{notice.text}</Text>
              </View>
            )}
            {paid ? (
              <PrimaryButton label="Back to enquiry" arrow={false} onPress={() => navigation.goBack()} />
            ) : (
              <PrimaryButton
                testID="pay-bill"
                label={payLabel}
                icon="lock-outline"
                arrow={false}
                loading={paying}
                disabled={!canPay || paying || query.isFetching}
                onPress={pay}
              />
            )}
          </View>
        </View>
      )}
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE, isDark }) => StyleSheet.create({
  content: { alignSelf: 'center', paddingTop: 8 },
  center: { textAlign: 'center' },
  loading: { minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: 12 },
  empty: { minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20, borderRadius: 18, backgroundColor: CARE.surfaceSoft },
<<<<<<< HEAD
  emptyTitle: { color: CARE.text, fontSize: 18, fontWeight: '700' },
=======
  emptyTitle: { color: CARE.text, fontSize: 16, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  retryText: { color: CARE.text, fontWeight: '700' },

  hero: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, backgroundColor: '#FFF3CF', marginBottom: 12 },
  heroPaid: { backgroundColor: '#DDF3EE' },
  heroIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: CARE.accent, alignItems: 'center', justifyContent: 'center' },
  heroIconPaid: { backgroundColor: '#0F7560' },
  heroCopy: { flex: 1 },
<<<<<<< HEAD
  heroTitle: { color: lightPalette.ink, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: -0.3 },
  heroText: { color: '#4B4F58', fontSize: 14, lineHeight: 20, marginTop: 2 },
  heroRef: { color: '#4B4F58', fontSize: 12.5, fontWeight: '600', marginTop: 6 },

  card: { padding: 16, marginBottom: 12, borderRadius: 18, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card },
=======
  heroTitle: { color: lightPalette.ink, fontSize: 17, lineHeight: 24, fontWeight: '700', letterSpacing: -0.3 },
  heroText: { color: '#4B4F58', fontSize: 14, lineHeight: 20, marginTop: 2 },
  heroRef: { color: '#4B4F58', fontSize: 13, fontWeight: '600', marginTop: 6 },

  card: { padding: 16, marginBottom: 12, borderRadius: 14, borderWidth: 1, borderColor: CARE.border, backgroundColor: CARE.card },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  cardTitle: { color: CARE.text, fontSize: 17, fontWeight: '700', marginBottom: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  itemCopy: { flex: 1 },
  itemName: { color: CARE.text, fontSize: 15, fontWeight: '700' },
<<<<<<< HEAD
  itemMeta: { color: CARE.muted, fontSize: 12.5, marginTop: 2 },
=======
  itemMeta: { color: CARE.muted, fontSize: 13, marginTop: 2 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  itemPrice: { color: CARE.text, fontSize: 15, fontWeight: '700' },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 5 },
  lineLabel: { flex: 1, color: CARE.muted, fontSize: 14 },
  lineValue: { color: CARE.text, fontSize: 14, fontWeight: '600', textAlign: 'right', flexShrink: 1 },
  saving: { color: CARE.success },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: CARE.border, marginVertical: 8 },
  totalLabel: { flex: 1, color: CARE.text, fontSize: 16, fontWeight: '700' },
<<<<<<< HEAD
  totalValue: { color: CARE.text, fontSize: 18, fontWeight: '800' },
  payValue: { color: CARE.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
=======
  totalValue: { color: CARE.text, fontSize: 16, fontWeight: '700' },
  payValue: { color: CARE.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  billNote: { color: CARE.muted, fontSize: 13, lineHeight: 18, marginTop: 8 },

  coinCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: isDark ? CARE.card : '#FFFBEF', borderColor: isDark ? CARE.border : '#F3DFA2' },
  coinIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: isDark ? '#3A3020' : '#FFF1C7', alignItems: 'center', justifyContent: 'center' },
  coinCopy: { flex: 1 },
  coinTitle: { color: CARE.text, fontSize: 15.5, fontWeight: '700' },
<<<<<<< HEAD
  coinText: { color: CARE.muted, fontSize: 12.5, marginTop: 2 },
  coinHint: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 4, marginBottom: 12 },
  coinHintText: { flex: 1, color: CARE.muted, fontSize: 13, lineHeight: 18 },
  secure: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 4, marginTop: 2 },
  secureText: { flex: 1, color: CARE.muted, fontSize: 12.5, lineHeight: 18 },
=======
  coinText: { color: CARE.muted, fontSize: 13, marginTop: 2 },
  coinHint: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 4, marginBottom: 12 },
  coinHintText: { flex: 1, color: CARE.muted, fontSize: 13, lineHeight: 18 },
  secure: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 4, marginTop: 2 },
  secureText: { flex: 1, color: CARE.muted, fontSize: 13, lineHeight: 18 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

  footer: { paddingTop: 12, paddingHorizontal: 16, backgroundColor: CARE.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border },
  footerInner: { alignSelf: 'center', gap: 8 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 14, backgroundColor: CARE.info },
<<<<<<< HEAD
  infoText: { flex: 1, color: CARE.text, fontSize: 13.5, fontWeight: '600' },
=======
  infoText: { flex: 1, color: CARE.text, fontSize: 13, fontWeight: '600' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
}));
