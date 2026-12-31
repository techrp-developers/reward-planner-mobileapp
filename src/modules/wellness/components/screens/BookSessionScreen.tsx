import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { TIME_SLOTS, getServicePriceForMode } from '../../constants/wellnessData';
import { useWellness } from '../../context/WellnessContext';
import type { SessionMode, WellnessStackParamList } from '../../navigation/types';
import { CounsellorAvatar } from '../CounsellorAvatar';
import { CounsellorPickerModal } from '../WellnessModals';
import { ServiceDetailsAccordion } from '../ServiceDetailsAccordion';
import { WellnessScreenBackground } from '../WellnessScreenBackground';
import {
  formatRupees,
  formatServiceDurationSummary,
  getServicePriceBreakdown,
} from '../../utils/wellnessFormat';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

type Props = NativeStackScreenProps<WellnessStackParamList, 'BookSession'>;

export default function BookSessionScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const {
    draft,
    updateDraft,
    upcomingDates,
    counsellors,
    slotsByCounsellor,
    loadSlotsForCounsellor,
    getServiceById,
    getCounsellorById,
    confirmBooking,
  } = useWellness();

  const [pickerVisible, setPickerVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [submittingReschedule, setSubmittingReschedule] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const service = getServiceById(draft.serviceId);
  const counsellor = getCounsellorById(draft.counsellorId);
  const isRescheduling = Boolean(draft.rescheduleBookingId);
  const activePrice = getServicePriceForMode(service, draft.mode);
  const pricing = getServicePriceBreakdown(service);
  const durationSummary = formatServiceDurationSummary(
    service.sessionsCount,
    service.durationMinutes,
  );

  useEffect(() => {
    loadSlotsForCounsellor(counsellor.id);
  }, [counsellor.id, loadSlotsForCounsellor]);

  const availableCounsellors = useMemo(() => {
    const matched = counsellors.filter(c => service.counsellorIds.includes(c.id));
    return matched.length > 0 ? matched : counsellors;
  }, [counsellors, service.counsellorIds]);

  const supportsInPerson =
    service.modes.includes('in_person') && counsellor.modes.includes('in_person');

  const liveDates = slotsByCounsellor[counsellor.id];

  const dateOptions = useMemo(() => {
    const baseDates = liveDates && liveDates.length > 0 ? liveDates : upcomingDates;
    if (baseDates.some(item => item.id === draft.dateOption.id)) {
      return baseDates;
    }
    return [...baseDates.slice(0, 4), draft.dateOption].sort((a, b) =>
      a.isoDate.localeCompare(b.isoDate),
    );
  }, [draft.dateOption, liveDates, upcomingDates]);

  const availableTimeSlots = useMemo(() => {
    const matchedDay = liveDates?.find(d => d.isoDate === draft.dateOption.isoDate);
    if (matchedDay && Array.isArray(matchedDay.slots) && matchedDay.slots.length > 0) {
      return matchedDay.slots;
    }
    return counsellor.timeSlots && counsellor.timeSlots.length > 0
      ? counsellor.timeSlots
      : TIME_SLOTS;
  }, [counsellor.timeSlots, draft.dateOption.isoDate, liveDates]);

  useEffect(() => {
    if (
      availableTimeSlots.length > 0 &&
      !availableTimeSlots.includes(draft.timeSlot)
    ) {
      updateDraft({ timeSlot: availableTimeSlots[0] });
    }
  }, [availableTimeSlots, draft.timeSlot, updateDraft]);

  const handleSelectMode = useCallback(
    (mode: SessionMode) => {
      if (mode === 'in_person' && !supportsInPerson) return;
      updateDraft({ mode });
    },
    [supportsInPerson, updateDraft],
  );

  const handleContinue = useCallback(async () => {
    if (isRescheduling) {
      if (submittingReschedule) return;
      setSubmittingReschedule(true);
      setRescheduleError(null);
      try {
        const result = await confirmBooking();
        navigation.replace('BookingConfirmed', {
          bookingId: result.booking.id,
          rescheduled: true,
        });
      } catch (error: any) {
        setRescheduleError(
          error?.message || 'Unable to reschedule session right now.',
        );
      } finally {
        setSubmittingReschedule(false);
      }
      return;
    }
    navigation.navigate('ReviewAndPay');
  }, [confirmBooking, isRescheduling, navigation, submittingReschedule]);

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
          <Text style={[styles.headerTitle, { color: w.text }]}>
            {isRescheduling ? 'Reschedule session' : 'Book a session'}
          </Text>
        </View>

        {/* Counsellor Card */}
        <View
          style={[
            styles.counsellorCard,
            { backgroundColor: w.surface, borderColor: w.cardBorder },
          ]}
        >
          <CounsellorAvatar
            initials={counsellor.initials}
            size={rs(60)}
            verified
          />

          <View style={styles.counsellorBody}>
            <View style={styles.counsellorNameRow}>
              <Text
                style={[styles.counsellorName, { color: w.text }]}
                numberOfLines={1}
              >
                {counsellor.name}
              </Text>
              {availableCounsellors.length > 1 ? (
                <TouchableOpacity
                  hitSlop={hitSlop(8)}
                  onPress={() => setPickerVisible(true)}
                  style={[
                    styles.changePill,
                    { backgroundColor: w.mutedPill, borderColor: w.cardBorder },
                  ]}
                >
                  <Text style={[styles.changeLink, { color: w.text }]}>
                    Switch
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <Text style={[styles.counsellorMeta, { color: w.textSecondary }]}>
              {counsellor.qualification} · {counsellor.experienceYears} yrs experience
            </Text>
            <Text style={[styles.counsellorMeta, { color: w.textSecondary }]}>
              Languages: {counsellor.languages.join(', ')}
            </Text>
            <Text style={[styles.partnerName, { color: w.text }]}>
              {counsellor.partnerName}
            </Text>
          </View>
        </View>

        {/* Selected Service / Package Summary */}
        <View
          style={[
            styles.serviceSummaryCard,
            { backgroundColor: w.surface, borderColor: w.cardBorder },
          ]}
        >
          <View style={styles.serviceSummaryHeader}>
            <View style={styles.serviceSummaryTitleCol}>
              <Text style={[styles.serviceSummaryTitle, { color: w.text }]}>
                {service.title}
              </Text>
              <Text
                style={[styles.serviceSummaryDuration, { color: w.textSecondary }]}
              >
                {durationSummary}
                {service.validityWeeks
                  ? ` · Valid ${service.validityWeeks} weeks`
                  : ''}
              </Text>
            </View>
            <View
              style={[
                styles.servicePricePill,
                { backgroundColor: w.mutedPill, borderColor: w.cardBorder },
              ]}
            >
              <Text style={[styles.servicePricePillText, { color: w.text }]}>
                {pricing.summaryText}
              </Text>
            </View>
          </View>

          <Text style={[styles.serviceDescText, { color: w.textSecondary }]}>
            {service.description}
          </Text>

          <ServiceDetailsAccordion
            suitableFor={service.suitableFor}
            whatToExpect={service.whatToExpect}
            expanded={showDetails}
            onToggle={() => setShowDetails(prev => !prev)}
          />
        </View>

        {/* Session Type */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: w.text }]}>
            Session type
          </Text>

          <View style={styles.modeRow}>
            <TouchableOpacity
              activeOpacity={0.86}
              accessibilityRole="button"
              accessibilityState={{ selected: draft.mode === 'online' }}
              onPress={() => handleSelectMode('online')}
              style={[
                styles.modeCard,
                draft.mode === 'online' && styles.modeCardSelected,
                {
                  backgroundColor:
                    draft.mode === 'online' ? w.accentSand : w.surface,
                  borderColor:
                    draft.mode === 'online' ? w.borderStrong : w.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.modeCardText,
                  draft.mode === 'online' && styles.modeCardTextSelected,
                  {
                    color:
                      draft.mode === 'online' ? w.accentSandText : w.text,
                  },
                ]}
              >
                Online · video
              </Text>
              <Text
                style={[
                  styles.modeCardPrice,
                  {
                    color:
                      draft.mode === 'online'
                        ? w.accentSandText
                        : w.textSecondary,
                  },
                ]}
              >
                {pricing.onlinePrice === 0
                  ? 'Free (₹0)'
                  : formatRupees(pricing.onlinePrice)}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={supportsInPerson ? 0.86 : 1}
              disabled={!supportsInPerson}
              accessibilityRole="button"
              accessibilityState={{
                selected: draft.mode === 'in_person',
                disabled: !supportsInPerson,
              }}
              onPress={() => handleSelectMode('in_person')}
              style={[
                styles.modeCard,
                draft.mode === 'in_person' && styles.modeCardSelected,
                !supportsInPerson && styles.modeCardDisabled,
                {
                  backgroundColor:
                    draft.mode === 'in_person' ? w.accentSand : w.surface,
                  borderColor:
                    draft.mode === 'in_person' ? w.borderStrong : w.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.modeCardText,
                  draft.mode === 'in_person' && styles.modeCardTextSelected,
                  {
                    color:
                      draft.mode === 'in_person' ? w.accentSandText : w.text,
                  },
                ]}
              >
                In person · Pune
              </Text>
              <Text
                style={[
                  styles.modeCardPrice,
                  {
                    color:
                      draft.mode === 'in_person'
                        ? w.accentSandText
                        : w.textSecondary,
                  },
                ]}
              >
                {supportsInPerson && pricing.offlinePrice !== null
                  ? formatRupees(pricing.offlinePrice)
                  : 'Online only'}
              </Text>
            </TouchableOpacity>
          </View>
          {!supportsInPerson ? (
            <Text style={[styles.helperNote, { color: w.textMuted }]}>
              {service.title} is currently offered via Online · video only.
            </Text>
          ) : null}
        </View>

        {/* Pick a date */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: w.text }]}>
              Pick a date
            </Text>
            <Text style={[styles.monthLabel, { color: w.textSecondary }]}>
              {draft.dateOption.monthYear}
            </Text>
          </View>

          <View style={styles.dateRow}>
            {dateOptions.map(item => {
              const selected = item.id === draft.dateOption.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => updateDraft({ dateOption: item })}
                  style={[
                    styles.dateTile,
                    {
                      backgroundColor: selected ? w.neutralControl : w.surface,
                      borderColor: selected ? w.neutralControl : w.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dateDay,
                      {
                        color: selected
                          ? w.neutralControlText
                          : w.textSecondary,
                      },
                    ]}
                  >
                    {item.dayShort}
                  </Text>
                  <Text
                    style={[
                      styles.dateNum,
                      { color: selected ? w.neutralControlText : w.text },
                    ]}
                  >
                    {item.dayNum}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Available slots */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: w.text }]}>
            Available slots
          </Text>

          <View style={styles.slotGrid}>
            {availableTimeSlots.map(slot => {
              const selected = draft.timeSlot === slot;
              return (
                <TouchableOpacity
                  key={slot}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => updateDraft({ timeSlot: slot })}
                  style={[
                    styles.slotPill,
                    {
                      backgroundColor: selected ? w.neutralControl : w.surface,
                      borderColor: selected ? w.neutralControl : w.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.slotText,
                      { color: selected ? w.neutralControlText : w.text },
                    ]}
                  >
                    {slot}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {rescheduleError ? (
            <Text style={[styles.calendarCaption, { color: w.danger, marginTop: rs(8) }]}>
              {rescheduleError}
            </Text>
          ) : null}

          <Text style={[styles.calendarCaption, { color: w.textSecondary }]}>
            Slots shown are live from Pratyaya's counsellor calendar.
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View
        style={[
          styles.stickyFooter,
          {
            backgroundColor: w.surface,
            borderTopColor: w.border,
            paddingBottom: Math.max(insets.bottom, rs(14)),
          },
        ]}
      >
        <View style={styles.footerPriceCol}>
          <Text style={[styles.footerMeta, { color: w.textSecondary }]}>
            {service.shortTitle} ·{' '}
            {service.sessionsCount > 1
              ? `${service.sessionsCount} sessions · ${service.durationMinutes} min each`
              : `${service.durationMinutes} min`}
          </Text>
          <Text style={[styles.footerPrice, { color: w.text }]}>
            {isRescheduling
              ? 'No extra fee'
              : activePrice === 0
              ? 'Free'
              : formatRupees(activePrice)}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.88}
          disabled={submittingReschedule}
          accessibilityRole="button"
          accessibilityLabel={isRescheduling ? 'Confirm reschedule' : 'Continue'}
          onPress={handleContinue}
          style={[
            styles.continueBtn,
            submittingReschedule && styles.continueBtnSubmitting,
            { backgroundColor: w.primary },
          ]}
        >
          <Text style={[styles.continueBtnText, { color: w.primaryText }]}>
            {submittingReschedule
              ? 'Updating...'
              : isRescheduling
              ? 'Confirm reschedule'
              : 'Continue'}
          </Text>
        </TouchableOpacity>
      </View>

      <CounsellorPickerModal
        visible={pickerVisible}
        counsellors={availableCounsellors}
        selectedId={counsellor.id}
        onSelect={picked => {
          const nextMode: SessionMode =
            picked.modes.includes(draft.mode) ? draft.mode : picked.modes[0];
          updateDraft({ counsellorId: picked.id, mode: nextMode });
        }}
        onClose={() => setPickerVisible(false)}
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
    marginBottom: rs(18),
  },
  backBtn: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: fs(17),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  counsellorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(14),
    borderRadius: rs(20),
    borderWidth: 1,
    padding: rs(16),
    marginBottom: rs(22),
  },
  counsellorBody: {
    flex: 1,
    gap: rs(3),
  },
  counsellorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  counsellorName: {
    flex: 1,
    fontSize: fs(16.5),
    fontWeight: '700',
  },
  changePill: {
    borderRadius: rs(999),
    borderWidth: 1,
    paddingHorizontal: rs(11),
    paddingVertical: rs(4),
  },
  changeLink: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  counsellorMeta: {
    fontSize: fs(12.5),
    lineHeight: rs(18),
  },
  partnerName: {
    fontSize: fs(13),
    fontWeight: '700',
    marginTop: rs(2),
  },
  section: {
    marginBottom: rs(22),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(12),
  },
  sectionTitle: {
    fontSize: fs(16),
    fontWeight: '700',
    marginBottom: rs(12),
  },
  monthLabel: {
    fontSize: fs(13),
    fontWeight: '600',
    marginBottom: rs(12),
  },
  modeRow: {
    flexDirection: 'row',
    gap: rs(12),
  },
  modeCard: {
    flex: 1,
    borderRadius: rs(14),
    borderWidth: 1,
    minHeight: rs(58),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rs(10),
    paddingVertical: rs(8),
    gap: rs(2),
  },
  modeCardSelected: {
    borderWidth: 1.5,
  },
  modeCardDisabled: {
    opacity: 0.45,
  },
  modeCardText: {
    fontSize: fs(14),
    fontWeight: '600',
  },
  modeCardPrice: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  serviceSummaryCard: {
    borderRadius: rs(16),
    borderWidth: 1,
    padding: rs(15),
    marginBottom: rs(20),
    gap: rs(8),
  },
  serviceSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: rs(10),
  },
  serviceSummaryTitleCol: {
    flex: 1,
    gap: rs(2),
  },
  serviceSummaryTitle: {
    fontSize: fs(15),
    fontWeight: '700',
  },
  serviceSummaryDuration: {
    fontSize: fs(12),
    fontWeight: '500',
  },
  servicePricePill: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(9),
    paddingVertical: rs(5),
    flexShrink: 1,
  },
  servicePricePillText: {
    fontSize: fs(11.5),
    fontWeight: '700',
  },
  serviceDescText: {
    fontSize: fs(12.5),
    lineHeight: rs(18),
  },
  modeCardTextSelected: {
    fontWeight: '700',
  },
  helperNote: {
    fontSize: fs(12),
    marginTop: rs(8),
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  dateTile: {
    flex: 1,
    borderRadius: rs(14),
    borderWidth: 1,
    paddingVertical: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(4),
  },
  dateDay: {
    fontSize: fs(12),
    fontWeight: '500',
  },
  dateNum: {
    fontSize: fs(16),
    fontWeight: '700',
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: rs(10),
    marginBottom: rs(12),
  },
  slotPill: {
    width: '31%',
    borderRadius: rs(13),
    borderWidth: 1,
    paddingVertical: rs(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotText: {
    fontSize: fs(14),
    fontWeight: '600',
  },
  calendarCaption: {
    fontSize: fs(12),
    lineHeight: rs(17),
  },
  stickyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingHorizontal: rs(18),
    paddingTop: rs(12),
    gap: rs(12),
  },
  footerPriceCol: {
    flex: 1,
  },
  footerMeta: {
    fontSize: fs(12.5),
    marginBottom: rs(2),
  },
  footerPrice: {
    fontSize: fs(17),
    fontWeight: '700',
  },
  continueBtn: {
    borderRadius: rs(14),
    paddingHorizontal: rs(26),
    paddingVertical: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtnSubmitting: {
    opacity: 0.7,
  },
  continueBtnText: {
    fontSize: fs(15),
    fontWeight: '700',
  },
});
