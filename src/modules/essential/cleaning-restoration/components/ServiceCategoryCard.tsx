import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  CATEGORY_ART,
  NEUTRAL_ART_BACKGROUND,
  categoryArtworkKey,
  type ServiceKind,
} from '../assets/cleaningRestorationAssets';
import type { CatalogueItem } from '../api/cleaningRestorationAPI';
import { lightPalette, radii } from '../theme/cleaningRestorationTokens';
import { iconNameFor } from './CleaningRestorationArtwork';
import ServiceArtwork from './ServiceArtwork';
import { fitTitle } from '../utils/cleaningRestorationPresentation';

/**
 * A category tile: the name and an arrow on the left, the product on the
 * right, on the category's pastel. Text and artwork have separate boxes.
 * `columnWidth` is a half-row card's width; a full-row card keeps the same
 * artwork size so a lone last card does not get an oversized product.
 */
function ServiceCategoryCard({
  item,
  serviceKind,
  width,
  columnWidth,
  height,
  unavailable,
  onPress,
}: {
  item: CatalogueItem;
  serviceKind?: ServiceKind;
  width: number;
  columnWidth: number;
  height: number;
  unavailable: boolean;
  onPress: (item: CatalogueItem) => void;
}) {
  const key = categoryArtworkKey(item, serviceKind);
  const art = key ? CATEGORY_ART[key] : undefined;
  const { artWidth, titleSize } = fitTitle(item.name, width, columnWidth, art?.width ?? 0.4);
  const artHeight = Math.round(height * (art?.height ?? 0.7));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${unavailable ? ', currently unavailable' : ''}`}
      accessibilityState={{ disabled: unavailable }}
      disabled={unavailable}
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.card,
        { width, minHeight: height, backgroundColor: art?.background ?? NEUTRAL_ART_BACKGROUND },
        unavailable && styles.unavailable,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.copy}>
        <Text
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          style={[styles.title, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.2) }]}
        >
          {item.name}
        </Text>
        {unavailable ? (
          <Text style={styles.unavailableText}>Unavailable</Text>
        ) : (
          <MaterialCommunityIcons name="arrow-right" size={20} color={lightPalette.ink} style={styles.arrow} />
        )}
      </View>
      <ServiceArtwork
        category={item}
        serviceType={serviceKind}
        width={artWidth}
        height={artHeight}
        fallbackIcon={iconNameFor({ code: item.code || '', iconKey: item.iconKey })}
        fallbackColor="#5C4A2E"
        style={styles.art}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.category,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 8,
    overflow: 'hidden',
  },
  copy: { flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 12, paddingRight: 4 },
  title: { color: lightPalette.ink, fontWeight: '700', letterSpacing: -0.2 },
  arrow: { marginTop: 8 },
  art: { alignSelf: 'center' },
  unavailable: { opacity: 0.5 },
  unavailableText: { marginTop: 8, color: '#4B5563', fontSize: 11.5, fontWeight: '700' },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.94 },
});

export default React.memo(ServiceCategoryCard);
