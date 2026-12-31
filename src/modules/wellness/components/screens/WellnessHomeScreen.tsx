import React, { useCallback, useRef, useState } from 'react';
import {
  Animated,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useWellnessTheme } from '../../constants/wellnessTheme';
import {
  getDailyWellnessQuoteIndex,
  getServicePriceForMode,
} from '../../constants/wellnessData';
import { useWellness } from '../../context/WellnessContext';
import type { WellnessStackParamList, WellnessTabKey } from '../../navigation/types';
import { PratyayaLogo } from '../PratyayaLogo';
import { CounsellorAvatar } from '../CounsellorAvatar';
import { MindTopicIcon } from '../MindTopicIcon';
import { QuickCalmResetCard } from '../QuickCalmResetCard';
import { DailyYogaSection } from '../DailyYogaSection';
import {
  WELLNESS_TAB_BAR_HEIGHT,
  WellnessBottomTabs,
} from '../WellnessBottomTabs';
import { WellnessScreenBackground } from '../WellnessScreenBackground';
import { EnquiryModal } from '../WellnessModals';
import {
  formatModeLabel,
  formatRupees,
  formatServiceDurationSummary,
  getGreetingByHour,
  getServicePriceBreakdown,
} from '../../utils/wellnessFormat';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

type Props = NativeStackScreenProps<WellnessStackParamList, 'WellnessHome'>;

