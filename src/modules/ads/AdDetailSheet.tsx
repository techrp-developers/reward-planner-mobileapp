import React, { useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../theme/ThemeContext';
import { fs, rs } from '../../utils/responsive';
import { AD_COLORS, AdLabels, AdMedia } from './AdCard';
import { isSafeAdUrl, openAdDestination, resolveRpLink } from './adNavigation';
import { claimOffer, offerErrorStatus, sendOfferAction, type EmployeeAd } from './employeeOffersApi';
import { employeeOffersUserKey } from './queryKeys';

type Props = { ad: EmployeeAd; userId: number; onClose: () => void };

/** Offer details with bookmark and coupon claim. Redemption stays in the CRM. */
export default function AdDetailSheet({ ad, userId, onClose }: Props) {
  const { t, i18n } = useTranslation('ads');
  const { isDark, theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(ad.saved);
  const [soldOut, setSoldOut] = useState(ad.soldOut && !ad.claimed);
  const [unavailable, setUnavailable] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const c = ad.creative;
  const navigation = useNavigation();
  const route = resolveRpLink(c.url);
  const inFlight = useRef(false);
  const muted = isDark ? '#A1A1AA' : '#5B6070';

  const run = async (work: () => Promise<void>) => {
    if (busy || inFlight.current || ad.ends <= Date.now()) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (failure) {
      const status = offerErrorStatus(failure);
      if (status === 409) setSoldOut(true);
      if (status === 403 || status === 404) setUnavailable(true);
      setError(t(status === 409 ? 'soldOutMessage' : status === 403 || status === 404 ? 'offerUnavailable' : 'tryAgain'));
    } finally {
      inFlight.current = false;
      setBusy(false);
      queryClient.invalidateQueries({ queryKey: employeeOffersUserKey(userId) });
    }
  };

  // Claiming again returns the same code, so it also reveals an existing coupon.
  const claim = () => run(async () => setCode(await claimOffer(ad.id)));
  const toggleSaved = () => run(async () => {
    await sendOfferAction(ad.id, saved ? 'unsave' : 'save');
    setSaved(!saved);
  });

  const claimLabel = soldOut ? t('soldOut') : ad.claimed ? t('showCoupon') : t('claim');
  const canClaim = c.coupon && !ad.redeemed && !code;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('close')} accessibilityRole="button" />
        <View style={[styles.sheet, { backgroundColor: isDark ? '#141416' : '#FFFFFF', paddingBottom: insets.bottom + rs(16) }]}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={toggleSaved}
              disabled={busy || unavailable}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityState={{ selected: saved, disabled: busy || unavailable }}
              accessibilityLabel={t(saved ? 'removeSaved' : 'save')}
            >
              <MaterialCommunityIcons name={saved ? 'bookmark' : 'bookmark-outline'} size={rs(22)} color={isDark ? '#C4B5FD' : AD_COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.iconButton} accessibilityRole="button" accessibilityLabel={t('close')}>
              <MaterialCommunityIcons name="close" size={rs(22)} color={theme.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.media}><AdMedia src={c.src} isVideo={c.isVideo} playing /></View>
            <AdLabels sponsored={c.sponsored} brand={c.brand} festival={c.festival} />
            <Text style={[styles.title, { color: theme.text }]}>{c.title}</Text>
            {c.description ? <Text style={[styles.body, { color: muted }]}>{c.description}</Text> : null}
            <Text style={[styles.body, { color: muted }]}>
              {t('validUntil', { date: new Date(ad.ends).toLocaleDateString(i18n.language || 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) })}
            </Text>
            {c.terms ? <Text style={[styles.terms, { color: muted }]}>{c.terms}</Text> : null}
            {code ? (
              <View style={styles.codeBox}>
                <Text style={styles.codeLabel}>{t('yourCoupon')}</Text>
                <Text style={styles.code} selectable>{code}</Text>
              </View>
            ) : null}
            {ad.redeemed ? <Text style={[styles.title, { color: theme.text }]}>{t('redeemed')}</Text> : null}
            {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
            {canClaim ? (
              <TouchableOpacity
                onPress={claim}
                disabled={busy || soldOut || unavailable}
                style={[styles.primary, (soldOut || unavailable) && styles.disabled]}
                accessibilityRole="button"
                accessibilityState={{ disabled: busy || soldOut || unavailable, busy }}
              >
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>{claimLabel}</Text>}
              </TouchableOpacity>
            ) : null}
            {route || isSafeAdUrl(c.url) ? (
              <TouchableOpacity
                onPress={() => { if (route) { onClose(); openAdDestination(navigation, route); return; } Linking.openURL(c.url).catch(() => setError(t('tryAgain'))); }}
                style={canClaim ? [styles.secondary, { borderColor: isDark ? '#C4B5FD' : AD_COLORS.primary }] : styles.primary}
                accessibilityRole="link"
              >
                <Text style={canClaim ? [styles.secondaryText, { color: isDark ? '#C4B5FD' : AD_COLORS.primary }] : styles.primaryText}>
                  {c.button || t('explore')}
                </Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { maxHeight: '88%', borderTopLeftRadius: rs(22), borderTopRightRadius: rs(22) },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: rs(8), paddingTop: rs(8) },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: rs(18), gap: rs(10) },
  media: { borderRadius: rs(14), overflow: 'hidden' },
  title: { fontSize: fs(18), fontWeight: '800', letterSpacing: -0.3 },
  body: { fontSize: fs(13.5), lineHeight: fs(20) },
  terms: { fontSize: fs(12), lineHeight: fs(18) },
  codeBox: { borderWidth: 1, borderStyle: 'dashed', borderColor: AD_COLORS.secondary, borderRadius: rs(12), padding: rs(14), alignItems: 'center', backgroundColor: '#F6F0FF' },
  codeLabel: { fontSize: fs(11.5), color: '#5B6070' },
  code: { fontSize: fs(19), fontWeight: '800', letterSpacing: 1.5, color: AD_COLORS.primary, marginTop: rs(4) },
  error: { color: '#DC2626', fontSize: fs(13) },
  primary: { minHeight: 48, borderRadius: rs(12), backgroundColor: AD_COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: fs(14.5), fontWeight: '700' },
  secondary: { minHeight: 48, borderRadius: rs(12), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: fs(14.5), fontWeight: '700' },
  disabled: { opacity: 0.45 },
});
