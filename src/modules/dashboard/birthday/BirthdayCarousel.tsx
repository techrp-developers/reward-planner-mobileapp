import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { rs } from '../../../utils/responsive';
import { useAppTheme } from '../../../theme/ThemeContext';
import BirthdayCard, { type WishStatus } from './BirthdayCard';
import BirthdayWishModal from './BirthdayWishModal';
import AnnouncementCard from './AnnouncementCard';
import type { BirthdayEmployee, HighlightItem } from './types';
import { sendBirthdayWish } from './birthdayAPI';

// ─── Constants ────────────────────────────────────────────────────────────────

const SCREEN_WIDTH      = Dimensions.get('window').width;
const H_PAD             = rs(16);
const CARD_WIDTH        = SCREEN_WIDTH - H_PAD * 2;
const AUTO_SCROLL_MS    = 4000;
const SCROLL_ANIM_MS    = 350;

// ─── Pagination dot ───────────────────────────────────────────────────────────

const PaginationDot = memo(({
  active,
  isDark,
}: {
  active: boolean;
  isDark: boolean;
}) => {
  const scaleX = useRef(new Animated.Value(active ? 1 : 0.34)).current;
  const activeColor = isDark ? '#FFFFFF' : '#111111';
  const inactiveColor = isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)';
  const dotColor = active ? activeColor : inactiveColor;

  useEffect(() => {
    Animated.spring(scaleX, {
      toValue: active ? 1 : 0.34,
      tension: 120,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [active, scaleX]);

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          transform: [{ scaleX }],
          backgroundColor: dotColor,
        },
      ]}
    />
  );
});

// ─── BirthdayCarousel ─────────────────────────────────────────────────────────
//
// Infinite-loop strategy:
//   loopData = [...items, items[0]]          (clone of first appended at end)
//   initialIndex = 0 (first real item)
//   When we scroll to the clone at loopData.length-1, instantly jump to 0
//   This makes the "wrap around" invisible.
//
// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  /** Mixed slides: birthdays, HR announcements, notices. */
  items: HighlightItem[];
  // Wishes the logged-in user received today (shown on their own card)
  wishesReceived?: number;
  onWishSent?: (employee: BirthdayEmployee) => void;
}

