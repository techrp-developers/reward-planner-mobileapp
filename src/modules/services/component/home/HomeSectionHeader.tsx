import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import type { HomeDestination, SeeAll } from '../../types/ServiceHomeTypes';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { SERVICE_SPACE, SERVICE_TYPE, useCategoryTheme } from '../../theme/serviceTheme';

/** Shared sizes for the Service Home (compact tokens from the service theme). */
export const HOME_PAGE_MARGIN = SERVICE_SPACE.page;
export const HOME_SECTION_GAP = SERVICE_SPACE.section;
export const HOME_GRID_GAP = SERVICE_SPACE.card;

/** Accent for See All and the Book Now buttons (the current category theme's button colour). */
export const useHomeAccent = () => useCategoryTheme().button;

type Props = {
  title: string;
  /** Manager-set line under the title (e.g. "Insurance, investments, documents…"). */
  subtitle?: string | null;
  seeAll?: SeeAll;
  onSeeAll?: (destination: HomeDestination, title: string) => void;
};

/** Title with an optional subtitle on the left; compact "See All ›" on the right when enabled. */
function HomeSectionHeader({ title, subtitle, seeAll, onSeeAll }: Props) {
  const { colors } = useServicesTheme();
  const theme = useCategoryTheme();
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
          style={[styles.seeAllButton, { backgroundColor: theme.badgeBg }]}
        >
          <Text style={[styles.seeAll, { color: theme.badgeText }]}>See All</Text>
          <MaterialIcons name="chevron-right" size={16} color={theme.badgeText} />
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
    marginBottom: 10,
    gap: 10,
  },
  copy: { flex: 1 },
  title: {
    fontSize: SERVICE_TYPE.sectionTitle,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: SERVICE_TYPE.support,
    lineHeight: 17,
    marginTop: 2,
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 4,
  },
  seeAll: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
