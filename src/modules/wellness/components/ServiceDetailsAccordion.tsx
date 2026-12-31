import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useWellnessTheme } from '../constants/wellnessTheme';
import { fs, hitSlop, rs } from '../../../utils/responsive';

interface ServiceDetailsAccordionProps {
  suitableFor?: string[];
  whatToExpect?: string | null;
  expanded: boolean;
  onToggle: () => void;
  accessibilityLabel?: string;
  variant?: 'default' | 'hero';
}

/**
 * Shared collapsible "Suitable for & what to expect" details panel used across
 * Wellness Explore cards and Book Session summary card.
 */
export function ServiceDetailsAccordion({
  suitableFor,
  whatToExpect,
  expanded,
  onToggle,
  accessibilityLabel = 'Suitable for and what to expect',
  variant = 'default',
}: ServiceDetailsAccordionProps) {
  const w = useWellnessTheme();
  const suitableList = suitableFor ?? [];
  if (suitableList.length === 0 && !whatToExpect) {
    return null;
  }

  const isHero = variant === 'hero';
  const labelColor = isHero ? w.heroTitleColor : w.text;
  const bodyColor = isHero ? w.heroSubtle : w.textSecondary;
  const dividerColor = isHero ? 'rgba(10, 32, 26, 0.14)' : w.divider;

  return (
    <View style={[styles.wrap, { borderTopColor: dividerColor }]}>
      <TouchableOpacity
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={hitSlop(6)}
        onPress={onToggle}
        style={styles.toggleRow}
      >
        <Text style={[styles.toggleText, { color: labelColor }]}>
          {expanded
            ? 'Hide suitable for & what to expect'
            : 'Suitable for & what to expect'}
        </Text>
        <MaterialCommunityIcons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={rs(16)}
          color={labelColor}
        />
      </TouchableOpacity>

      {expanded ? (
        <View style={styles.body}>
          {suitableList.length > 0 ? (
            <View style={styles.group}>
              <Text style={[styles.heading, { color: labelColor }]}>
                Suitable for
              </Text>
              {suitableList.map(point => (
                <Text key={point} style={[styles.line, { color: bodyColor }]}>
                  • {point}
                </Text>
              ))}
            </View>
          ) : null}

          {whatToExpect ? (
            <View style={styles.group}>
              <Text style={[styles.heading, { color: labelColor }]}>
                What to expect
              </Text>
              <Text style={[styles.line, { color: bodyColor }]}>
                {whatToExpect}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: rs(10),
    paddingTop: rs(10),
    borderTopWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(8),
  },
  toggleText: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  body: {
    marginTop: rs(8),
    gap: rs(8),
  },
  group: {
    gap: rs(3),
  },
  heading: {
    fontSize: fs(12),
    fontWeight: '700',
  },
  line: {
    fontSize: fs(12),
    lineHeight: rs(17.5),
  },
});
