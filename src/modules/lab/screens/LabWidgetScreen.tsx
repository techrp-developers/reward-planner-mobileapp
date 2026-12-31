import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  type LabWidgetType,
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

const WIDGET_READY_FALLBACK_MS = 11000;
const SPA_SPINNER_SAFETY_MS = 8000;

const WIDGET_COPY: Record<
  LabWidgetType,
  {
    defaultTitle: string;
    initStatusText: string;
    loadingStatusText: string;
    errorTitle: string;
    connectErrorFallback: string;
    loadErrorFallback: string;
    refreshAccessibilityLabel: string;
    closeAccessibilityLabel: string;
  }
> = {
  lab: {
    defaultTitle: 'Lab Tests & Diagnostics',
    initStatusText: 'Starting your secure LabStack session...',
    loadingStatusText: 'Loading tests, labs & packages...',
    errorTitle: 'Unable to Open Lab View',
    connectErrorFallback: 'Unable to connect to lab booking right now.',
    loadErrorFallback: 'Failed to load the LabStack widget.',
    refreshAccessibilityLabel: 'Reload lab widget',
    closeAccessibilityLabel: 'Close lab widget',
  },
  gym: {
    defaultTitle: 'Gym & Fitness',
    initStatusText: 'Starting your secure Gym session...',
    loadingStatusText: 'Loading gyms, plans & passes...',
    errorTitle: 'Unable to Open Gym View',
    connectErrorFallback: 'Unable to connect to gym booking right now.',
    loadErrorFallback: 'Failed to load the Gym widget.',
    refreshAccessibilityLabel: 'Reload gym widget',
    closeAccessibilityLabel: 'Close gym widget',
  },
};

/**
 * Injected before page scripts execute:
 * 1) Preconnects to image and font CDNs so TLS handshakes overlap chunk downloads.
 * 2) Passively inspects /api/widget/bootstrap once to warm homevar-main imagery (~1MB)
 *    without eagerly fetching inactive variant trees.
 * 3) Promotes below-the-fold lazy images to eager and notifies RN once real UI renders.
 */
const LABSTACK_BEFORE_LOAD_JS = `
(function() {
  if (window.__rpLabBeforeHooked) return true;
  window.__rpLabBeforeHooked = true;

  var readyPosted = false;
  var homeImagesWarmed = false;
  var warmedUrls = {};

  function postToNative(payload) {
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    } catch (e) {}
  }

  function injectPreconnects() {
    try {
      var head = document.head || document.documentElement;
      if (!head || document.getElementById('rp-lab-preconnects')) return;
      var marker = document.createElement('meta');
      marker.id = 'rp-lab-preconnects';
      head.appendChild(marker);
      var origins = [
        ['preconnect', 'https://storage.googleapis.com', true],
        ['preconnect', 'https://fonts.gstatic.com', true],
        ['dns-prefetch', 'https://fonts.googleapis.com', false],
        ['dns-prefetch', 'https://encrypted-tbn0.gstatic.com', false]
      ];
      for (var i = 0; i < origins.length; i++) {
        var link = document.createElement('link');
        link.rel = origins[i][0];
        link.href = origins[i][1];
        if (origins[i][2]) link.crossOrigin = 'anonymous';
        head.appendChild(link);
      }
    } catch (e) {}
  }

  function warmUrl(url) {
    if (!url || typeof url !== 'string' || warmedUrls[url]) return;
    if (url.indexOf('https://') !== 0 && url.indexOf('http://') !== 0) return;
    if (url.indexOf('du8ef2qvb6oy7.cloudfront.net') !== -1) return;
    warmedUrls[url] = true;
    try {
      var img = new Image();
      img.decoding = 'async';
      img.src = url;
    } catch (e) {}
  }

  function collectUrls(node, out) {
    if (!node) return;
    if (typeof node === 'string') {
      if (node.indexOf('https://') === 0 || node.indexOf('http://') === 0) {
        if (/\\.(webp|png|jpe?g|svg)(\\?|$)|widgetGallery|googleusercontent/i.test(node)) {
          out.push(node);
        }
      }
      return;
    }
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) collectUrls(node[i], out);
      return;
    }
    if (typeof node === 'object') {
      var keys = Object.keys(node);
      for (var j = 0; j < keys.length; j++) collectUrls(node[keys[j]], out);
    }
  }

  function promoteDomImages() {
    try {
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) {
        var img = imgs[i];
        if (img.getAttribute('loading') === 'lazy') {
          img.setAttribute('loading', 'eager');
          img.loading = 'eager';
        }
        if (!img.getAttribute('decoding')) {
          img.decoding = 'async';
        }
      }
    } catch (e) {}
  }

  function checkReady() {
    if (readyPosted) return true;
    try {
      var body = document.body;
      if (!body) return false;
      var textLen = (body.innerText || '').trim().length;
      var interactiveCount = document.querySelectorAll('header, nav, input, button').length;
      if (textLen > 40 || interactiveCount >= 4) {
        readyPosted = true;
        postToNative({ type: 'LAB_WIDGET_READY', href: String(location.href || '') });
        promoteDomImages();
        return true;
      }
    } catch (e) {}
    return false;
  }

  function startObserver() {
    try {
      if (checkReady()) return;
      var obs = new MutationObserver(function(mutations) {
        var hasNewImg = false;
        for (var m = 0; m < mutations.length && !hasNewImg; m++) {
          var added = mutations[m].addedNodes;
          for (var a = 0; a < added.length; a++) {
            var n = added[a];
            if (n && n.nodeType === 1 && (n.tagName === 'IMG' || (n.querySelector && n.querySelector('img')))) {
              hasNewImg = true;
              break;
            }
          }
        }
        if (hasNewImg) promoteDomImages();
        if (checkReady()) {
          setTimeout(promoteDomImages, 300);
          setTimeout(promoteDomImages, 1200);
        }
      });
      obs.observe(document.documentElement || document, { childList: true, subtree: true });
    } catch (e) {}
  }

  try {
    var origFetch = window.fetch;
    if (typeof origFetch === 'function') {
      window.fetch = function() {
        var args = arguments;
        var reqUrl = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
        var p = origFetch.apply(this, args);
        if (!homeImagesWarmed && String(reqUrl).indexOf('/api/widget/bootstrap') !== -1) {
          p.then(function(res) {
            if (!res || !res.ok || homeImagesWarmed) return;
            homeImagesWarmed = true;
            res.clone().json().then(function(data) {
              var homeCfg = data && data.config && data.config.home;
              var variants = homeCfg && homeCfg.variants;
              if (!Array.isArray(variants) || variants.length === 0) return;
              var defId = homeCfg.defaultVariant || 'homevar-main';
              var targetVar = variants.find(function(v) { return v && v.id === defId; }) || variants[0];
              var urls = [];
              collectUrls(targetVar, urls);
              setTimeout(function() {
                promoteDomImages();
                for (var i = 0; i < urls.length && i < 35; i++) warmUrl(urls[i]);
              }, 120);
            }).catch(function() {});
          }).catch(function() {});
        }
        return p;
      };
    }
  } catch (e) {}

  injectPreconnects();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      injectPreconnects();
      startObserver();
      promoteDomImages();
    });
  } else {
    startObserver();
    promoteDomImages();
  }
  window.addEventListener('load', function() {
    promoteDomImages();
    checkReady();
  });
})();
true;
`;

