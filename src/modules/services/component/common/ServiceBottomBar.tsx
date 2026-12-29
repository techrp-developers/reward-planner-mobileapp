import React, { memo, useEffect } from 'react';
import Reanimated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { ActivityIndicator, Animated, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { useServicesTheme } from '../../utils/useServicesTheme';
import { useCategoryTheme } from '../../theme/serviceTheme';
import ServiceCardPressable from './ServiceCardPressable';
import { useKeyboardHiddenFooter } from '../../hooks/useKeyboardHiddenFooter';

/** Shared CTA spec: Book Now, Save & Continue and Pay Now all use these. */
export const SERVICE_CTA = { height: 44, radius: 22, font: 15, gap: 10, chip: 28 } as const;
/** The tab bar height reported to the sticky hook already has breathing room; take it back here. */
export const ctaBarBottom = (bottomOffset: number) => Math.max(10, bottomOffset - 22);

type Props = {
  /** Formatted amount (e.g. "₹1,150"); hidden when null. */
  price: string | null;
  /** Small line above the price, e.g. "Total · 2 services". */
  caption?: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  bottomOffset: number;
  onLayout?: (event: LayoutChangeEvent) => void;
  /** Steps aside while the keyboard is open so the form gets the typing space (default true). */
  hideOnKeyboard?: boolean;
};

/**
 * The one sticky action bar for the service journey (Cart, Review & Pay),
 * matching Service Details: white surface, hairline top border, price on the
 * left, flat primary button in the category's colour on the right.
 */
function ServiceBottomBar({ price, caption, label, onPress, disabled, loading, bottomOffset, onLayout, hideOnKeyboard = true }: Props) {
  const { colors } = useServicesTheme();
  const theme = useCategoryTheme();
  const footer = useKeyboardHiddenFooter(hideOnKeyboard);
  const inactive = Boolean(disabled || loading);

  // Entrance: the bar rises in once; the arrow nudges gently while the button is ready.
  const rise = useSharedValue(24);
  const nudge = useSharedValue(0);
  useEffect(() => {
    rise.value = withSpring(0, { damping: 16, stiffness: 160, reduceMotion: ReduceMotion.System });
  }, [rise]);
  useEffect(() => {
    nudge.value = inactive ? withTiming(0, { duration: 150 }) : withRepeat(
      withSequence(
        withDelay(1400, withTiming(4, { duration: 260, easing: Easing.out(Easing.quad) })),
        withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) }),
      ),
      -1, false, undefined, ReduceMotion.System,
    );
  }, [inactive, nudge]);
  const riseStyle = useAnimatedStyle(() => ({ transform: [{ translateY: rise.value }] }));
  const arrowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value }] }));

  return (
    <Animated.View
      testID="service-bottom-bar"
      onLayout={onLayout}
      style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: ctaBarBottom(bottomOffset), opacity: footer.opacity }, footer.hidden && styles.hidden]}
    >
      <Reanimated.View style={[styles.inner, riseStyle]}>
      {price !== null ? (
        <View style={styles.priceBlock}>
          {caption ? <Text style={[styles.caption, { color: colors.muted }]} numberOfLines={1}>{caption}</Text> : null}
          <Text style={[styles.price, { color: colors.text }]} numberOfLines={1}>{price}</Text>
        </View>
      ) : null}
      <ServiceCardPressable
        onPress={onPress}
        disabled={inactive}
        containerStyle={price === null ? styles.buttonFull : styles.buttonWithPrice}
        style={[styles.button, { backgroundColor: theme.button, shadowColor: theme.button }, inactive ? styles.disabled : styles.raised]}
        accessibilityState={{ disabled: inactive, busy: Boolean(loading) }}
      >
        {loading ? <ActivityIndicator size="small" color="#FFFFFF" /> : (
          <>
            <Text style={[styles.buttonText, { color: theme.buttonText }]}>{label}</Text>
            {!inactive ? (
              <Reanimated.View style={[styles.arrowChip, arrowStyle]}>
                <MaterialIcons name="arrow-forward" size={14} color={theme.buttonText} />
              </Reanimated.View>
            ) : null}
          </>
        )}
      </ServiceCardPressable>
      </Reanimated.View>
    </Animated.View>
  );
}

export default memo(ServiceBottomBar);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    shadowColor: '#0F172A', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 14, elevation: 14,
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: SERVICE_CTA.gap },
  priceBlock: { flex: 1 },
  caption: { fontSize: 12, letterSpacing: 0.2 },
  price: { fontSize: 17, marginTop: 1, fontWeight: '700', fontVariant: ['tabular-nums'] },
  button: { height: SERVICE_CTA.height, borderRadius: SERVICE_CTA.radius, paddingLeft: 18, paddingRight: 8, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  buttonWithPrice: { width: '52%' },
  buttonFull: { flex: 1 },
  disabled: { opacity: 0.5 },
  raised: { shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.22, shadowRadius: 8, elevation: 4 },
  arrowChip: { width: SERVICE_CTA.chip, height: SERVICE_CTA.chip, borderRadius: SERVICE_CTA.chip / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.22)' },
  // Kept mounted (no layout, no touches, hidden from screen readers) so it can fade straight back.
  hidden: { display: 'none' },
  buttonText: { fontSize: SERVICE_CTA.font, fontWeight: '700', letterSpacing: 0.3, textAlign: 'center', flexShrink: 1 },
});
