import React from 'react';
<<<<<<< HEAD
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { ARTWORK, serviceKindOf } from '../assets/cleaningRestorationAssets';
=======
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { serviceKindOf } from '../assets/cleaningRestorationAssets';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import type { CatalogueItem } from '../api/cleaningRestorationAPI';
import { createCareStyles, lightPalette } from '../theme/cleaningRestorationTokens';

/** Equal-width service tabs with a sliding yellow indicator. */
function ServiceSegmentedTabs({
  types,
  selectedId,
  onSelect,
}: {
  types: CatalogueItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
<<<<<<< HEAD
  const { styles } = useStyles();
=======
  const { styles, CARE } = useStyles();
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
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
<<<<<<< HEAD
            {!!kind && <Image source={ARTWORK[kind]} style={styles.icon} resizeMode="contain" fadeDuration={0} />}
=======
            <MaterialCommunityIcons
              name={kind === 'cleaning' ? 'spray-bottle' : kind === 'restoration' ? 'hammer-wrench' : 'view-grid-outline'}
              size={20}
              color={selected ? lightPalette.ink : CARE.text}
            />
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
            <Text numberOfLines={1} style={[styles.text, selected && styles.textSelected]}>{type.name}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: CARE.inactiveTab, borderRadius: 16, padding: 4 },
  indicator: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 13, backgroundColor: CARE.accent },
<<<<<<< HEAD
  tab: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  icon: { width: 24, height: 24 },
  text: { fontSize: 16, color: CARE.text, fontWeight: '600', flexShrink: 1 },
=======
  tab: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  text: { fontSize: 14, color: CARE.text, fontWeight: '600', flexShrink: 1 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  textSelected: { color: lightPalette.ink, fontWeight: '700' },
}));

export default React.memo(ServiceSegmentedTabs);
