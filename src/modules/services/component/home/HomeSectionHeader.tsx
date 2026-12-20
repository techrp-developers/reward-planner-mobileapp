import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { HomeDestination, SeeAll } from '../../types/ServiceHomeTypes';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { SERVICE_SPACE, useCategoryTheme } from '../../theme/serviceTheme';

/** Shared sizes for the Service Home (compact tokens from the service theme). */
export const HOME_PAGE_MARGIN = SERVICE_SPACE.page;
/** Space between Home sections (Figma: 22-26 dp on a white canvas). */
export const HOME_SECTION_GAP = 24;
export const HOME_GRID_GAP = SERVICE_SPACE.card;

/** Service Home palette (Figma): white canvas, near-black headings, purple actions. */
export const HOME_COLORS = {
  canvas: '#FFFFFF',
  text: '#171923',
  muted: '#667085',
  seeAll: '#6026B5',
  border: '#ECECF2',
  discount: '#E71946',
  success: '#16834C',
} as const;

/** Accent for See All and the Book Now buttons (the current category theme's button colour). */
export const useHomeAccent = () => useCategoryTheme().button;

type Props = {
  title: string;
  /** Manager-set line under the title (e.g. "Insurance, investments, documents…"). */
  subtitle?: string | null;
  seeAll?: SeeAll;
  onSeeAll?: (destination: HomeDestination, title: string) => void;
};

/** Title with an optional subtitle on the left; a compact action on the right when enabled. */
function HomeSectionHeader({ title, subtitle, seeAll, onSeeAll }: Props) {
  const { colors, isDark } = useServicesTheme();
  const destination = seeAll?.enabled ? seeAll.destination : null;
  if (!title && !destination) return null;

  return (
    <View style={styles.row}>
      <View style={[styles.copy, !destination && styles.centered]}>
        {title ? (
          <Text style={[styles.title, { color: isDark ? colors.text : HOME_COLORS.text }]} numberOfLines={2} accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={[styles.subtitle, { color: isDark ? colors.muted : HOME_COLORS.muted }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {destination && onSeeAll ? (
        <TouchableOpacity
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          onPress={() => onSeeAll(destination, title)}
          accessibilityRole="button"
          accessibilityLabel={`View all ${title}`}
          style={[styles.seeAllButton, { backgroundColor: colors.button }]}
        >
          <Text style={styles.seeAll}>View All</Text>
          <MaterialCommunityIcons name="arrow-right" size={15} color="#FFFFFF" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default memo(HomeSectionHeader);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: HOME_PAGE_MARGIN,
    marginBottom: 14,
    gap: 10,
  },
  copy: { flex: 1 },
  centered: { alignItems: 'center' },
  title: { fontSize: 17, lineHeight: 23, fontWeight: '700', letterSpacing: -0.2 },
  subtitle: { fontSize: 13, lineHeight: 17, marginTop: 2 },
  seeAllButton: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 18, paddingHorizontal: 12 },
  seeAll: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
});
