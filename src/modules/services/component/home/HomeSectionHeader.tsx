import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import type { HomeDestination, SeeAll } from '../../types/ServiceHomeTypes';
import { useServicesTheme } from '../../utils/useServicesTheme';

/** Shared sizes for the dynamic Service Home. */
export const HOME_PAGE_MARGIN = 16;
export const HOME_SECTION_GAP = 28;
export const HOME_GRID_GAP = 12;

/** Solid brand purple for See All and the Book Now buttons. */
export const useHomeAccent = () => {
  const { isDark } = useServicesTheme();
  return isDark ? '#A78BFA' : '#6A2FD4';
};

type Props = {
  title: string;
  /** Manager-set line under the title (e.g. "Insurance, investments, documents…"). */
  subtitle?: string | null;
  seeAll?: SeeAll;
  onSeeAll?: (destination: HomeDestination, title: string) => void;
};

/** Title with an optional subtitle on the left; "See All ›" on the right when enabled. */
function HomeSectionHeader({ title, subtitle, seeAll, onSeeAll }: Props) {
  const { colors } = useServicesTheme();
  const accent = useHomeAccent();
  const destination = seeAll?.enabled ? seeAll.destination : null;
  if (!title && !destination) return null;

  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        {title ? (
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2} accessibilityRole="header">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.muted }]} numberOfLines={2}>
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
          accessibilityLabel={`See all ${title}`}
          style={styles.seeAllButton}
        >
          <Text style={[styles.seeAll, { color: accent }]}>See All</Text>
          <MaterialIcons name="chevron-right" size={20} color={accent} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default memo(HomeSectionHeader);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: HOME_PAGE_MARGIN,
    marginBottom: 16,
    gap: 12,
  },
  copy: { flex: 1 },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 2,
  },
  seeAll: {
    fontSize: 15,
    fontWeight: '600',
  },
});
