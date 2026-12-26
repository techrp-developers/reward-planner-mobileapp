import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RefreshControl,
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
  REFUND_WORKING_DAYS,
  createBookingDateOptionFromIso,
  formatIsoDateReadable,
  type WellnessBooking,
} from '../../constants/wellnessData';
import { useWellness } from '../../context/WellnessContext';
import type {
  SessionsSubTab,
  WellnessStackParamList,
  WellnessTabKey,
} from '../../navigation/types';
import {
  WELLNESS_TAB_BAR_HEIGHT,
  WellnessBottomTabs,
} from '../WellnessBottomTabs';
import { WellnessScreenBackground } from '../WellnessScreenBackground';
import { JoinVideoModal } from '../WellnessModals';
import { SessionsCalendarCard } from '../SessionsCalendarCard';
import {
  computeRefundBreakdown,
  formatModeLabel,
  formatRelativeDaysBadge,
  formatRupees,
} from '../../utils/wellnessFormat';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

type Props = NativeStackScreenProps<WellnessStackParamList, 'MySessions'>;

const SUB_TABS: SessionsSubTab[] = ['Upcoming', 'Past', 'Refunds'];

export default function MySessionsScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const {
    upcomingBookings,
    pastBookings,
    refunds,
    isLoadingData,
    refreshWellnessData,
    startBookingDraft,
    cancelBooking,
  } = useWellness();

  const [activeSubTab, setActiveSubTab] = useState<SessionsSubTab>(
    route.params?.initialTab ?? 'Upcoming',
  );
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(
    null,
  );
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [justCancelledBanner, setJustCancelledBanner] = useState<string | null>(
    null,
  );
  const [videoModalBooking, setVideoModalBooking] =
    useState<WellnessBooking | null>(null);
  const [selectedDateIso, setSelectedDateIso] = useState<string | null>(null);

  const allScheduleBookings = useMemo(
    () => [...upcomingBookings, ...pastBookings],
    [pastBookings, upcomingBookings],
  );

  const displayedUpcoming = useMemo(
    () =>
      selectedDateIso
        ? upcomingBookings.filter(item => item.isoDate === selectedDateIso)
        : upcomingBookings,
    [selectedDateIso, upcomingBookings],
  );

  const displayedPast = useMemo(
    () =>
      selectedDateIso
        ? pastBookings.filter(item => item.isoDate === selectedDateIso)
        : pastBookings,
    [pastBookings, selectedDateIso],
  );

  const selectedDateReadable = useMemo(
    () => (selectedDateIso ? formatIsoDateReadable(selectedDateIso) : null),
    [selectedDateIso],
  );

  const selectedDateBookable = useMemo(
    () =>
      selectedDateIso ? createBookingDateOptionFromIso(selectedDateIso) : null,
    [selectedDateIso],
  );

  const selectedDatePastCount = useMemo(
    () =>
      selectedDateIso
        ? pastBookings.filter(item => item.isoDate === selectedDateIso).length
        : 0,
    [pastBookings, selectedDateIso],
  );

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveSubTab(route.params.initialTab);
    }
  }, [route.params?.initialTab]);

  const handleReschedule = useCallback(
    (booking: WellnessBooking) => {
      setCancellingBookingId(null);
      startBookingDraft({ rescheduleBookingId: booking.id });
      navigation.navigate('BookSession', {
        serviceId: booking.serviceId,
        rescheduleBookingId: booking.id,
      });
    },
    [navigation, startBookingDraft],
  );

  const handleConfirmCancel = useCallback(
    async (bookingId: string) => {
      if (cancelSubmitting) return;
      setCancelSubmitting(true);
      try {
        const createdRefund = await cancelBooking(bookingId);
        setCancellingBookingId(null);
        if (createdRefund) {
          setJustCancelledBanner(
            `Session cancelled · ${formatRupees(createdRefund.refundAmount)} refund initiated (${createdRefund.id}).`,
          );
        } else {
          setJustCancelledBanner('Session cancelled.');
        }
      } catch (error: any) {
        setJustCancelledBanner(
          error?.message || 'Unable to cancel session right now.',
        );
      } finally {
        setCancelSubmitting(false);
      }
    },
    [cancelBooking, cancelSubmitting],
  );

  const handleBookAgain = useCallback(
    (serviceId: string) => {
      startBookingDraft({ serviceId });
      navigation.navigate('BookSession', { serviceId });
    },
    [navigation, startBookingDraft],
  );

  const handleBookFromCalendar = useCallback(() => {
    if (selectedDateBookable) {
      startBookingDraft({ dateIso: selectedDateBookable.isoDate });
    } else {
      startBookingDraft();
    }
    navigation.navigate('BookSession');
  }, [navigation, selectedDateBookable, startBookingDraft]);

  const handleCalendarSelectDate = useCallback((isoDate: string | null) => {
    setSelectedDateIso(isoDate);
    setCancellingBookingId(null);
  }, []);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('WellnessHome');
  }, [navigation]);

  const handleTabPress = useCallback(
    (tab: WellnessTabKey) => {
      if (tab === 'Sessions') return;
      if (tab === 'Home') navigation.navigate('WellnessHome');
      if (tab === 'Explore') navigation.navigate('WellnessExplore');
      if (tab === 'Help') navigation.navigate('WellnessHelp');
    },
    [navigation],
  );

  const handleGoToDashboard = useCallback(() => {
    const parent = navigation.getParent() as any;
    parent?.navigate?.('Dashboard');
  }, [navigation]);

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
              onRefresh={() => void refreshWellnessData()}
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
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={hitSlop(10)}
            onPress={handleBack}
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
          <Text style={[styles.screenTitle, { color: w.text }]}>
            My sessions
          </Text>
        </View>

        {/* Segmented Control */}
        <View
          style={[
            styles.segmentTrack,
            { backgroundColor: w.mutedPill, borderColor: w.cardBorder },
          ]}
        >
          {SUB_TABS.map(tab => {
            const active = activeSubTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                activeOpacity={0.85}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setActiveSubTab(tab);
                  setCancellingBookingId(null);
                }}
                style={[
                  styles.segmentBtn,
                  active && [
                    styles.segmentBtnActive,
                    { backgroundColor: w.surface },
                  ],
                ]}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    active ? styles.segmentLabelActive : styles.segmentLabelInactive,
                    { color: active ? w.text : w.textSecondary },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {justCancelledBanner ? (
          <View
            style={[
              styles.feedbackBanner,
              { backgroundColor: w.accentSand, borderColor: w.border },
            ]}
          >
            <Text style={[styles.feedbackText, { color: w.accentSandText }]}>
              {justCancelledBanner}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setJustCancelledBanner(null);
                setActiveSubTab('Refunds');
              }}
            >
              <Text style={[styles.feedbackLink, { color: w.text }]}>
                Track refund
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Calendar overview for Upcoming & Past schedules */}
        {activeSubTab !== 'Refunds' ? (
          <SessionsCalendarCard
            bookings={allScheduleBookings}
            selectedDateIso={selectedDateIso}
            onSelectDate={handleCalendarSelectDate}
          />
        ) : null}

        {selectedDateIso && activeSubTab !== 'Refunds' ? (
          <View style={styles.filterHeaderRow}>
            <Text style={[styles.filterHeaderText, { color: w.text }]}>
              {selectedDateReadable}
            </Text>
            <TouchableOpacity
              activeOpacity={0.82}
              accessibilityRole="button"
              onPress={() => setSelectedDateIso(null)}
              style={[
                styles.clearFilterPill,
                { backgroundColor: w.surface, borderColor: w.border },
              ]}
            >
              <Text style={[styles.clearFilterText, { color: w.text }]}>
                All {activeSubTab.toLowerCase()}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* UPCOMING */}
        {activeSubTab === 'Upcoming' ? (
          displayedUpcoming.length > 0 ? (
            displayedUpcoming.map(booking => {
              const isCancellingThis = cancellingBookingId === booking.id;
              const refundBreakdown = computeRefundBreakdown(
                booking.amountPaid,
                0,
                booking.hoursUntilSession,
              );

              return (
                <View key={booking.id} style={styles.bookingGroup}>
                  <View
                    style={[
                      styles.sessionCard,
                      { backgroundColor: w.surface, borderColor: w.border },
                    ]}
                  >
                    <View style={styles.cardTopRow}>
                      <Text style={[styles.cardTitle, { color: w.text }]}>
                        {booking.serviceTitle}
                      </Text>
                      <View
                        style={[
                          styles.daysBadge,
                          {
                            backgroundColor: w.surface,
                            borderColor: w.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.daysBadgeText,
                            { color: w.text },
                          ]}
                        >
                          {formatRelativeDaysBadge(booking.daysFromNow)}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.sessionMeta, { color: w.textSecondary }]}>
                      {booking.counsellorName} · {booking.dateLabel} · {booking.timeSlot} ·{' '}
                      {formatModeLabel(booking.mode, true)}
                    </Text>

                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel="Reschedule"
                        onPress={() => handleReschedule(booking)}
                        style={[
                          styles.outlineBtn,
                          {
                            backgroundColor: w.surface,
                            borderColor: w.borderStrong,
                          },
                        ]}
                      >
                        <Text style={[styles.outlineBtnText, { color: w.text }]}>
                          Reschedule
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        accessibilityRole="button"
                        accessibilityLabel="Cancel"
                        onPress={() =>
                          setCancellingBookingId(prev =>
                            prev === booking.id ? null : booking.id,
                          )
                        }
                        style={[
                          styles.outlineBtn,
                          {
                            backgroundColor: isCancellingThis
                              ? w.accentSand
                              : w.surface,
                            borderColor: isCancellingThis
                              ? w.borderStrong
                              : w.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.outlineBtnText,
                            { color: w.textSecondary },
                          ]}
                        >
                          Cancel
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => setVideoModalBooking(booking)}
                      style={[
                        styles.joinVideoBtn,
                        { backgroundColor: w.mutedPill },
                      ]}
                    >
                      <Text
                        style={[
                          styles.joinVideoText,
                          { color: w.mutedPillText },
                        ]}
                      >
                        {booking.mode === 'in_person'
                          ? 'In-person Pune centre · View details'
                          : 'Join video · opens 10 min before'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Inline Cancel Confirmation Card */}
                  {isCancellingThis ? (
                    <View
                      style={[
                        styles.cancelCard,
                        {
                          backgroundColor: w.surface,
                          borderColor: w.borderStrong,
                        },
                      ]}
                    >
                      <Text style={[styles.cancelTitle, { color: w.text }]}>
                        Cancel this session?
                      </Text>

                      <View style={styles.cancelRow}>
                        <Text
                          style={[
                            styles.cancelLabel,
                            { color: w.textSecondary },
                          ]}
                        >
                          Cancelling
                        </Text>
                        <Text style={[styles.cancelValue, { color: w.text }]}>
                          {booking.hoursUntilSession} hours before
                        </Text>
                      </View>

                      <View style={styles.cancelRow}>
                        <Text
                          style={[
                            styles.cancelLabel,
                            { color: w.textSecondary },
                          ]}
                        >
                          Refund as per policy
                        </Text>
                        <Text style={[styles.cancelValue, { color: w.text }]}>
                          {booking.amountPaid === 0
                            ? 'Free session (₹0)'
                            : formatRupees(refundBreakdown.refundAmount)}
                        </Text>
                      </View>

                      <Text
                        style={[styles.cancelCopy, { color: w.textSecondary }]}
                      >
                        {booking.amountPaid === 0
                          ? 'No payment was charged for this complimentary first session.'
                          : `Refunded by RewardPlanners to your original payment method in ${REFUND_WORKING_DAYS} working days.`}
                      </Text>

                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => setCancellingBookingId(null)}
                          style={[
                            styles.outlineBtn,
                            {
                              backgroundColor: w.surface,
                              borderColor: w.border,
                            },
                          ]}
                        >
                          <Text
                            style={[styles.outlineBtnText, { color: w.text }]}
                          >
                            Keep session
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.88}
                          disabled={cancelSubmitting}
                          onPress={() => handleConfirmCancel(booking.id)}
                          style={[
                            styles.confirmCancelBtn,
                            cancelSubmitting && { opacity: 0.7 },
                            { backgroundColor: w.primary },
                          ]}
                        >
                          <Text
                            style={[
                              styles.confirmCancelText,
                              { color: w.primaryText },
                            ]}
                          >
                            {cancelSubmitting ? 'Cancelling...' : 'Confirm cancel'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })
          ) : selectedDateIso ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: w.surface, borderColor: w.border },
              ]}
            >
              <MaterialCommunityIcons
                name="calendar-blank-outline"
                size={rs(28)}
                color={w.textMuted}
              />
              <Text style={[styles.emptyTitle, { color: w.text }]}>
                No upcoming session on {selectedDateReadable}
              </Text>
              <Text style={[styles.emptyCopy, { color: w.textSecondary }]}>
                {selectedDatePastCount > 0
                  ? 'You have a completed or cancelled session recorded on this date.'
                  : selectedDateBookable
                  ? 'Confidential 50-min slots are open from 10:00 to 19:00.'
                  : 'Counselling appointments run Monday–Friday for upcoming dates.'}
              </Text>
              {selectedDatePastCount > 0 ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setActiveSubTab('Past')}
                  style={[
                    styles.outlineBtn,
                    styles.fullWidthBtn,
                    { backgroundColor: w.surface, borderColor: w.borderStrong },
                  ]}
                >
                  <Text style={[styles.outlineBtnText, { color: w.text }]}>
                    View in Past
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={handleBookFromCalendar}
                  style={[styles.primaryPillBtn, { backgroundColor: w.primary }]}
                >
                  <Text
                    style={[styles.primaryPillText, { color: w.primaryText }]}
                  >
                    {selectedDateBookable
                      ? `Book on ${selectedDateBookable.fullDateLabel}`
                      : 'Book next weekday slot'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: w.surface, borderColor: w.border },
              ]}
            >
              <MaterialCommunityIcons
                name="calendar-blank-outline"
                size={rs(30)}
                color={w.textMuted}
              />
              <Text style={[styles.emptyTitle, { color: w.text }]}>
                No upcoming sessions
              </Text>
              <Text style={[styles.emptyCopy, { color: w.textSecondary }]}>
                Book a confidential one-on-one, relationship, or career session anytime.
              </Text>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => navigation.navigate('WellnessExplore')}
                style={[styles.primaryPillBtn, { backgroundColor: w.primary }]}
              >
                <Text style={[styles.primaryPillText, { color: w.primaryText }]}>
                  Explore services
                </Text>
              </TouchableOpacity>
            </View>
          )
        ) : null}

        {/* PAST */}
        {activeSubTab === 'Past' ? (
          displayedPast.length > 0 ? (
            displayedPast.map(booking => (
              <View
                key={booking.id}
                style={[
                  styles.sessionCard,
                  { backgroundColor: w.surface, borderColor: w.border },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <Text style={[styles.cardTitle, { color: w.text }]}>
                    {booking.serviceTitle}
                  </Text>
                  <View
                    style={[
                      styles.daysBadge,
                      {
                        backgroundColor: w.surface,
                        borderColor: w.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.daysBadgeText,
                        { color: w.text },
                      ]}
                    >
                      {booking.status === 'completed' ? 'Completed' : 'Cancelled'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.sessionMeta, { color: w.textSecondary }]}>
                  {booking.counsellorName} · {booking.dateLabel} · {booking.timeSlot} ·{' '}
                  {formatModeLabel(booking.mode, true)}
                </Text>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleBookAgain(booking.serviceId)}
                  style={[
                    styles.outlineBtn,
                    {
                      backgroundColor: w.surface,
                      borderColor: w.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.outlineBtnText, { color: w.text }]}>
                    Book again
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          ) : selectedDateIso ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: w.surface, borderColor: w.border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: w.text }]}>
                No past sessions on {selectedDateReadable}
              </Text>
              <Text style={[styles.emptyCopy, { color: w.textSecondary }]}>
                Tap a date marked with a ring dot or reset to view all history.
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setSelectedDateIso(null)}
                style={[
                  styles.outlineBtn,
                  styles.fullWidthBtn,
                  { backgroundColor: w.surface, borderColor: w.borderStrong },
                ]}
              >
                <Text style={[styles.outlineBtnText, { color: w.text }]}>
                  Show all past sessions
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: w.surface, borderColor: w.border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: w.text }]}>
                No past sessions yet
              </Text>
              <Text style={[styles.emptyCopy, { color: w.textSecondary }]}>
                Completed and cancelled sessions will appear here.
              </Text>
            </View>
          )
        ) : null}

        {/* REFUNDS */}
        {activeSubTab === 'Refunds' ? (
          refunds.length > 0 ? (
            refunds.map(refund => (
              <View
                key={refund.id}
                style={[
                  styles.sessionCard,
                  { backgroundColor: w.surface, borderColor: w.border },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <Text style={[styles.cardTitle, { color: w.text }]}>
                    {refund.serviceTitle}
                  </Text>
                  <View
                    style={[
                      styles.daysBadge,
                      {
                        backgroundColor: w.surface,
                        borderColor: w.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.daysBadgeText,
                        { color: w.text },
                      ]}
                    >
                      {refund.status}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.sessionMeta, { color: w.textSecondary }]}>
                  Booking {refund.bookingId} · {refund.counsellorName}
                </Text>

                <View style={styles.refundAmountRow}>
                  <Text style={[styles.cancelLabel, { color: w.textSecondary }]}>
                    Refund amount
                  </Text>
                  <Text style={[styles.cancelValue, { color: w.text }]}>
                    {formatRupees(refund.refundAmount)}
                  </Text>
                </View>

                <Text style={[styles.refundMeta, { color: w.textMuted }]}>
                  {refund.expectedTimeline} · {refund.reason}
                </Text>
              </View>
            ))
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: w.surface, borderColor: w.border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: w.text }]}>
                No refunds
              </Text>
              <Text style={[styles.emptyCopy, { color: w.textSecondary }]}>
                Refunds from cancelled sessions are tracked here automatically.
              </Text>
            </View>
          )
        ) : null}
      </ScrollView>

      <JoinVideoModal
        visible={Boolean(videoModalBooking)}
        booking={videoModalBooking}
        onClose={() => setVideoModalBooking(null)}
      />

      <WellnessBottomTabs
        activeTab="Sessions"
        onSelectTab={handleTabPress}
        onCenterPress={handleGoToDashboard}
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
  screenTitle: {
    fontSize: fs(20),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(4),
    marginBottom: rs(16),
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: rs(9),
    borderRadius: rs(11),
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  segmentLabel: {
    fontSize: fs(13.5),
  },
  segmentLabelActive: {
    fontWeight: '700',
  },
  segmentLabelInactive: {
    fontWeight: '600',
  },
  feedbackBanner: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(13),
    marginBottom: rs(14),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(10),
  },
  feedbackText: {
    flex: 1,
    fontSize: fs(12.5),
    fontWeight: '600',
  },
  feedbackLink: {
    fontSize: fs(12.5),
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  bookingGroup: {
    gap: rs(14),
    marginBottom: rs(14),
  },
  sessionCard: {
    borderRadius: rs(20),
    borderWidth: 1,
    padding: rs(16),
    marginBottom: rs(12),
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(10),
    marginBottom: rs(6),
  },
  cardTitle: {
    flex: 1,
    fontSize: fs(16.5),
    fontWeight: '700',
  },
  daysBadge: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: rs(5),
  },
  daysBadgeText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  sessionMeta: {
    fontSize: fs(13),
    lineHeight: rs(18),
    marginBottom: rs(14),
  },
  actionRow: {
    flexDirection: 'row',
    gap: rs(10),
  },
  outlineBtn: {
    flex: 1,
    borderRadius: rs(12),
    borderWidth: 1,
    paddingVertical: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  joinVideoBtn: {
    marginTop: rs(10),
    borderRadius: rs(12),
    paddingVertical: rs(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinVideoText: {
    fontSize: fs(13.5),
    fontWeight: '600',
  },
  cancelCard: {
    borderRadius: rs(18),
    borderWidth: 1.5,
    padding: rs(18),
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cancelTitle: {
    fontSize: fs(17),
    fontWeight: '700',
    marginBottom: rs(12),
  },
  cancelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: rs(4),
  },
  cancelLabel: {
    fontSize: fs(13.5),
  },
  cancelValue: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  cancelCopy: {
    fontSize: fs(12.5),
    lineHeight: rs(18),
    marginTop: rs(10),
    marginBottom: rs(16),
  },
  confirmCancelBtn: {
    flex: 1,
    borderRadius: rs(12),
    paddingVertical: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  refundAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rs(6),
  },
  refundMeta: {
    fontSize: fs(12),
    lineHeight: rs(17),
  },
  emptyCard: {
    borderRadius: rs(18),
    borderWidth: 1,
    padding: rs(24),
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: fs(16),
    fontWeight: '700',
    marginTop: rs(10),
    marginBottom: rs(6),
  },
  emptyCopy: {
    fontSize: fs(13),
    textAlign: 'center',
    lineHeight: rs(19),
    marginBottom: rs(16),
  },
  primaryPillBtn: {
    borderRadius: rs(12),
    paddingHorizontal: rs(20),
    paddingVertical: rs(11),
  },
  primaryPillText: {
    fontSize: fs(13.5),
    fontWeight: '700',
  },
  filterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(10),
    gap: rs(10),
  },
  filterHeaderText: {
    fontSize: fs(13.5),
    fontWeight: '700',
  },
  clearFilterPill: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: rs(5),
  },
  clearFilterText: {
    fontSize: fs(11.5),
    fontWeight: '600',
  },
  fullWidthBtn: {
    flex: 0,
    width: '100%',
  },
});
