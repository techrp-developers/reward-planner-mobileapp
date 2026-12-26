import React, { useCallback, useState } from 'react';
import { LayoutAnimation, Platform, Pressable, StyleSheet, Text, UIManager, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { fs, rs } from '../../../utils/responsive';
import { useAppTheme } from '../../../theme/ThemeContext';
import BirthdayCarousel from './BirthdayCarousel';
import type { BirthdayEmployee, HighlightItem } from './types';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  items: HighlightItem[];
  wishesReceived?: number;
  onWishSent?: (employee: BirthdayEmployee) => void;
  initiallyOpen?: boolean;
}

/**
 * Collapsible "Today's highlights" block between the status tray and the step widget.
 * Rules above and below separate it from its neighbours; it renders nothing when there
 * is nothing to show (no birthdays and no announcements).
 */
export default function HighlightsSection({ items, wishesReceived, onWishSent, initiallyOpen = true }: Props) {
  const { isDark } = useAppTheme();
  const [open, setOpen] = useState(initiallyOpen);

  const toggle = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
    setOpen(value => !value);
  }, []);

  if (items.length === 0) return null;

  const text = isDark ? '#FFFFFF' : '#111111';
  const muted = isDark ? '#A1A1AA' : '#6B7280';
  const rule = isDark ? '#2A2A2E' : '#E5E7EB';
  const badge = isDark ? '#262629' : '#F3F4F6';
  const hasBirthday = items.some(item => item.kind === 'birthday');
  const title = hasBirthday && items.every(item => item.kind === 'birthday') ? 'Birthdays today' : "Today's highlights";

  return (
    <View style={styles.section}>
      <View style={[styles.rule, { backgroundColor: rule }]} />
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}, ${items.length} ${items.length === 1 ? 'update' : 'updates'}`}
        style={styles.header}
      >
        <Text style={[styles.title, { color: text }]}>{title}</Text>
        <View style={[styles.count, { backgroundColor: badge }]}>
          <Text style={[styles.countText, { color: muted }]}>{items.length}</Text>
        </View>
        <View style={styles.spacer} />
        <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={22} color={muted} />
      </Pressable>
      {open ? (
        <View style={styles.body}>
          <BirthdayCarousel items={items} wishesReceived={wishesReceived} onWishSent={onWishSent} />
        </View>
      ) : null}
      <View style={[styles.rule, { backgroundColor: rule, marginTop: open ? rs(14) : 0 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: rs(12) },
  rule: { height: StyleSheet.hairlineWidth, marginHorizontal: rs(16) },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rs(16), paddingVertical: rs(12), gap: rs(8) },
  title: { fontSize: fs(15), fontFamily: 'Manrope', fontWeight: '800', letterSpacing: -0.2 },
  count: { minWidth: rs(22), height: rs(22), borderRadius: rs(11), paddingHorizontal: rs(6), alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: fs(11.5), fontWeight: '700' },
  spacer: { flex: 1 },
  body: { paddingBottom: rs(2) },
});