const BirthdayCarousel: React.FC<Props> = ({ items: birthdays, wishesReceived = 0, onWishSent }) => {
  const { isDark } = useAppTheme();
  const navigation = useNavigation<any>();
  const scrollRef     = useRef<ScrollView>(null);
  const currentIdxRef = useRef(0);
  const intervalRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const jumpTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jumpPendingRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);

  // Wish status keyed by real employee id (shared by the loop clone)
  const [wishStatus, setWishStatus] = useState<Record<string, WishStatus>>({});

  // Employee whose wish is being composed in the modal
  const [composeFor, setComposeFor] = useState<BirthdayEmployee | null>(null);

  // Resolves true once sent; on failure the modal stays open so the message isn't lost.
  const handleSendWish = useCallback(async (employee: BirthdayEmployee, body: string): Promise<boolean> => {
    const key = String(employee.id);
    setWishStatus(prev => ({ ...prev, [key]: 'sending' }));
    try {
      await sendBirthdayWish(employee.id, body);
      setWishStatus(prev => ({ ...prev, [key]: 'sent' }));
      setComposeFor(null);
      onWishSent?.(employee);
      return true;
    } catch (error: any) {
      setWishStatus(prev => ({ ...prev, [key]: 'idle' }));
      Alert.alert(
        'Could not send wishes',
        error?.response?.data?.message ?? 'Please try again in a moment.',
      );
      return false;
    }
  }, [onWishSent]);

  const handleOpenChat = useCallback(() => navigation.navigate('Chat'), [navigation]);

  // Append clone of first item so the last → first wrap is invisible
  const loopData = useMemo<HighlightItem[]>(() => {
    if (birthdays.length <= 1) return birthdays;
    return [...birthdays, birthdays[0]];
  }, [birthdays]);

  // Mirror mutable values into refs so interval callbacks never close over stale state
  const loopLenRef = useRef(loopData.length);
  loopLenRef.current = loopData.length;

  const birthdaysLenRef = useRef(birthdays.length);
  birthdaysLenRef.current = birthdays.length;

  // ── Stop interval ─────────────────────────────────────────────────────────
  const stopAutoScroll = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // ── Tick — reads only from refs, no stale closures ────────────────────────
  const tick = useCallback(() => {
    if (!scrollRef.current) return;
    if (jumpPendingRef.current) return;
    if (loopLenRef.current <= 1) return;

    const nextIndex = currentIdxRef.current + 1;

    scrollRef.current.scrollTo({ x: nextIndex * CARD_WIDTH, animated: true });

    currentIdxRef.current = nextIndex;
    const nextActiveIndex = nextIndex % birthdaysLenRef.current;
    setActiveIndex(current => current === nextActiveIndex ? current : nextActiveIndex);

    if (nextIndex === loopLenRef.current - 1) {
      jumpPendingRef.current = true;
      jumpTimerRef.current = setTimeout(() => {
        scrollRef.current?.scrollTo({ x: 0, animated: false });
        currentIdxRef.current = 0;
        setActiveIndex(current => current === 0 ? current : 0);
        jumpPendingRef.current = false;
        jumpTimerRef.current = null;
      }, SCROLL_ANIM_MS);
    }
  }, []); // empty deps — everything read from refs

  // ── Start interval — clears previous before creating new ──────────────────
  const startAutoScroll = useCallback(() => {
    if (birthdaysLenRef.current <= 1) return;
    stopAutoScroll();
    intervalRef.current = setInterval(tick, AUTO_SCROLL_MS);
  }, [tick, stopAutoScroll]);

  // Run once on mount — delay first tick by a full interval to avoid instant scroll
  useEffect(() => {
    const firstTick = setTimeout(startAutoScroll, AUTO_SCROLL_MS);
    return () => {
      clearTimeout(firstTick);
      stopAutoScroll();
      if (jumpTimerRef.current) {
        clearTimeout(jumpTimerRef.current);
        jumpTimerRef.current = null;
      }
      jumpPendingRef.current = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Pause on user drag, resume on release ─────────────────────────────────
  const onScrollBeginDrag = useCallback(() => {
    stopAutoScroll();
  }, [stopAutoScroll]);

  // Sync currentIdxRef from actual scroll offset so manual swipes stay in sync
  const onMomentumScrollEnd = useCallback((e: { nativeEvent: { contentOffset: { x: number } } }) => {
    if (!jumpPendingRef.current) {
      const index = Math.round(e.nativeEvent.contentOffset.x / CARD_WIDTH);
      currentIdxRef.current = index;
      const nextActiveIndex = index % birthdaysLenRef.current;
      setActiveIndex(current => current === nextActiveIndex ? current : nextActiveIndex);
    }
    startAutoScroll();
  }, [startAutoScroll]);

  // ── Wish composer — pause auto-scroll so the card stays put behind the modal ─
  const openComposer = useCallback((employee: BirthdayEmployee) => {
    stopAutoScroll();
    setComposeFor(employee);
  }, [stopAutoScroll]);

  const closeComposer = useCallback(() => {
    setComposeFor(null);
    startAutoScroll();
  }, [startAutoScroll]);

  const sendFromComposer = useCallback(async (employee: BirthdayEmployee, body: string) => {
    if (await handleSendWish(employee, body)) startAutoScroll();
  }, [handleSendWish, startAutoScroll]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEnabled={birthdays.length > 1}
        snapToInterval={CARD_WIDTH}
        snapToAlignment="start"
        decelerationRate="fast"
        onScrollBeginDrag={onScrollBeginDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
        nestedScrollEnabled
      >
        {loopData.map((slide, index) => {
          const key = slide.kind === 'birthday' ? `b-${slide.employee.id}` : `a-${slide.announcement.id}`;
          if (slide.kind === 'announcement') {
            return (
              <View key={`${key}-${index}`} style={styles.itemWrap}>
                <AnnouncementCard item={slide.announcement} isDark={isDark} />
              </View>
            );
          }
          const employee = slide.employee;
          const status = wishStatus[String(employee.id)] ?? (employee.wished ? 'sent' : 'idle');
          return (
            <View key={`${key}-${index}`} style={styles.itemWrap}>
              <BirthdayCard
                employee={employee}
                isDark={isDark}
                wishStatus={status}
                onSendWish={openComposer}
                wishesReceived={employee.isSelf ? wishesReceived : 0}
                onOpenChat={handleOpenChat}
              />
            </View>
          );
        })}
      </ScrollView>

      {/* Pagination dots — only shown for multiple slides */}
      {birthdays.length > 1 && (
        <View style={styles.pagination}>
          {birthdays.map((_, i) => (
            <PaginationDot key={i} active={i === activeIndex} isDark={isDark} />
          ))}
        </View>
      )}

      <BirthdayWishModal
        employee={composeFor}
        sending={composeFor != null && wishStatus[String(composeFor.id)] === 'sending'}
        onCancel={closeComposer}
        onSend={sendFromComposer}
      />
    </View>
  );
};

export default memo(BirthdayCarousel);

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // Container matches the quote banner's outer padding exactly
  container: {
    paddingHorizontal: H_PAD,
    paddingTop: rs(4),
    overflow: 'visible',
  },

  // Each carousel item is exactly CARD_WIDTH wide — no margins on items
  // because snapToInterval is also CARD_WIDTH
  itemWrap: {
    width: CARD_WIDTH,
  },

  // Pagination row
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: rs(10),
    gap: rs(5),
  },

  // Base dot style — scaleX is animated with the native driver.
  dot: {
    width: rs(18),
    height: rs(6),
    borderRadius: rs(3),
  },
});
