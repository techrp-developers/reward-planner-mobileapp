import React, { useCallback, useState } from 'react';
import {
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
import { useWellness } from '../../context/WellnessContext';
import type { WellnessStackParamList } from '../../navigation/types';
import { CounsellorAvatar } from '../CounsellorAvatar';
import { CalendarAddedModal } from '../WellnessModals';
import { WellnessScreenBackground } from '../WellnessScreenBackground';
import { formatModeLabel, formatRupees } from '../../utils/wellnessFormat';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

type Props = NativeStackScreenProps<WellnessStackParamList, 'BookingConfirmed'>;

export default function BookingConfirmedScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const {
    getBookingById,
    upcomingBookings,
    markCalendarAdded,
    startBookingDraft,
  } = useWellness();

  const [calendarModalVisible, setCalendarModalVisible] = useState(false);

  const booking =
    getBookingById(route.params?.bookingId) ?? upcomingBookings[0];
  const isRescheduled = Boolean(route.params?.rescheduled);

  const handleAddToCalendar = useCallback(() => {
    if (!booking) return;
    void markCalendarAdded(booking.id);
    setCalendarModalVisible(true);
  }, [booking, markCalendarAdded]);

  const handleReschedule = useCallback(() => {
    if (!booking) return;
    startBookingDraft({ rescheduleBookingId: booking.id });
    navigation.navigate('BookSession', {
      serviceId: booking.serviceId,
      rescheduleBookingId: booking.id,
    });
  }, [booking, navigation, startBookingDraft]);

  const handleBackToHome = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'WellnessHome' }],
    });
  }, [navigation]);

  if (!booking) {
    return (
      <View style={[styles.flex, { backgroundColor: w.surface }]}>
        <WellnessScreenBackground />
        <SafeAreaView style={styles.flex}>
          <View style={styles.fallbackWrap}>
            <TouchableOpacity
              onPress={handleBackToHome}
              style={[styles.backHomeBtn, styles.fallbackBtn, { backgroundColor: w.primary }]}
            >
              <Text style={[styles.backHomeBtnText, { color: w.primaryText }]}>
                Back to home
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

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
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={hitSlop(10)}
            onPress={handleBackToHome}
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
            Booking confirmed
          </Text>
        </View>

        {/* Checkmark Hero */}
        <View style={styles.heroCenter}>
          <View
            style={[styles.checkHalo, { borderColor: w.cardBorderStrong }]}
          >
            <View
              style={[
                styles.checkCircle,
                { backgroundColor: w.neutralControl },
              ]}
            >
              <MaterialCommunityIcons
                name="check"
                size={rs(30)}
                color={w.neutralControlText}
              />
            </View>
          </View>

          <Text style={[styles.heroTitle, { color: w.text }]}>
            {isRescheduled ? "You're rescheduled" : "You're booked"}
          </Text>

          <Text style={[styles.heroSubtitle, { color: w.textSecondary }]}>
            We've sent the details to your email and the RewardPlanners app.{' '}
            {booking.mode === 'in_person'
              ? 'Pratyaya will share the Pune centre directions before your session.'
              : 'Pratyaya will share the video link before your session.'}
          </Text>
        </View>

        {/* Details Card */}
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: w.surface, borderColor: w.cardBorder },
          ]}
        >
          <View style={styles.counsellorTopRow}>
            <CounsellorAvatar
              initials={booking.counsellorInitials}
              size={rs(44)}
            />
            <View style={styles.counsellorTextCol}>
              <Text style={[styles.counsellorName, { color: w.text }]}>
                {booking.counsellorName}
              </Text>
              <Text style={[styles.partnerName, { color: w.textSecondary }]}>
                {booking.partnerName}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              When
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {booking.dateLabel} · {booking.timeSlot}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              Mode
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {formatModeLabel(booking.mode)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              Booking ID
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {booking.id}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: w.textSecondary }]}>
              Paid
            </Text>
            <Text style={[styles.detailValue, { color: w.text }]}>
              {booking.amountPaid === 0
                ? 'Free (15-min demo)'
                : formatRupees(booking.amountPaid)}
            </Text>
          </View>
        </View>

        {/* Private by design callout */}
        <View
          style={[
            styles.privacyBox,
            { backgroundColor: w.surface, borderColor: w.border },
          ]}
        >
          <Text style={[styles.privacyBody, { color: w.textSecondary }]}>
            <Text style={styles.privacyBold}>Private by design.</Text> Only you and your
            counsellor see what's discussed. Your employer gets anonymous, combined usage
            numbers only.
          </Text>
        </View>

        {/* Secondary Action Pair */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add to calendar"
            onPress={handleAddToCalendar}
            style={[
              styles.secondaryBtn,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <Text style={[styles.secondaryBtnText, { color: w.text }]}>
              {booking.calendarAdded ? 'Added to calendar ✓' : 'Add to calendar'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Reschedule"
            onPress={handleReschedule}
            style={[
              styles.secondaryBtn,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <Text style={[styles.secondaryBtnText, { color: w.text }]}>
              Reschedule
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom Sticky Back to Home */}
      <View
        style={[
          styles.stickyFooter,
          { paddingBottom: Math.max(insets.bottom, rs(14)) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          onPress={handleBackToHome}
          style={[styles.backHomeBtn, { backgroundColor: w.primary }]}
        >
          <Text style={[styles.backHomeBtnText, { color: w.primaryText }]}>
            Back to home
          </Text>
        </TouchableOpacity>
      </View>

      <CalendarAddedModal
        visible={calendarModalVisible}
        booking={booking}
        onClose={() => setCalendarModalVisible(false)}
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
  fallbackWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackBtn: {
    paddingHorizontal: rs(28),
  },
  heroCenter: {
    alignItems: 'center',
    marginBottom: rs(24),
  },
  checkHalo: {
    width: rs(78),
    height: rs(78),
    borderRadius: rs(39),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rs(16),
  },
  checkCircle: {
    width: rs(64),
    height: rs(64),
    borderRadius: rs(32),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  heroTitle: {
    fontSize: fs(24),
    fontWeight: '700',
    marginBottom: rs(10),
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: fs(14),
    lineHeight: rs(21),
    textAlign: 'center',
    paddingHorizontal: rs(10),
  },
  summaryCard: {
    borderRadius: rs(20),
    borderWidth: 1,
    padding: rs(18),
    marginBottom: rs(14),
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  counsellorTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    marginBottom: rs(14),
  },
  counsellorTextCol: {
    flex: 1,
    gap: rs(2),
  },
  counsellorName: {
    fontSize: fs(15.5),
    fontWeight: '700',
  },
  partnerName: {
    fontSize: fs(13),
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: rs(6),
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
  privacyBox: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(15),
    marginBottom: rs(16),
  },
  privacyBody: {
    fontSize: fs(13),
    lineHeight: rs(19),
  },
  privacyBold: {
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: rs(12),
  },
  secondaryBtn: {
    flex: 1,
    borderRadius: rs(14),
    borderWidth: 1,
    paddingVertical: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: fs(14),
    fontWeight: '600',
  },
  stickyFooter: {
    paddingHorizontal: rs(18),
    paddingTop: rs(10),
  },
  backHomeBtn: {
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
  backHomeBtnText: {
    fontSize: fs(15.5),
    fontWeight: '700',
  },
});