export default function WellnessHomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const {
    employeeFirstName,
    isFirstTimeUser,
    nextUpcomingBooking,
    quotes,
    mindTopics,
    moodOptions,
    services,
    enquiries,
    isLoadingData,
    refreshWellnessData,
    startBookingDraft,
    submitEnquiry,
  } = useWellness();
  const greeting = getGreetingByHour();

  const [enquiryModalVisible, setEnquiryModalVisible] = useState(false);

  const [quoteIndex, setQuoteIndex] = useState<number>(() =>
    getDailyWellnessQuoteIndex(new Date()),
  );
  const [selectedMoodId, setSelectedMoodId] = useState<string | null>(null);
  const quoteOpacity = useRef(new Animated.Value(1)).current;
  const activeQuote =
    quotes[quoteIndex % Math.max(1, quotes.length)] ?? quotes[0];
  const selectedMood =
    moodOptions.find(item => item.id === selectedMoodId) ?? null;
  const primarySingleSession =
    services.find(item => item.id === 'one-on-one') ??
    services.find(
      item =>
        item.kind === 'single' &&
        item.id !== 'free-intro-15' &&
        item.targetAudience !== 'first_time_users' &&
        item.targetAudience !== 'all_users_once',
    ) ??
    null;
  const carePackages = services.filter(item => item.kind === 'package');
  const singleRef =
    primarySingleSession ??
    services.find(s => s.kind === 'single' && s.id !== 'free-intro-15');
  const unitPrice = singleRef
    ? getServicePriceForMode(singleRef, 'online')
    : 1100;

  const pureCardSurface = {
    backgroundColor: w.surface,
    borderColor: w.cardBorder,
  };
  const innerPillSurface = {
    backgroundColor: w.surface,
    borderColor: w.cardBorder,
  };
  const subtleDividerStyle = {
    backgroundColor: w.sectionDivider,
  };

  const handleNextQuote = useCallback(() => {
    Animated.timing(quoteOpacity, {
      toValue: 0.25,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      setQuoteIndex(prev => (prev + 1) % Math.max(1, quotes.length));
      Animated.timing(quoteOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
    });
  }, [quoteOpacity, quotes.length]);

  const handleBackToApp = useCallback(() => {
    const parent = navigation.getParent() as any;
    if (parent?.canGoBack?.()) {
      parent.goBack();
      return;
    }
    parent?.navigate?.('Dashboard');
  }, [navigation]);

  const handleGoToDashboard = useCallback(() => {
    const parent = navigation.getParent() as any;
    parent?.navigate?.('Dashboard');
  }, [navigation]);

  const handleBookSession = useCallback(() => {
    startBookingDraft({ serviceId: 'one-on-one' });
    navigation.navigate('BookSession', { serviceId: 'one-on-one' });
  }, [navigation, startBookingDraft]);

  const handleBookFreeIntro = useCallback(() => {
    startBookingDraft({ serviceId: 'free-intro-15' });
    navigation.navigate('BookSession', { serviceId: 'free-intro-15' });
  }, [navigation, startBookingDraft]);

  const handleOpenNotification = useCallback(() => {
    const parent = navigation.getParent() as any;
    parent?.navigate?.('Notification');
  }, [navigation]);

  const handleTabPress = useCallback(
    (tab: WellnessTabKey) => {
      if (tab === 'Home') return;
      if (tab === 'Explore') navigation.navigate('WellnessExplore');
      if (tab === 'Sessions') navigation.navigate('MySessions');
      if (tab === 'Help') navigation.navigate('WellnessHelp');
    },
    [navigation],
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
          showsVerticalScrollIndicator={false}
        >
          {/* Top Greeting Header (Good morning + user's first name) */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Back to RewardPlanners dashboard"
                hitSlop={hitSlop(8)}
                onPress={handleBackToApp}
                style={[styles.backIconBtn, pureCardSurface]}
              >
                <MaterialCommunityIcons
                  name="chevron-left"
                  size={rs(22)}
                  color={w.text}
                />
              </TouchableOpacity>

              <View style={styles.greetingTextWrap}>
                <Text style={[styles.greetingSub, { color: w.textSecondary }]}>
                  {greeting}
                </Text>
                <Text
                  style={[styles.employeeName, { color: w.text }]}
                  numberOfLines={1}
                >
                  {employeeFirstName}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={handleOpenNotification}
              style={[styles.bellButton, pureCardSurface]}
            >
              <MaterialCommunityIcons
                name="bell-outline"
                size={rs(20)}
                color={w.text}
              />
            </TouchableOpacity>
          </View>

          {/* Premium Glossy Daily Thought Top Card */}
          <View style={styles.heroCardShadow}>
            <LinearGradient
              colors={w.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <LinearGradient
                pointerEvents="none"
                colors={w.heroGloss}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.75, y: 1 }}
                style={styles.heroGlossOverlay}
              />
              <View pointerEvents="none" style={styles.heroOrbTopRight} />
              <View pointerEvents="none" style={styles.heroOrbBottomRight} />

              <View style={styles.thoughtHeaderRow}>
                <View style={styles.heroBrandRow}>
                  <PratyayaLogo size={rs(26)} />
                  <View style={styles.thoughtLabelWrap}>
                    <Text style={[styles.heroEyebrow, { color: w.heroEyebrow }]}>
                      Daily thought
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Next wellness thought"
                  hitSlop={hitSlop(8)}
                  onPress={handleNextQuote}
                  style={[styles.quoteNextBtn, { backgroundColor: w.accentPeach }]}
                >
                  <MaterialCommunityIcons
                    name="refresh"
                    size={rs(13)}
                    color={w.accentPeachText}
                  />
                </TouchableOpacity>
              </View>

              <Animated.View
                style={[styles.quoteBodyRow, { opacity: quoteOpacity }]}
              >
                <MaterialCommunityIcons
                  name="format-quote-open"
                  size={rs(16)}
                  color={w.heroTitleColor}
                  style={styles.quoteGlyph}
                />
                <Text style={[styles.quoteText, { color: w.heroTitleColor }]}>
                  {activeQuote.text}
                </Text>
              </Animated.View>
            </LinearGradient>
          </View>

          {isFirstTimeUser ? (
            <TouchableOpacity
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Free demo for 15 min"
              onPress={handleBookFreeIntro}
              style={[styles.freeIntroCard, pureCardSurface]}
            >
              <View style={styles.freeIntroLeft}>
                <View
                  style={[
                    styles.freeIntroPill,
                    { backgroundColor: w.accentPeach },
                  ]}
                >
                  <Text
                    style={[
                      styles.freeIntroPillText,
                      { color: w.accentPeachText },
                    ]}
                  >
                    FREE DEMO
                  </Text>
                </View>
                <Text style={[styles.freeIntroTitle, { color: w.text }]}>
                  Free demo for 15 min
                </Text>
                <Text
                  style={[styles.freeIntroSub, { color: w.textSecondary }]}
                >
                  Private call with a counsellor · ₹0
                </Text>
              </View>

              <View
                style={[
                  styles.freeIntroCta,
                  { backgroundColor: w.primary },
                ]}
              >
                <Text
                  style={[styles.freeIntroCtaText, { color: w.primaryText }]}
                >
                  Claim
                </Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={rs(14)}
                  color={w.primaryText}
                />
              </View>
            </TouchableOpacity>
          ) : null}

          {/* Guided Breathing Reset Sanctuary (Clean White Section Matching Reference Card) */}
          <View style={styles.calmSectionWhite}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <View
                  style={[
                    styles.sectionAccentDot,
                    { backgroundColor: w.primary },
                  ]}
                />
                <Text
                  style={[
                    styles.sectionTitle,
                    styles.sectionTitleInline,
                    { color: w.text },
                  ]}
                >
                  Quick calm reset
                </Text>
              </View>
            </View>

            <QuickCalmResetCard />
          </View>

          <View style={[styles.sectionDivider, subtleDividerStyle]} />

          {/* What's on your mind? */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  styles.sectionTitleInline,
                  { color: w.text },
                ]}
              >
                What's on your mind?
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                hitSlop={hitSlop(8)}
                onPress={() => navigation.navigate('WellnessExplore')}
                style={[styles.sectionLinkPill, { backgroundColor: w.neutralControl, borderColor: w.neutralControl }]}
              >
                <Text style={[styles.sectionLinkText, { color: w.neutralControlText }]}>
                  Explore all
                </Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={rs(15)}
                  color={w.neutralControlText}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.mindGrid}>
              {mindTopics.map(topic => (
                <TouchableOpacity
                  key={topic.id}
                  activeOpacity={0.86}
                  accessibilityRole="button"
                  accessibilityLabel={topic.label}
                  onPress={() =>
                    navigation.navigate('WellnessExplore', {
                      initialConcern: topic.concernQuery,
                      highlightServiceId: topic.serviceId,
                    })
                  }
                  style={[styles.mindCard, pureCardSurface]}
                >
                  <MindTopicIcon topicId={topic.id} size={rs(19)} />
                  <Text
                    style={[styles.mindCardTitle, { color: w.text }]}
                    numberOfLines={1}
                  >
                    {topic.label}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={rs(15)}
                    color={w.textMuted}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 12-Step Surya Namaskar (Soft Gray Section Band, Cardless) */}
          <DailyYogaSection />

          {/* How are you feeling today? (White Card) */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderCol}>
                <View style={styles.sectionHeaderLeft}>
                  <View
                    style={[
                      styles.sectionAccentDot,
                      { backgroundColor: w.primary },
                    ]}
                  />
                  <Text
                    style={[
                      styles.sectionTitle,
                      styles.sectionTitleInline,
                      { color: w.text },
                    ]}
                  >
                    How are you feeling today?
                  </Text>
                </View>
                <Text
                  style={[
                    styles.sectionSubCaption,
                    { color: w.textSecondary },
                  ]}
                >
                  Quick daily mood check-in
                </Text>
              </View>
            </View>

            <View style={[styles.moodCard, pureCardSurface]}>
              <View style={styles.moodPillRow}>
                {moodOptions.map(mood => {
                  const active = selectedMoodId === mood.id;
                  const chipStyle = active
                    ? {
                        backgroundColor: w.neutralControl,
                        borderColor: w.neutralControl,
                      }
                    : {
                        backgroundColor: w.mutedPill,
                        borderColor: w.cardBorder,
                      };
                  const chipTextStyle = {
                    color: active ? w.neutralControlText : w.text,
                  };
                  return (
                    <TouchableOpacity
                      key={mood.id}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSelectedMoodId(mood.id)}
                      style={[styles.moodPill, chipStyle]}
                    >
                      <Text style={[styles.moodPillText, chipTextStyle]}>
                        {mood.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedMood ? (
                <View style={[styles.moodNudgeBox, innerPillSurface]}>
                  <Text style={[styles.moodNudgeText, { color: w.text }]}>
                    {selectedMood.nudge}
                  </Text>
                  {selectedMood.suggestedServiceId ? (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        startBookingDraft({
                          serviceId: selectedMood.suggestedServiceId,
                        });
                        navigation.navigate('BookSession', {
                          serviceId: selectedMood.suggestedServiceId,
                        });
                      }}
                      style={styles.moodActionRow}
                    >
                      <Text
                        style={[
                          styles.moodActionText,
                          { color: w.text },
                        ]}
                      >
                        Book a 50-min session
                      </Text>
                      <MaterialCommunityIcons
                        name="chevron-right"
                        size={rs(15)}
                        color={w.text}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>
          </View>

          <View style={[styles.sectionDivider, subtleDividerStyle]} />

          {/* Your next session (Ticket Style) */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <View
                  style={[
                    styles.sectionAccentDot,
                    { backgroundColor: w.primary },
                  ]}
                />
                <Text
                  style={[
                    styles.sectionTitle,
                    styles.sectionTitleInline,
                    { color: w.text },
                  ]}
                >
                  Your next session
                </Text>
              </View>
              <Text style={[styles.sectionSubCaption, { color: w.textSecondary }]}>
                Schedule
              </Text>
            </View>

            {nextUpcomingBooking ? (
              <TouchableOpacity
                activeOpacity={0.86}
                accessibilityRole="button"
                accessibilityLabel={`Your next session with ${nextUpcomingBooking.counsellorName}`}
                onPress={() =>
                  navigation.navigate('MySessions', {
                    initialTab: 'Upcoming',
                    highlightBookingId: nextUpcomingBooking.id,
                  })
                }
                style={[
                  styles.sessionCard,
                  styles.sessionTicketCard,
                  pureCardSurface,
                  { borderLeftColor: w.primary },
                ]}
              >
                <CounsellorAvatar
                  initials={nextUpcomingBooking.counsellorInitials}
                  size={rs(44)}
                  verified
                />

                <View style={styles.sessionInfo}>
                  <Text
                    style={[styles.counsellorName, { color: w.text }]}
                    numberOfLines={1}
                  >
                    {nextUpcomingBooking.counsellorName}
                  </Text>
                  <Text
                    style={[styles.sessionMeta, { color: w.textSecondary }]}
                    numberOfLines={1}
                  >
                    {nextUpcomingBooking.dateLabel} · {nextUpcomingBooking.timeSlot} ·{' '}
                    {formatModeLabel(nextUpcomingBooking.mode, true)}
                  </Text>
                </View>

                <View style={[styles.upcomingPill, innerPillSurface]}>
                  <Text
                    style={[
                      styles.upcomingPillText,
                      { color: w.text },
                    ]}
                  >
                    Upcoming
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={rs(17)}
                  color={w.textMuted}
                />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.86}
                onPress={handleBookSession}
                style={[
                  styles.sessionCard,
                  styles.sessionTicketCard,
                  pureCardSurface,
                  { borderLeftColor: w.primary },
                ]}
              >
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: w.mutedPill, borderColor: w.cardBorder },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="calendar-plus"
                    size={rs(19)}
                    color={w.text}
                  />
                </View>
                <View style={styles.sessionInfo}>
                  <Text style={[styles.counsellorName, { color: w.text }]}>
                    No upcoming session
                  </Text>
                  <Text style={[styles.sessionMeta, { color: w.textSecondary }]}>
                    Tap to schedule a confidential session
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={rs(19)}
                  color={w.textSecondary}
                />
              </TouchableOpacity>
            )}
          </View>

          <View style={[styles.sectionDivider, subtleDividerStyle]} />

          {/* Recommended Care Packs */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderCol}>
                <View style={styles.sectionHeaderLeft}>
                  <View
                    style={[
                      styles.sectionAccentDot,
                      { backgroundColor: w.primary },
                    ]}
                  />
                  <Text
                    style={[
                      styles.sectionTitle,
                      styles.sectionTitleInline,
                      { color: w.text },
                    ]}
                  >
                    Care packs by Pratyaya
                  </Text>
                </View>
                <Text
                  style={[
                    styles.sectionSubCaption,
                    { color: w.textSecondary },
                  ]}
                >
                  Multi-session wellness bundles
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.75}
                hitSlop={hitSlop(8)}
                onPress={() =>
                  navigation.navigate('WellnessExplore', {
                    initialFilter: 'All',
                  })
                }
                style={[styles.sectionLinkPill, { backgroundColor: w.neutralControl, borderColor: w.neutralControl }]}
              >
                <Text style={[styles.sectionLinkText, { color: w.neutralControlText }]}>
                  View packs
                </Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={rs(14)}
                  color={w.neutralControlText}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.packList}>
              {primarySingleSession
                ? (() => {
                    const singlePricing =
                      getServicePriceBreakdown(primarySingleSession);
                    return (
                      <TouchableOpacity
                        key={primarySingleSession.id}
                        activeOpacity={0.86}
                        accessibilityRole="button"
                        accessibilityLabel={`${primarySingleSession.title}, ${singlePricing.summaryText}`}
                        onPress={() => {
                          startBookingDraft({
                            serviceId: primarySingleSession.id,
                          });
                          navigation.navigate('BookSession', {
                            serviceId: primarySingleSession.id,
                          });
                        }}
                        style={[styles.packCard, pureCardSurface]}
                      >
                        <View style={styles.packTopRow}>
                          <View
                            style={[
                              styles.packLeftIcon,
                              { backgroundColor: w.mutedPill },
                            ]}
                          >
                            <MaterialCommunityIcons
                              name="account-voice"
                              size={rs(18)}
                              color={w.text}
                            />
                          </View>

                          <View style={styles.packTitleCol}>
                            <Text style={[styles.packTitle, { color: w.text }]}>
                              {primarySingleSession.title} · 1 session
                            </Text>
                            <Text
                              style={[
                                styles.packMeta,
                                { color: w.textSecondary },
                              ]}
                            >
                              {formatServiceDurationSummary(
                                primarySingleSession.sessionsCount,
                                primarySingleSession.durationMinutes,
                              )}{' '}
                              · 1-on-1 counselling
                            </Text>
                          </View>

                          <View style={styles.packRightCol}>
                            <Text style={[styles.packPrice, { color: w.text }]}>
                              {formatRupees(singlePricing.onlinePrice)}
                              {singlePricing.hasDistinctOfflinePrice
                                ? ' Online'
                                : ''}
                            </Text>
                            {singlePricing.hasDistinctOfflinePrice &&
                            singlePricing.offlinePrice !== null ? (
                              <Text
                                style={[
                                  styles.packOfflinePrice,
                                  { color: w.textSecondary },
                                ]}
                              >
                                {formatRupees(singlePricing.offlinePrice)}{' '}
                                Offline
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })()
                : null}
              {carePackages.map(pkg => {
                const isCareForHer = pkg.id === 'care-for-her';
                const pricing = getServicePriceBreakdown(pkg);
                const displayPrice = getServicePriceForMode(
                  pkg,
                  pkg.modes.includes('online') ? 'online' : pkg.modes[0],
                );

                if (isCareForHer) {
                  return (
                    <TouchableOpacity
                      key={pkg.id}
                      activeOpacity={0.88}
                      accessibilityRole="button"
                      accessibilityLabel={`${pkg.title}, ${formatRupees(displayPrice)}`}
                      onPress={() => {
                        startBookingDraft({ serviceId: pkg.id });
                        navigation.navigate('BookSession', {
                          serviceId: pkg.id,
                        });
                      }}
                      style={styles.careHerShadow}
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
                          style={styles.heroGlossOverlay}
                        />
                        <View
                          pointerEvents="none"
                          style={styles.careHerOrbRight}
                        />
                        <View
                          pointerEvents="none"
                          style={styles.careHerOrbBottom}
                        />

                        <View style={styles.careHerTopRow}>
                          <View
                            style={[
                              styles.careHerTag,
                              { backgroundColor: w.accentPeach },
                            ]}
                          >
                            <Text
                              style={[
                                styles.careHerTagText,
                                { color: w.accentPeachText },
                              ]}
                            >
                              For female employees
                            </Text>
                          </View>

                          <Text
                            style={[
                              styles.careHerPrice,
                              { color: w.heroTitleColor },
                            ]}
                          >
                            {formatRupees(displayPrice)}
                          </Text>
                        </View>

                        <Text
                          style={[
                            styles.careHerTitle,
                            { color: w.heroTitleColor },
                          ]}
                        >
                          {pkg.title} · {pkg.sessionsCount} sessions
                        </Text>

                        <Text
                          style={[
                            styles.careHerMeta,
                            { color: w.heroSubtle },
                          ]}
                        >
                          {pkg.durationMinutes} min each · Life transition,
                          personal well-being & return to work
                        </Text>

                        <View style={styles.careHerFooterRow}>
                          <Text
                            style={[
                              styles.careHerFooterLabel,
                              { color: w.heroTitleColor },
                            ]}
                          >
                            Explore package
                          </Text>
                          <MaterialCommunityIcons
                            name="arrow-right"
                            size={rs(15)}
                            color={w.heroTitleColor}
                          />
                        </View>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                }

                const savingsAmount = Math.max(
                  0,
                  pkg.sessionsCount * unitPrice - displayPrice,
                );

                return (
                  <TouchableOpacity
                    key={pkg.id}
                    activeOpacity={0.86}
                    accessibilityRole="button"
                    accessibilityLabel={`${pkg.title}, ${pricing.summaryText}`}
                    onPress={() => {
                      startBookingDraft({ serviceId: pkg.id });
                      navigation.navigate('BookSession', { serviceId: pkg.id });
                    }}
                    style={[styles.packCard, pureCardSurface]}
                  >
                    <View style={styles.packTopRow}>
                      <View
                        style={[
                          styles.packLeftIcon,
                          { backgroundColor: w.mutedPill },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name="layers-triple-outline"
                          size={rs(18)}
                          color={w.text}
                        />
                      </View>

                      <View style={styles.packTitleCol}>
                        <Text style={[styles.packTitle, { color: w.text }]}>
                          {pkg.title} · {pkg.sessionsCount} sessions
                        </Text>
                        <Text
                          style={[styles.packMeta, { color: w.textSecondary }]}
                        >
                          Valid {pkg.validityWeeks ?? 12} weeks ·{' '}
                          {formatServiceDurationSummary(
                            pkg.sessionsCount,
                            pkg.durationMinutes,
                          )}
                        </Text>
                      </View>

                      <View style={styles.packRightCol}>
                        <Text style={[styles.packPrice, { color: w.text }]}>
                          {formatRupees(pricing.onlinePrice)}
                          {pricing.hasDistinctOfflinePrice ? ' Online' : ''}
                        </Text>
                        {pricing.hasDistinctOfflinePrice &&
                        pricing.offlinePrice !== null ? (
                          <Text
                            style={[
                              styles.packOfflinePrice,
                              { color: w.textSecondary },
                            ]}
                          >
                            {formatRupees(pricing.offlinePrice)} Offline
                          </Text>
                        ) : null}
                        <View style={[styles.saveBadgePill, innerPillSurface]}>
                          <Text
                            style={[
                              styles.saveBadgeText,
                              { color: w.text },
                            ]}
                          >
                            {savingsAmount > 0
                              ? `Save ${formatRupees(savingsAmount)}`
                              : `${pkg.sessionsCount} sessions`}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.sectionDivider, subtleDividerStyle]} />

          {/* Confidential Care & Guidance Group */}
          <View style={styles.supportSection}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <View
                  style={[
                    styles.sectionAccentDot,
                    { backgroundColor: w.primary },
                  ]}
                />
                <Text
                  style={[
                    styles.sectionTitle,
                    styles.sectionTitleInline,
                    { color: w.text },
                  ]}
                >
                  Private care & help
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.86}
              accessibilityRole="button"
              accessibilityLabel="Confidentiality and 24 by 7 support"
              onPress={() => navigation.navigate('WellnessHelp')}
              style={[styles.trustCard, pureCardSurface]}
            >
              <View style={[styles.trustIconCircle, innerPillSurface]}>
                <MaterialCommunityIcons
                  name="shield-lock-outline"
                  size={rs(18)}
                  color={w.text}
                />
              </View>
              <View style={styles.trustTextCol}>
                <Text style={[styles.trustTitle, { color: w.text }]}>
                  100% private from your employer
                </Text>
                <Text style={[styles.trustSub, { color: w.textSecondary }]}>
                  Questions, refunds, or 24×7 helplines
                </Text>
              </View>
              <MaterialCommunityIcons
                name="chevron-right"
                size={rs(18)}
                color={w.textSecondary}
              />
            </TouchableOpacity>

            <View style={[styles.enquiryCard, pureCardSurface]}>
              <View style={styles.enquiryTextCol}>
                <Text style={[styles.enquiryTitle, { color: w.text }]}>
                  Have a question or need guidance?
                </Text>
                <Text style={[styles.enquirySub, { color: w.textSecondary }]}>
                  Ask privately before booking a session or package.
                </Text>
              </View>

              {enquiries.length > 0 ? (
                <View style={[styles.enquiryStatusPill, innerPillSurface]}>
                  <Text style={[styles.enquiryStatusText, { color: w.text }]}>
                    Latest enquiry sent: {enquiries[0].id} ({enquiries[0].topic})
                  </Text>
                </View>
              ) : null}

              <TouchableOpacity
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel="Submit enquiry"
                onPress={() => setEnquiryModalVisible(true)}
                style={[styles.enquiryBtn, { backgroundColor: w.primary }]}
              >
                <MaterialCommunityIcons
                  name="message-text-outline"
                  size={rs(16)}
                  color={w.primaryText}
                />
                <Text style={[styles.enquiryBtnText, { color: w.primaryText }]}>
                  Submit enquiry
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <EnquiryModal
          visible={enquiryModalVisible}
          employeeName={employeeFirstName}
          onSubmit={submitEnquiry}
          onClose={() => setEnquiryModalVisible(false)}
        />

        <WellnessBottomTabs
          activeTab="Home"
          onSelectTab={handleTabPress}
          onDashboardPress={handleGoToDashboard}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: rs(18),
    paddingTop: rs(10),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(20),
    gap: rs(10),
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(11),
  },
  backIconBtn: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingTextWrap: {
    flex: 1,
  },
  greetingSub: {
    fontSize: fs(12.5),
    fontWeight: '500',
    lineHeight: rs(16),
  },
  employeeName: {
    fontSize: fs(17),
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: rs(25),
  },
  bellButton: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCardShadow: {
    borderRadius: rs(20),
    marginBottom: rs(2),
  },
  freeIntroCard: {
    marginTop: rs(12),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: rs(16),
    borderWidth: 1,
    paddingHorizontal: rs(14),
    paddingVertical: rs(13),
    gap: rs(12),
  },
  freeIntroLeft: {
    flex: 1,
    gap: rs(4),
  },
  freeIntroPill: {
    alignSelf: 'flex-start',
    borderRadius: rs(8),
    paddingHorizontal: rs(8),
    paddingVertical: rs(2.5),
  },
  freeIntroPillText: {
    fontSize: fs(10),
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  freeIntroTitle: {
    fontSize: fs(15),
    fontWeight: '800',
  },
  freeIntroSub: {
    fontSize: fs(12),
    lineHeight: rs(16.5),
  },
  freeIntroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(4),
    borderRadius: rs(12),
    paddingHorizontal: rs(12),
    paddingVertical: rs(9),
  },
  freeIntroCtaText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: rs(14),
    paddingHorizontal: rs(14),
    paddingTop: rs(11),
    paddingBottom: rs(12),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  heroGlossOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '62%',
  },
  heroOrbTopRight: {
    position: 'absolute',
    top: -rs(24),
    right: -rs(16),
    width: rs(82),
    height: rs(82),
    borderRadius: rs(41),
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  heroOrbBottomRight: {
    position: 'absolute',
    bottom: -rs(26),
    right: rs(28),
    width: rs(62),
    height: rs(62),
    borderRadius: rs(31),
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  thoughtHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
    marginBottom: rs(8),
  },
  heroBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    flex: 1,
  },
  thoughtLabelWrap: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: fs(12),
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  quoteNextBtn: {
    width: rs(26),
    height: rs(26),
    borderRadius: rs(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteBodyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rs(6),
  },
  quoteGlyph: {
    marginTop: rs(1),
  },
  quoteText: {
    flex: 1,
    fontSize: fs(13),
    fontWeight: '600',
    lineHeight: rs(18.5),
  },
  sectionDivider: {
    height: 1,
    marginVertical: rs(22),
  },
  calmSectionWhite: {
    marginTop: rs(20),
    marginBottom: rs(2),
  },
  section: {
    marginBottom: rs(6),
  },
  supportSection: {
    marginBottom: rs(10),
    gap: rs(12),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rs(12),
    gap: rs(8),
  },
  sectionHeaderCol: {
    flex: 1,
    gap: rs(2),
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(7),
  },
  sectionAccentDot: {
    width: rs(6),
    height: rs(14),
    borderRadius: rs(3),
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: fs(16),
    fontWeight: '700',
    marginBottom: rs(10),
  },
  sectionTitleInline: {
    marginBottom: 0,
  },
  sectionSubCaption: {
    fontSize: fs(12),
    fontWeight: '500',
    paddingLeft: rs(13),
  },
  sectionLinkPill: {
    minHeight: rs(32),
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(999),
    borderWidth: 1,
    paddingLeft: rs(10),
    paddingRight: rs(7),
    paddingVertical: rs(5),
    gap: rs(1),
  },
  sectionLinkText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  mindGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: rs(10),
  },
  mindCard: {
    width: '48.2%',
    minHeight: rs(54),
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(16),
    borderWidth: 1,
    paddingHorizontal: rs(13),
    paddingVertical: rs(13),
    gap: rs(9),
  },
  mindCardTitle: {
    flex: 1,
    fontSize: fs(13),
    fontWeight: '600',
  },
  moodCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(15),
    gap: rs(12),
  },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(20),
    borderWidth: 1,
    paddingHorizontal: rs(15),
    paddingVertical: rs(15),
    gap: rs(12),
  },
  sessionTicketCard: {
    borderLeftWidth: rs(4),
  },
  sessionInfo: {
    flex: 1,
    gap: rs(2),
  },
  counsellorName: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  sessionMeta: {
    fontSize: fs(12),
  },
  upcomingPill: {
    borderRadius: rs(12),
    borderWidth: 1,
    paddingHorizontal: rs(11),
    paddingVertical: rs(5),
  },
  upcomingPillText: {
    fontSize: fs(11),
    fontWeight: '700',
  },
  emptyIconCircle: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rs(8),
  },
  moodPill: {
    borderRadius: rs(20),
    borderWidth: 1,
    paddingHorizontal: rs(13),
    paddingVertical: rs(7),
  },
  moodPillText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  moodNudgeBox: {
    borderRadius: rs(14),
    borderWidth: 1,
    padding: rs(12),
    gap: rs(6),
  },
  moodNudgeText: {
    fontSize: fs(12),
    lineHeight: rs(17),
  },
  moodActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: rs(2),
  },
  moodActionText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  packList: {
    gap: rs(10),
  },
  packCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    paddingHorizontal: rs(15),
    paddingVertical: rs(14),
  },
  packTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(11),
  },
  packLeftIcon: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  packTitleCol: {
    flex: 1,
    gap: rs(3),
  },
  packRightCol: {
    alignItems: 'flex-end',
    gap: rs(4),
  },
  saveBadgePill: {
    borderRadius: rs(999),
    borderWidth: 1,
    paddingHorizontal: rs(8),
    paddingVertical: rs(2),
  },
  saveBadgeText: {
    fontSize: fs(10),
    fontWeight: '700',
  },
  packTitle: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  packMeta: {
    fontSize: fs(12),
  },
  packPrice: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  packOfflinePrice: {
    fontSize: fs(11.5),
    fontWeight: '600',
  },
  careHerShadow: {
    borderRadius: rs(20),
  },
  careHerCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.38)',
    paddingHorizontal: rs(16),
    paddingTop: rs(16),
    paddingBottom: rs(18),
    minHeight: rs(116),
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  careHerOrbRight: {
    position: 'absolute',
    top: -rs(24),
    right: -rs(18),
    width: rs(94),
    height: rs(94),
    borderRadius: rs(47),
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  careHerOrbBottom: {
    position: 'absolute',
    bottom: -rs(28),
    right: rs(42),
    width: rs(66),
    height: rs(66),
    borderRadius: rs(33),
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  careHerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(10),
    marginBottom: rs(10),
  },
  careHerTag: {
    borderRadius: rs(10),
    paddingHorizontal: rs(10),
    paddingVertical: rs(4),
  },
  careHerTagText: {
    fontSize: fs(10.5),
    fontWeight: '700',
  },
  careHerPrice: {
    fontSize: fs(16),
    fontWeight: '700',
  },
  careHerTitle: {
    fontSize: fs(15),
    fontWeight: '700',
    marginBottom: rs(4),
  },
  careHerMeta: {
    fontSize: fs(12),
    fontWeight: '500',
    lineHeight: rs(17),
  },
  careHerFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: rs(4),
    marginTop: rs(12),
    paddingTop: rs(10),
    borderTopWidth: 1,
    borderTopColor: 'rgba(10, 32, 26, 0.10)',
  },
  careHerFooterLabel: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  trustCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(18),
    borderWidth: 1,
    paddingHorizontal: rs(14),
    paddingVertical: rs(13),
    gap: rs(12),
  },
  trustIconCircle: {
    width: rs(34),
    height: rs(34),
    borderRadius: rs(17),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustTextCol: {
    flex: 1,
    gap: rs(2),
  },
  trustTitle: {
    fontSize: fs(13),
    fontWeight: '600',
  },
  trustSub: {
    fontSize: fs(12),
  },
  enquiryCard: {
    borderRadius: rs(14),
    borderWidth: 1,
    paddingHorizontal: rs(16),
    paddingVertical: rs(16),
    gap: rs(13),
  },
  enquiryTextCol: {
    gap: rs(3),
  },
  enquiryTitle: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  enquirySub: {
    fontSize: fs(12),
    lineHeight: rs(17),
  },
  enquiryStatusPill: {
    borderRadius: rs(10),
    borderWidth: 1,
    paddingHorizontal: rs(10),
    paddingVertical: rs(6),
  },
  enquiryStatusText: {
    fontSize: fs(12),
    fontWeight: '600',
  },
  enquiryBtn: {
    flexDirection: 'row',
    borderRadius: rs(14),
    paddingVertical: rs(13),
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(7),
  },
  enquiryBtnText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
});
