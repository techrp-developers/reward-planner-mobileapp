import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../theme/ThemeContext';
import { fs, rs } from '../../utils/responsive';
import AdCard, { AD_COLORS } from './AdCard';
import AdDetailSheet from './AdDetailSheet';
import { isSafeAdUrl, openAdDestination, resolveChannelDestination, type AdDestination } from './adNavigation';
import {
  sendChannelEvent,
  sendOfferAction,
  type AdPlacement,
  type EmployeeAd,
  type LinkedChannel,
} from './employeeOffersApi';
import { useEmployeeOffers } from './useEmployeeOffers';
import { useImpressions, type AdViewport } from './useImpressions';

// The app shell renders the CMS navbar and the launch flow renders splashes.
const SHELL_CHANNELS = new Set(['navbar', 'splash']);
const TAP_GUARD_MS = 800;
const GAP = rs(12);
const SIDE = rs(16);

type Entry =
  | { key: string; ad: EmployeeAd }
  | { key: string; channel: LinkedChannel; destination: AdDestination | null };

export const channelKey = (kind: string, sourceId: number) => `${kind}:${sourceId}`;

type Props = AdViewport & {
  placement: AdPlacement;
  /** Defaults to the general "Offers for you" heading. */
  title?: string;
  /** Linked content this screen already shows natively, as `channelKey`s. */
  shownElsewhere?: ReadonlySet<string>;
};

/** Eligible ads for one placement. Renders nothing while empty, loading or failed. */
export default function EmployeeAds({ placement, title, shownElsewhere, ...viewport }: Props) {
  const navigation = useNavigation<any>();
  const { t } = useTranslation('ads');
  const { theme, isDark } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const { ads, channels, userId, focused } = useEmployeeOffers(placement);
  const [selected, setSelected] = useState<EmployeeAd | null>(null);
  const lastTap = useRef(0);

  const entries = useMemo<Entry[]>(() => {
    const seen = new Set<string>();
    const linked = channels.flatMap<Entry>(channel => {
      const key = channelKey(channel.kind, channel.source_id);
      if (SHELL_CHANNELS.has(channel.kind) || shownElsewhere?.has(key) || seen.has(key)) return [];
      if (!channel.title && !channel.src) return [];
      seen.add(key);
      return [{ key, channel, destination: resolveChannelDestination(channel) }];
    });
    return [...ads.map(ad => ({ key: `ad:${ad.id}`, ad })), ...linked];
  }, [ads, channels, shownElsewhere]);

  const track = useCallback((entry: Entry, action: 'view' | 'click') => {
    const request = 'ad' in entry ? sendOfferAction(entry.ad.id, action) : sendChannelEvent(entry.channel, action);
    request.catch(() => undefined);
  }, []);

  const register = useImpressions(focused && !selected && entries.length > 0, key => {
    const entry = entries.find(item => item.key === key);
    if (entry) track(entry, 'view');
  }, viewport);

  const press = (entry: Entry) => {
    if (Date.now() - lastTap.current < TAP_GUARD_MS) return;
    lastTap.current = Date.now();
    track(entry, 'click');
    if ('channel' in entry) {
      if (entry.destination) openAdDestination(navigation, entry.destination);
      return;
    }
    const { creative } = entry.ad;
    // A plain link opens straight away; coupons and terms need the details first.
    if (!creative.coupon && !creative.terms && isSafeAdUrl(creative.url)) {
      Linking.openURL(creative.url).catch(() => undefined);
    } else {
      setSelected(entry.ad);
    }
  };

  const adCta = ({ creative, claimed, redeemed, soldOut }: EmployeeAd) => {
    if (redeemed) return t('redeemed');
    if (claimed) return t('showCoupon');
    if (creative.coupon) return soldOut ? t('soldOut') : t('claim');
    return creative.button || t('viewDetails');
  };

  if (userId === null || (!entries.length && !selected)) return null;

  const fullWidth = Math.min(windowWidth - SIDE * 2, 520);
  const cardWidth = entries.length > 1 ? Math.round(fullWidth * 0.86) : fullWidth;

  return (
    <View style={styles.section}>
      {entries.length > 0 ? (
        <>
          <View style={styles.header}>
            <Text style={[styles.heading, { color: theme.text }]} accessibilityRole="header">{title ?? t('homeTitle')}</Text>
            <TouchableOpacity
              onPress={() => openAdDestination(navigation, { route: 'EmployeeOffers' })}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={[styles.viewAll, { color: isDark ? '#C4B5FD' : AD_COLORS.primary }]}>{t('viewAll')}</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={cardWidth + GAP}
            scrollEnabled={entries.length > 1}
            contentContainerStyle={styles.row}
          >
            {entries.map(entry => {
              const shared = 'ad' in entry
                ? { ...entry.ad.creative, cta: adCta(entry.ad) }
                : { ...entry.channel, isVideo: false, description: '', cta: t('explore') };
              return (
                <View key={entry.key} ref={node => register(entry.key, node)} collapsable={false}>
                  <AdCard
                    width={cardWidth}
                    src={shared.src}
                    isVideo={shared.isVideo}
                    playing={focused && !selected}
                    sponsored={shared.sponsored}
                    brand={shared.brand}
                    festival={shared.festival}
                    title={shared.title}
                    description={shared.description}
                    cta={shared.cta}
                    onPress={'ad' in entry || entry.destination ? () => press(entry) : undefined}
                  />
                </View>
              );
            })}
          </ScrollView>
        </>
      ) : null}
      {selected ? <AdDetailSheet key={selected.id} ad={selected} userId={userId} onClose={() => setSelected(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: rs(14), marginBottom: rs(4) },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SIDE, marginBottom: rs(10), gap: rs(12) },
  heading: { fontSize: fs(15), fontFamily: 'Manrope', fontWeight: '800', letterSpacing: -0.2, flexShrink: 1 },
  viewAll: { fontSize: fs(12.5), fontWeight: '700' },
  row: { paddingHorizontal: SIDE, gap: GAP },
});