const LABSTACK_AFTER_LOAD_JS = `
(function() {
  try {
    var imgs = document.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].getAttribute('loading') === 'lazy') {
        imgs[i].setAttribute('loading', 'eager');
        imgs[i].loading = 'eager';
      }
      imgs[i].decoding = 'async';
    }
    var body = document.body;
    if (body && ((body.innerText || '').trim().length > 40 || document.querySelectorAll('header, nav, input, button').length >= 4)) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'LAB_WIDGET_READY', href: String(location.href || '') }));
      }
    }
  } catch (e) {}
})();
true;
`;

function getUrlOrigin(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).origin;
  } catch {
    return null;
  }
}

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

function LabHomeSkeleton({ statusText }: { statusText: string }) {
  return (
    <View style={styles.skeletonContainer} pointerEvents="none">
      <View style={styles.skeletonTopBar}>
        <View style={styles.skeletonStatusPill}>
          <ActivityIndicator size="small" color="#0F766E" />
          <Text style={styles.skeletonStatusText}>{statusText}</Text>
        </View>
      </View>

      <View style={styles.skeletonSearchBar} />
      <View style={styles.skeletonHeading} />

      <View style={styles.skeletonGrid}>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <View key={idx} style={styles.skeletonCard}>
            <View style={styles.skeletonCardIcon} />
            <View style={styles.skeletonCardLineLong} />
            <View style={styles.skeletonCardLineShort} />
          </View>
        ))}
      </View>

      <View style={styles.skeletonBanner} />
    </View>
  );
}

