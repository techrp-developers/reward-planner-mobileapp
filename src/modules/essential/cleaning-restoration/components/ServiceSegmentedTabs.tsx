import { fs } from '../../../../utils/responsive';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
import type { CatalogueItem } from '../api/cleaningRestorationAPI';
import { createCareStyles } from '../theme/cleaningRestorationTokens';

/** Equal-width service tabs with a sliding indicator. */
function ServiceSegmentedTabs({
  types,
  selectedId,
  onSelect,
}: {
  types: CatalogueItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { styles, CARE } = useStyles();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = React.useState(0);
  const position = useSharedValue(0);
  const selectedIndex = Math.max(0, types.findIndex(type => String(type.id) === String(selectedId)));
  const count = Math.max(types.length, 1);
  React.useEffect(() => {
    position.value = reducedMotion ? selectedIndex : withTiming(selectedIndex, { duration: 220 });
  }, [position, reducedMotion, selectedIndex]);
  const indicatorStyle = useAnimatedStyle(() => ({
    width: width / count,
    transform: [{ translateX: (position.value * width) / count }],
  }));

  return (
    <View accessibilityRole="tablist" style={styles.tabs} onLayout={event => setWidth(event.nativeEvent.layout.width - 8)}>
      {width > 0 && <Animated.View style={[styles.indicator, indicatorStyle]} />}
      {types.map(type => {
        const selected = String(type.id) === String(selectedId);
        const kind = serviceKindOf(type);
        return (
          <TouchableOpacity
            key={String(type.id)}
            accessibilityRole="tab"
            accessibilityLabel={`${type.name} services`}
            accessibilityState={{ selected }}
            activeOpacity={0.8}
            onPress={() => onSelect(String(type.id))}
            style={styles.tab}
          >
            <MaterialCommunityIcons
              name={kind === 'cleaning' ? 'spray-bottle' : kind === 'restoration' ? 'hammer-wrench' : 'view-grid-outline'}
              size={20}
              color={selected ? CARE.surface : CARE.text}
            />
            <Text style={[styles.text, selected && styles.textSelected]}>{type.name}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: CARE.inactiveTab, borderRadius: 30, padding: 4 },
  indicator: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 26, backgroundColor: CARE.text },
  tab: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6, paddingVertical: 8 },
  text: { fontSize: fs(13), textAlign: 'center', color: CARE.text, fontWeight: '600', flexShrink: 1 },
  textSelected: { color: CARE.surface, fontWeight: '700' },
}));

export default React.memo(ServiceSegmentedTabs);
