import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TurboModuleRegistry,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import type { LabStackParamList } from '../navigation/types';
import {
  createLabWidgetToken,
  type LabWidgetTokenSession,
  normalizeLabApiError,
} from '../api/labApi';

type Props = NativeStackScreenProps<LabStackParamList, 'LabWidget'>;

interface WebViewNavState {
  canGoBack?: boolean;
  url?: string;
}

const INTERNAL_WEBVIEW_PROTOCOLS = new Set([
  'http:',
  'https:',
  'about:',
  'blob:',
  'data:',
]);

function resolveWebViewComponent(): React.ComponentType<any> | null {
  try {
    if (!TurboModuleRegistry.get('RNCWebViewModule')) {
      return null;
    }
    const mod = require('react-native-webview');
    return mod?.WebView || mod?.default || null;
  } catch {
    return null;
  }
}

export default function LabWidgetScreen({ navigation, route }: Props) {
  const webViewRef = useRef<any>(null);
  const requestIdRef = useRef(0);

  const [session, setSession] = useState<LabWidgetTokenSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [webLoading, setWebLoading] = useState(false);
  const [canGoBackInWebView, setCanGoBackInWebView] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const screenTitle = route.params?.title || 'Lab Tests & Diagnostics';
  const flags = route.params?.flags;
  const addressId = route.params?.addressId;
  const otpOnly = route.params?.otpOnly;
  const requirePreVerified = route.params?.requirePreVerified;

  const WebViewComponent = resolveWebViewComponent();

  const loadWidgetSession = useCallback(async () => {
    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;
    setLoading(true);
    setErrorMessage(null);
    setCanGoBackInWebView(false);

    try {
      const nextSession = await createLabWidgetToken({
        ...(flags && flags.length > 0 ? { flags } : {}),
        ...(addressId !== undefined ? { addressId } : {}),
        ...(otpOnly !== undefined ? { otpOnly } : {}),
        ...(requirePreVerified !== undefined ? { requirePreVerified } : {}),
      });
      if (requestIdRef.current !== reqId) return;
      setSession(nextSession);
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      const normalized = normalizeLabApiError(
        err,
        'Unable to connect to lab booking right now.',
      );
      setSession(null);
      setErrorMessage(normalized.message);
    } finally {
      if (requestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, [flags, addressId, otpOnly, requirePreVerified]);

  useEffect(() => {
    loadWidgetSession();
    return () => {
      requestIdRef.current += 1;
    };
  }, [loadWidgetSession]);

  const handleExit = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    const parentNav = (navigation as any).getParent?.();
    if (parentNav?.canGoBack?.()) {
      parentNav.goBack();
      return;
    }
    parentNav?.navigate?.('ExploreModule');
  }, [navigation]);

  const handleBackPress = useCallback(() => {
    if (canGoBackInWebView && webViewRef.current?.goBack) {
      webViewRef.current.goBack();
      return true;
    }
    handleExit();
    return true;
  }, [canGoBackInWebView, handleExit]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handleBackPress);
    return () => sub.remove();
  }, [handleBackPress]);

  const handleOpenExternalUrl = useCallback(async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      setErrorMessage('Could not open external link on this device.');
    }
  }, []);

  const handleShouldStartLoadWithRequest = useCallback(
    (request: { url?: string }) => {
      const targetUrl = String(request?.url || '').trim();
      if (!targetUrl) return false;

      try {
        const parsed = new URL(targetUrl);
        if (INTERNAL_WEBVIEW_PROTOCOLS.has(parsed.protocol)) {
          return true;
        }
        handleOpenExternalUrl(targetUrl);
        return false;
      } catch {
        if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
          handleOpenExternalUrl(targetUrl);
          return false;
        }
        return true;
      }
    },
    [handleOpenExternalUrl],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconBtn}
          onPress={handleBackPress}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialCommunityIcons name="chevron-left" size={24} color="#0F172A" />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {screenTitle}
        </Text>

        <View style={styles.headerActions}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.iconBtn}
            onPress={loadWidgetSession}
            accessibilityRole="button"
            accessibilityLabel="Reload lab widget"
          >
            <MaterialCommunityIcons name="refresh" size={19} color="#334155" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.iconBtn}
            onPress={handleExit}
            accessibilityRole="button"
            accessibilityLabel="Close lab widget"
          >
            <MaterialCommunityIcons name="close" size={19} color="#334155" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.body}>
        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#0F766E" />
            <Text style={styles.stateTitle}>Loading Lab Diagnostics</Text>
            <Text style={styles.stateSub}>Starting your secure LabStack session...</Text>
          </View>
        ) : errorMessage || !session?.launchUrl ? (
          <View style={styles.centerState}>
            <View style={styles.errorIconCircle}>
              <MaterialCommunityIcons name="cloud-alert" size={32} color="#B91C1C" />
            </View>
            <Text style={styles.stateTitle}>Unable to Open Lab View</Text>
            <Text style={styles.stateSub}>
              {errorMessage || 'Please check your connection and try again.'}
            </Text>

            <View style={styles.stateActions}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.primaryBtn}
                onPress={loadWidgetSession}
              >
                <Text style={styles.primaryBtnText}>Retry</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.secondaryBtn}
                onPress={handleExit}
              >
                <Text style={styles.secondaryBtnText}>Go Back</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : WebViewComponent ? (
          <View style={styles.webViewWrap}>
            <WebViewComponent
              ref={webViewRef}
              source={{ uri: session.launchUrl }}
              javaScriptEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              sharedCookiesEnabled
              geolocationEnabled
              allowsInlineMediaPlayback
              startInLoadingState
              allowsBackForwardNavigationGestures={Platform.OS === 'ios'}
              originWhitelist={[
                'http://*',
                'https://*',
                'about:*',
                'blob:*',
                'data:*',
                'tel:*',
                'mailto:*',
                'upi:*',
                'tez:*',
                'phonepe:*',
                'paytmmp:*',
              ]}
              onNavigationStateChange={(navState: WebViewNavState) => {
                setCanGoBackInWebView(Boolean(navState?.canGoBack));
              }}
              onLoadStart={() => setWebLoading(true)}
              onLoadEnd={() => setWebLoading(false)}
              onError={() => {
                setWebLoading(false);
                setErrorMessage('Failed to load the LabStack widget.');
              }}
              onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
              style={styles.webView}
            />
            {webLoading && (
              <View style={styles.loadingOverlay} pointerEvents="none">
                <ActivityIndicator size="small" color="#0F766E" />
              </View>
            )}
          </View>
        ) : (
          <View style={styles.centerState}>
            <View style={styles.fallbackIconCircle}>
              <MaterialCommunityIcons name="open-in-new" size={32} color="#0F766E" />
            </View>
            <Text style={styles.stateTitle}>Native App Rebuild Needed</Text>
            <Text style={styles.stateSub}>
              LabStack widget session is ready, but this build does not include the native WebView binary yet. Rebuild with `npm run android` or open in browser.
            </Text>

            <View style={styles.stateActions}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.primaryBtn}
                onPress={() => handleOpenExternalUrl(session.launchUrl)}
              >
                <Text style={styles.primaryBtnText}>Open in Browser</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.secondaryBtn}
                onPress={handleExit}
              >
                <Text style={styles.secondaryBtnText}>Go Back</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  body: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  webViewWrap: {
    flex: 1,
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  fallbackIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  stateTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
    textAlign: 'center',
  },
  stateSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 19,
  },
  stateActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 18,
  },
  primaryBtn: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  secondaryBtnText: {
    color: '#0F172A',
    fontSize: 13.5,
    fontWeight: '600',
  },
});
