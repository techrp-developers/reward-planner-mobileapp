import React, { memo } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import CachedImage from '../../../common/components/CachedImage';
import { useServiceHomeNavigation } from '../../hooks/useServiceHomeNavigation';
import type { HomeCategoryItem } from '../../types/ServiceHomeTypes';
import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = {
  items: HomeCategoryItem[];
  scrollY: Animated.Value;
  /** Scroll offset at which the full category grid has left the screen. */
  showAt: number;
};

/**
 * Compact, horizontally scrolling category strip pinned under the module
 * tabs. It slides and fades in once the category grid scrolls away (the
 * Amazon / Flipkart / Myntra pattern) and hides again near the top.
 */
function StickyCategoryBar({ items, scrollY, showAt }: Props) {
  const { colors, isDark } = useServicesTheme();
  const openDestination = useServiceHomeNavigation();
  const [visible, setVisible] = React.useState(false);

  const start = Math.max(showAt - 40, 1);
  const progress = scrollY.interpolate({ inputRange: [start, showAt], outputRange: [0, 1], extrapolate: 'clamp' });
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });

  React.useEffect(() => {
    const id = scrollY.addListener(({ value }) => setVisible(value >= start));
    return () => scrollY.removeListener(id);
  }, [scrollY, start]);

  if (!items.length) return null;

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        styles.bar,
        {
          backgroundColor: isDark ? colors.background : '#FFFFFF',
          borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(17,24,39,0.06)',
          opacity: progress,
          transform: [{ translateY }],
        },
      ]}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {items.map(item => (
          <Pressable
            key={item.key}
            onPress={() => openDestination(item.navigation, item.title)}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={item.title}
          >
            <View style={[styles.iconWrap, { backgroundColor: item.background_color || (isDark ? '#1F1F23' : '#F3F4F8') }]}>
              {item.icon_url ? (
                <CachedImage uri={item.icon_url} style={styles.icon} resizeMode="contain" />
              ) : null}
            </View>
            <Text numberOfLines={1} style={[styles.label, { color: colors.text }]}>{item.title}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

export default memo(StickyCategoryBar);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    elevation: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  row: { paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  chip: { width: 72, alignItems: 'center', gap: 4 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icon: { width: 32, height: 32 },
  label: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
});
