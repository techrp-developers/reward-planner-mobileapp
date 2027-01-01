import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { OFFERS_WEB_URL } from '../../config/apiConfig';
import { useAppTheme } from '../../theme/ThemeContext';
import { fs, rs } from '../../utils/responsive';
import { useAuth } from '../common/auth/context/AuthContext';
import { resolveWebViewComponent } from '../common/utils/resolveWebView';
import { AD_COLORS } from './AdCard';
import { isSafeAdUrl, openAdDestination, resolveRpLink } from './adNavigation';
import { offerErrorStatus } from './employeeOffersApi';
import { isOffersPage, OFFERS_READY_MESSAGE, READY_LISTENER_SCRIPT, sessionScript } from './offersBridge';
import { useEmployeeOffers } from './useEmployeeOffers';

const READY_TIMEOUT_MS = 20 * 1000;

/** Discover, Saved and My coupons, served by the first-party Offers page. */
export default function EmployeeOffersScreen({ route }: { route?: { params?: { marketId?: number; placement?: string } } } = {}) {
  const { user, accessToken, isAuthenticated } = useAuth();
  if (!isAuthenticated || !user || !accessToken) return null;
  const { marketId, placement } = route?.params ?? {};
  const market = marketId && Number.isSafeInteger(marketId) && marketId > 0
    ? `?market=${marketId}&placement=${encodeURIComponent(placement || "offers")}` : "";
  return <OffersPage key={user.user_id + market} market={market} />;
}

function OffersPage({ market }: { market: string }) {
  const navigation = useNavigation<any>();
  const { t } = useTranslation('ads');
  const { isDark, theme } = useAppTheme();
  const { accessToken } = useAuth();
  // Goes through the shared API client first, so an expired token is refreshed
  // before the page needs it and again on every poll while the page is open.
  const { query, denied, focused } = useEmployeeOffers('offers');
  const webView = useRef<any>(null);
  const canGoBack = useRef(false);
  const [WebView] = useState(resolveWebViewComponent);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const hasFeed = Boolean(query.data) && !denied;
  const showPage = focused && hasFeed && !failed && WebView !== null;

  // Also runs after a token refresh; the page reloads its feed for a new token.
  useEffect(() => {
    if (!showPage) { setReady(false); return; }
    if (ready) webView.current?.injectJavaScript(sessionScript(accessToken ?? ''));
  }, [ready, accessToken, showPage]);

  useEffect(() => {
    if (!showPage || ready) return;
    const timer = setTimeout(() => setFailed(true), READY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [showPage, ready, attempt]);

  const reload = () => {
    setReady(false);
    setFailed(false);
    canGoBack.current = false;
    setAttempt(value => value + 1);
    query.refetch();
  };

  const goBack = useCallback(() => {
    if (canGoBack.current) webView.current?.goBack();
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Dashboard');
    return true;
  }, [navigation]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => subscription.remove();
  }, [goBack]));

  const fail = () => { setReady(false); setFailed(true); };

  const allowNavigation = ({ url }: { url: string }) => {
    if (isOffersPage(url)) return true;
    const route = resolveRpLink(url);
    if (route) openAdDestination(navigation, route);
    else if (isSafeAdUrl(url)) Linking.openURL(url).catch(() => undefined);
    return false;
  };

  const status = offerErrorStatus(query.error);
  const problem = WebView === null
    ? t('updateRequired')
    : failed ? t('loadFailed')
      : !hasFeed && query.isError
        ? t(status === 401 ? 'sessionExpired' : status === 403 ? 'notEligible' : status === 404 ? 'notAvailable' : 'loadFailed')
        : '';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.background} />
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.iconButton} accessibilityRole="button" accessibilityLabel={t('back')}>
          <MaterialCommunityIcons name="chevron-left" size={rs(26)} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1} accessibilityRole="header">{market ? 'Flea Market' : t('offersTitle')}</Text>
        <TouchableOpacity onPress={reload} style={styles.iconButton} accessibilityRole="button" accessibilityLabel={t('reload')}>
          <MaterialCommunityIcons name="refresh" size={rs(21)} color={theme.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        {showPage ? (
          <WebView
            key={attempt}
            ref={webView}
            source={{ uri: OFFERS_WEB_URL + market }}
            style={styles.webView}
            // Everything reaches allowNavigation; the library opens links outside
            // the whitelist by itself, which would bypass that check.
            originWhitelist={['*']}
            onShouldStartLoadWithRequest={allowNavigation}
            setSupportMultipleWindows={false}
            injectedJavaScriptBeforeContentLoaded={READY_LISTENER_SCRIPT}
            onMessage={({ nativeEvent }: any) => {
              if (nativeEvent.data === OFFERS_READY_MESSAGE && isOffersPage(nativeEvent.url)) setReady(true);
            }}
            onLoadStart={() => setReady(false)}
            onNavigationStateChange={(state: any) => { canGoBack.current = Boolean(state?.canGoBack); }}
            onError={fail}
            onHttpError={({ nativeEvent }: any) => { if (isOffersPage(nativeEvent.url)) fail(); }}
            onRenderProcessGone={fail}
            onContentProcessDidTerminate={fail}
            incognito
            cacheEnabled={false}
            domStorageEnabled
            allowFileAccess={false}
            thirdPartyCookiesEnabled={false}
            mixedContentMode="never"
            allowsInlineMediaPlayback
          />
        ) : null}
        {problem ? (
          <View style={[styles.state, { backgroundColor: theme.background }]}>
            <MaterialCommunityIcons name="ticket-percent-outline" size={rs(44)} color={isDark ? '#C4B5FD' : AD_COLORS.primary} />
            <Text style={[styles.message, { color: theme.text }]} accessibilityRole="alert">{problem}</Text>
            {WebView !== null ? (
              <TouchableOpacity onPress={reload} style={styles.retry} accessibilityRole="button">
                <Text style={styles.retryText}>{t('retry')}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : !ready ? (
          <View style={[styles.state, { backgroundColor: theme.background }]}>
            <ActivityIndicator size="large" color={isDark ? '#C4B5FD' : AD_COLORS.primary} accessibilityLabel={t('loading')} />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rs(6), paddingVertical: rs(4) },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: fs(17), fontWeight: '800' },
  body: { flex: 1 },
  webView: { flex: 1 },
  state: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: rs(28), gap: rs(14) },
  message: { fontSize: fs(14.5), lineHeight: fs(21), textAlign: 'center' },
  retry: { backgroundColor: AD_COLORS.primary, borderRadius: rs(12), paddingHorizontal: rs(26), paddingVertical: rs(12) },
  retryText: { color: '#FFFFFF', fontSize: fs(14), fontWeight: '700' },
});