export default function LabWidgetScreen({ navigation, route }: Props) {
  const webViewRef = useRef<any>(null);
  const requestIdRef = useRef(0);
  const initialDocumentLoadedRef = useRef(false);
  const authRecoveryUsedRef = useRef(false);
  const webLoadingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readyFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [session, setSession] = useState<LabWidgetTokenSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [webLoading, setWebLoading] = useState(false);
  const [widgetReady, setWidgetReady] = useState(false);
  const [canGoBackInWebView, setCanGoBackInWebView] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const widgetType = route.params?.widgetType;
  const configId = route.params?.configId;
  const widgetCopy = WIDGET_COPY[widgetType === 'gym' ? 'gym' : 'lab'];
  const screenTitle = route.params?.title || widgetCopy.defaultTitle;
  const flags = route.params?.flags;
  const addressId = route.params?.addressId;
  const otpOnly = route.params?.otpOnly;
  const requirePreVerified = route.params?.requirePreVerified;

  const WebViewComponent = resolveWebViewComponent();
  const widgetOrigin = useMemo(
    () => getUrlOrigin(session?.baseUrl || session?.launchUrl),
    [session?.baseUrl, session?.launchUrl],
  );

  const clearTimers = useCallback(() => {
    if (webLoadingTimerRef.current) {
      clearTimeout(webLoadingTimerRef.current);
      webLoadingTimerRef.current = null;
    }
    if (readyFallbackTimerRef.current) {
      clearTimeout(readyFallbackTimerRef.current);
      readyFallbackTimerRef.current = null;
    }
  }, []);

  const beginWebLoading = useCallback(() => {
    setWebLoading(true);
    if (webLoadingTimerRef.current) clearTimeout(webLoadingTimerRef.current);
    webLoadingTimerRef.current = setTimeout(() => {
      setWebLoading(false);
      webLoadingTimerRef.current = null;
    }, SPA_SPINNER_SAFETY_MS);
  }, []);

  const finishWebLoading = useCallback(() => {
    if (webLoadingTimerRef.current) {
      clearTimeout(webLoadingTimerRef.current);
      webLoadingTimerRef.current = null;
    }
    setWebLoading(false);
  }, []);

  const scheduleReadyFallback = useCallback(() => {
    if (readyFallbackTimerRef.current) clearTimeout(readyFallbackTimerRef.current);
    readyFallbackTimerRef.current = setTimeout(() => {
      setWidgetReady(true);
      finishWebLoading();
      readyFallbackTimerRef.current = null;
    }, WIDGET_READY_FALLBACK_MS);
  }, [finishWebLoading]);

  const loadWidgetSession = useCallback(
    async (forceRefresh = false) => {
      const reqId = requestIdRef.current + 1;
      requestIdRef.current = reqId;
      clearTimers();
      initialDocumentLoadedRef.current = false;
      if (forceRefresh) {
        authRecoveryUsedRef.current = false;
      }

      setLoading(true);
      setWidgetReady(false);
      setWebLoading(false);
      setErrorMessage(null);
      setCanGoBackInWebView(false);

      try {
        const nextSession = await createLabWidgetToken(
          {
            ...(widgetType ? { widgetType } : {}),
            ...(configId !== undefined ? { configId } : {}),
            ...(flags && flags.length > 0 ? { flags } : {}),
            ...(addressId !== undefined ? { addressId } : {}),
            ...(otpOnly !== undefined ? { otpOnly } : {}),
            ...(requirePreVerified !== undefined ? { requirePreVerified } : {}),
          },
          { forceRefresh },
        );
        if (requestIdRef.current !== reqId) return;
        setSession(nextSession);
        scheduleReadyFallback();
      } catch (err) {
        if (requestIdRef.current !== reqId) return;
        const normalized = normalizeLabApiError(
          err,
          widgetCopy.connectErrorFallback,
        );
        setSession(null);
        setErrorMessage(normalized.message);
      } finally {
        if (requestIdRef.current === reqId) {
          setLoading(false);
        }
      }
    },
    [
      widgetType,
      configId,
      widgetCopy.connectErrorFallback,
      flags,
      addressId,
      otpOnly,
      requirePreVerified,
      clearTimers,
      scheduleReadyFallback,
    ],
  );

  useEffect(() => {
    loadWidgetSession(false);
    return () => {
      requestIdRef.current += 1;
      clearTimers();
    };
  }, [loadWidgetSession, clearTimers]);

  const handleHeaderRefresh = useCallback(() => {
    if (session?.launchUrl && !errorMessage && widgetReady && webViewRef.current?.reload) {
      beginWebLoading();
      webViewRef.current.reload();
      return;
    }
    loadWidgetSession(true);
  }, [session?.launchUrl, errorMessage, widgetReady, beginWebLoading, loadWidgetSession]);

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

  const handleLoadStart = useCallback(
    (event: { nativeEvent?: { url?: string } }) => {
      const targetUrl = event?.nativeEvent?.url;
      const targetOrigin = getUrlOrigin(targetUrl);

      // Android WebView fires doUpdateVisitedHistory -> onLoadStart for SPA replaceState/pushState
      // (such as /launch/<token> -> /launch and tab navigation) without ever firing onLoadEnd.
      if (
        initialDocumentLoadedRef.current &&
        widgetOrigin &&
        targetOrigin === widgetOrigin &&
        targetUrl !== session?.launchUrl
      ) {
        return;
      }
      beginWebLoading();
    },
    [widgetOrigin, session?.launchUrl, beginWebLoading],
  );

  const handleLoadEnd = useCallback(() => {
    initialDocumentLoadedRef.current = true;
    finishWebLoading();
  }, [finishWebLoading]);

  const handleLoadProgress = useCallback(
    (event: { nativeEvent?: { progress?: number } }) => {
      const progress = Number(event?.nativeEvent?.progress ?? 0);
      if (progress >= 0.92) {
        initialDocumentLoadedRef.current = true;
        finishWebLoading();
      }
    },
    [finishWebLoading],
  );

  const handleWebViewMessage = useCallback(
    (event: { nativeEvent?: { data?: string } }) => {
      const raw = event?.nativeEvent?.data;
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.type === 'LAB_WIDGET_READY') {
          if (readyFallbackTimerRef.current) {
            clearTimeout(readyFallbackTimerRef.current);
            readyFallbackTimerRef.current = null;
          }
          setWidgetReady(true);
          finishWebLoading();
        }
      } catch {
        // Ignore messages originating from inside the third-party widget itself.
      }
    },
    [finishWebLoading],
  );

  const handleHttpError = useCallback(
    (event: { nativeEvent?: { statusCode?: number; url?: string } }) => {
      const statusCode = Number(event?.nativeEvent?.statusCode ?? 0);
      const url = event?.nativeEvent?.url;
      if (
        statusCode >= 400 &&
        url &&
        session?.launchUrl &&
        url === session.launchUrl &&
        !authRecoveryUsedRef.current
      ) {
        authRecoveryUsedRef.current = true;
        loadWidgetSession(true);
      }
    },
    [session?.launchUrl, loadWidgetSession],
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
            onPress={handleHeaderRefresh}
            accessibilityRole="button"
            accessibilityLabel={widgetCopy.refreshAccessibilityLabel}
          >
            <MaterialCommunityIcons name="refresh" size={19} color="#334155" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.iconBtn}
            onPress={handleExit}
            accessibilityRole="button"
            accessibilityLabel={widgetCopy.closeAccessibilityLabel}
          >
            <MaterialCommunityIcons name="close" size={19} color="#334155" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.body}>
        {loading ? (
          <LabHomeSkeleton statusText={widgetCopy.initStatusText} />
        ) : errorMessage || !session?.launchUrl ? (
          <View style={styles.centerState}>
            <View style={styles.errorIconCircle}>
              <MaterialCommunityIcons name="cloud-alert" size={32} color="#B91C1C" />
            </View>
            <Text style={styles.stateTitle}>{widgetCopy.errorTitle}</Text>
            <Text style={styles.stateSub}>
              {errorMessage || 'Please check your connection and try again.'}
            </Text>

            <View style={styles.stateActions}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.primaryBtn}
                onPress={() => loadWidgetSession(true)}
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
              cacheEnabled
              cacheMode="LOAD_DEFAULT"
              mixedContentMode="compatibility"
              setSupportMultipleWindows={false}
              geolocationEnabled
              allowsInlineMediaPlayback
              allowsBackForwardNavigationGestures={Platform.OS === 'ios'}
              injectedJavaScriptBeforeContentLoaded={LABSTACK_BEFORE_LOAD_JS}
              injectedJavaScript={LABSTACK_AFTER_LOAD_JS}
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
              onLoadStart={handleLoadStart}
              onLoadProgress={handleLoadProgress}
              onLoadEnd={handleLoadEnd}
              onMessage={handleWebViewMessage}
              onHttpError={handleHttpError}
              onRenderProcessGone={() => {
                finishWebLoading();
                loadWidgetSession(true);
              }}
              onError={() => {
                finishWebLoading();
                setWidgetReady(true);
                setErrorMessage(widgetCopy.loadErrorFallback);
              }}
              onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
              style={styles.webView}
            />
            {!widgetReady && (
              <LabHomeSkeleton statusText={widgetCopy.loadingStatusText} />
            )}
            {widgetReady && webLoading && (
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
  skeletonContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  skeletonTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 14,
  },
  skeletonStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  skeletonStatusText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F766E',
  },
  skeletonSearchBar: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#F1F5F9',
    marginBottom: 20,
  },
  skeletonHeading: {
    width: 150,
    height: 20,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    marginBottom: 14,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  skeletonCard: {
    width: '48%',
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 4,
  },
  skeletonCardIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#E0E7FF',
    marginBottom: 12,
  },
  skeletonCardLineLong: {
    width: '78%',
    height: 14,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    marginBottom: 8,
  },
  skeletonCardLineShort: {
    width: '55%',
    height: 11,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  skeletonBanner: {
    marginTop: 14,
    height: 132,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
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
