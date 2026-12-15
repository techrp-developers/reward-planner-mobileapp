import React, { useCallback, useState } from 'react';
import {
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useWellnessTheme } from '../../constants/wellnessTheme';
import {
  AASRA_NUMBER,
  CANCELLATION_WINDOW_HOURS,
  EMERGENCY_CALL_NUMBER,
  MPOWER_MINDS_NUMBER,
  TELE_MANAS_NUMBER,
} from '../../constants/wellnessData';
import { useWellness } from '../../context/WellnessContext';
import type { WellnessStackParamList } from '../../navigation/types';
import { WellnessScreenBackground } from '../WellnessScreenBackground';
import { formatModeLabel, formatRupees } from '../../utils/wellnessFormat';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

type Props = NativeStackScreenProps<WellnessStackParamList, 'ReviewAndPay'>;

export default function ReviewAndPayScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const {
    draft,
    availablePoints,
    getServiceById,
    getCounsellorById,
    confirmBooking,
  } = useWellness();

  const [usePoints, setUsePoints] = useState(
    draft.usePoints && availablePoints > 0,
  );
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [showConsentError, setShowConsentError] = useState(false);

  const service = getServiceById(draft.serviceId);
  const counsellor = getCounsellorById(draft.counsellorId);

  const pointsUsed = usePoints ? Math.min(availablePoints, service.price) : 0;
  const totalToPay = Math.max(0, service.price - pointsUsed);

  const handleTogglePoints = useCallback(() => {
    if (availablePoints <= 0) return;
    setUsePoints(prev => !prev);
  }, [availablePoints]);

  const handleConfirmPay = useCallback(() => {
    if (!consentAccepted) {
      setShowConsentError(true);
      return;
    }
    const result = confirmBooking({ usePoints });
    navigation.replace('BookingConfirmed', {
      bookingId: result.booking.id,
      rescheduled: result.rescheduled,
    });
  }, [confirmBooking, consentAccepted, navigation, usePoints]);

  const callNumber = useCallback((num: string) => {
    const dialable = num.replace(/[^+\d]/g, '');
    Linking.openURL(`tel:${dialable}`).catch(() => {});
  }, []);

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
        contentContainerStyle={styles.scrollContent}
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
              navigation.navigate('BookSession');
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
          <Text style={[styles.headerTitle, { color: w.text }]}>
            Review & pay
          </Text>
        </View>

        {/* Booking Summary Card */}
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: w.surface, borderColor: w.cardBorder },
          ]}
        >
          <Text style={[styles.summaryServiceTitle, { color: w.text }]}>
            {service.title}
            {service.sessionsCount > 1 ? ` · ${service.sessionsCount} sessions` : ''}
          </Text>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              Counsellor
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {counsellor.name}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              When
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {draft.dateOption.fullDateLabel} · {draft.timeSlot}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              Mode
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {formatModeLabel(draft.mode)}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: w.divider }]} />

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              {service.kind === 'package' ? 'Package fee' : 'Session fee'}
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {formatRupees(service.price)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              Reward points used
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {pointsUsed > 0 ? `− ${formatRupees(pointsUsed)}` : '₹0'}
            </Text>
          </View>

          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: w.text }]}>To pay</Text>
            <Text style={[styles.totalValue, { color: w.text }]}>
              {formatRupees(totalToPay)}
            </Text>
          </View>
        </View>

        {/* Pay with */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: w.text }]}>Pay with</Text>

          <TouchableOpacity
            activeOpacity={availablePoints > 0 ? 0.85 : 1}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: usePoints, disabled: availablePoints <= 0 }}
            onPress={handleTogglePoints}
            style={[
              styles.payOptionCard,
              usePoints && styles.payOptionCardSelected,
              availablePoints <= 0 && styles.payOptionCardMuted,
              {
                backgroundColor: w.surface,
                borderColor: usePoints ? w.borderStrong : w.border,
              },
            ]}
          >
            <View
              style={[
                styles.checkboxBox,
                { borderColor: usePoints ? w.neutralControl : w.textMuted },
                usePoints && { backgroundColor: w.neutralControl },
              ]}
            >
              {usePoints ? (
                <MaterialCommunityIcons
                  name="check"
                  size={rs(15)}
                  color={w.neutralControlText}
                />
              ) : null}
            </View>

            <Text style={[styles.payOptionText, { color: w.text }]}>
              Use RewardPlanners points ({availablePoints.toLocaleString('en-IN')} available)
            </Text>
          </TouchableOpacity>

          <View
            style={[
              styles.payOptionCard,
              totalToPay === 0 && styles.payOptionCardMuted,
              {
                backgroundColor: w.surface,
                borderColor: w.border,
              },
            ]}
          >
            <View
              style={[
                styles.radioOuter,
                {
                  borderColor: totalToPay > 0 ? w.neutralControl : w.textMuted,
                },
              ]}
            >
              {totalToPay > 0 ? (
                <View
                  style={[
                    styles.radioInner,
                    { backgroundColor: w.neutralControl },
                  ]}
                />
              ) : null}
            </View>

            <Text style={[styles.payOptionText, { color: w.text }]}>
              UPI / card / net banking
            </Text>
          </View>
        </View>

        {/* Cancellation Policy */}
        <View
          style={[
            styles.infoBox,
            { backgroundColor: w.surface, borderColor: w.border },
          ]}
        >
          <Text style={[styles.infoBoxTitle, { color: w.text }]}>
            Cancellation policy
          </Text>
          <Text style={[styles.infoBoxBody, { color: w.textSecondary }]}>
            Free reschedule or full refund up to {CANCELLATION_WINDOW_HOURS} hours before the
            session. If Pratyaya cancels, you get a new slot or a full refund.
          </Text>
        </View>

        {/* Emergency Notice */}
        <View
          style={[
            styles.infoBox,
            { backgroundColor: w.surface, borderColor: w.border },
          ]}
        >
          <Text style={[styles.infoBoxTitle, { color: w.text }]}>
            This is not an emergency service
          </Text>
          <Text style={[styles.infoBoxBody, { color: w.textSecondary }]}>
            If you are in crisis or thinking of harming yourself, call{' '}
            <Text
              style={styles.inlineLink}
              onPress={() => callNumber(EMERGENCY_CALL_NUMBER)}
            >
              112
            </Text>
            , Tele-MANAS{' '}
            <Text
              style={styles.inlineLink}
              onPress={() => callNumber(TELE_MANAS_NUMBER)}
            >
              14416
            </Text>
            , MPower Minds{' '}
            <Text
              style={styles.inlineLink}
              onPress={() => callNumber(MPOWER_MINDS_NUMBER)}
            >
              {MPOWER_MINDS_NUMBER}
            </Text>
            , or AASRA{' '}
            <Text
              style={styles.inlineLink}
              onPress={() => callNumber(AASRA_NUMBER)}
            >
              {AASRA_NUMBER}
            </Text>{' '}
            now.
          </Text>
        </View>

        {/* Consent Checkbox */}
        <TouchableOpacity
          activeOpacity={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: consentAccepted }}
          onPress={() => {
            setConsentAccepted(prev => !prev);
            if (showConsentError) setShowConsentError(false);
          }}
          style={[
            styles.consentRow,
            showConsentError && [
              styles.consentRowError,
              { borderColor: w.danger, backgroundColor: w.surface },
            ],
          ]}
        >
          <View
            style={[
              styles.consentBox,
              {
                backgroundColor: consentAccepted ? w.neutralControl : w.surface,
                borderColor: showConsentError
                  ? w.danger
                  : consentAccepted
                  ? w.neutralControl
                  : w.textMuted,
              },
            ]}
          >
            {consentAccepted ? (
              <MaterialCommunityIcons
                name="check"
                size={rs(14)}
                color={w.neutralControlText}
              />
            ) : null}
          </View>
          <Text style={[styles.consentText, { color: w.textSecondary }]}>
            I understand counsellors offer guidance, not decisions, and my sessions stay
            confidential from my employer.
          </Text>
        </TouchableOpacity>
        {showConsentError ? (
          <Text style={[styles.errorHint, { color: w.danger }]}>
            Please confirm the confidentiality & guidance statement above to continue.
          </Text>
        ) : null}
      </ScrollView>

      {/* Bottom Sticky Pay CTA */}
      <View
        style={[
          styles.stickyFooter,
          { paddingBottom: Math.max(insets.bottom, rs(14)) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel={`Pay ${formatRupees(totalToPay)} and confirm`}
          onPress={handleConfirmPay}
          style={[
            styles.payCta,
            !consentAccepted && styles.payCtaPending,
            { backgroundColor: w.primary },
          ]}
        >
          <Text style={[styles.payCtaText, { color: w.primaryText }]}>
            {totalToPay === 0
              ? 'Confirm with points'
              : `Pay ${formatRupees(totalToPay)} & confirm`}
          </Text>
        </TouchableOpacity>
      </View>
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
    marginBottom: rs(18),
  },
  backBtn: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  headerTitle: {
    fontSize: fs(20),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  summaryCard: {
    borderRadius: rs(20),
    borderWidth: 1,
    padding: rs(18),
    marginBottom: rs(20),
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  summaryServiceTitle: {
    fontSize: fs(16),
    fontWeight: '700',
    marginBottom: rs(12),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: rs(5),
    gap: rs(12),
  },
  detailLabel: {
    fontSize: fs(13.5),
  },
  detailValue: {
    fontSize: fs(13.5),
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
  },
  divider: {
    height: 1,
    marginVertical: rs(10),
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: rs(8),
  },
  totalLabel: {
    fontSize: fs(15.5),
    fontWeight: '700',
  },
  totalValue: {
    fontSize: fs(17),
    fontWeight: '700',
  },
  section: {
    marginBottom: rs(16),
  },
  sectionTitle: {
    fontSize: fs(15.5),
    fontWeight: '700',
    marginBottom: rs(10),
  },
  payOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(14),
    borderWidth: 1,
    paddingHorizontal: rs(14),
    paddingVertical: rs(14),
    gap: rs(12),
    marginBottom: rs(10),
  },
  payOptionCardSelected: {
    borderWidth: 1.5,
  },
  payOptionCardMuted: {
    opacity: 0.6,
  },
  checkboxBox: {
    width: rs(22),
    height: rs(22),
    borderRadius: rs(6),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuter: {
    width: rs(22),
    height: rs(22),
    borderRadius: rs(11),
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
  },
  payOptionText: {
    flex: 1,
    fontSize: fs(14),
    fontWeight: '600',
  },
  infoBox: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(15),
    marginBottom: rs(12),
  },
  infoBoxTitle: {
    fontSize: fs(14),
    fontWeight: '700',
    marginBottom: rs(4),
  },
  infoBoxBody: {
    fontSize: fs(13),
    lineHeight: rs(19),
  },
  inlineLink: {
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rs(11),
    marginTop: rs(6),
  },
  consentRowError: {
    borderWidth: 1,
    borderRadius: rs(12),
    padding: rs(10),
  },
  consentBox: {
    width: rs(20),
    height: rs(20),
    borderRadius: rs(5),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: rs(2),
  },
  consentText: {
    flex: 1,
    fontSize: fs(13),
    lineHeight: rs(19),
  },
  errorHint: {
    fontSize: fs(12),
    fontWeight: '600',
    marginTop: rs(6),
  },
  stickyFooter: {
    paddingHorizontal: rs(18),
    paddingTop: rs(10),
  },
  payCta: {
    borderRadius: rs(16),
    height: rs(54),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3D5B47',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 3,
  },
  payCtaPending: {
    opacity: 0.85,
  },
  payCtaText: {
    fontSize: fs(16),
    fontWeight: '700',
  },
});
