import { useTranslation } from 'react-i18next';
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Alert,
  Platform,
  StatusBar,
} from "react-native";
import FastImage from "@d11/react-native-fast-image";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../bottombar/BottomTabsInsetContext';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAppTheme } from "../../../theme/ThemeContext";

import AddressHeader from '../../ecommerce/components/ItemCardAddress/AddressHeader';
import {
  deleteNotification,
  getNotificationBadgeByCategory,
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  NOTIFICATION_PAGE_SIZE,
  reportNotificationOpened,
  INBOX_TABS,
  type InboxCategory,
  type InboxTab,
  type NotificationItem,
} from "./NotificationAPI";
import { queryClient } from "../../../query/queryClient";
import { resolveNotificationTarget } from "../../common/notifications/notificationRouting";
import { getNotificationImage, parsePushData } from "../../common/notifications/pushPayload";
import { subscribeNotificationsChanged } from "../../common/notifications/notificationEvents";
import { openConversationIfOwned } from "../../common/notifications/chatNotificationTarget";

type Nav = NativeStackNavigationProp<any>;

// Keeps the navbar bell in step with changes made on this screen.
const refreshBellBadge = () =>
  queryClient.invalidateQueries({ queryKey: ["notification", "badge"] });

const mergeById = (current: NotificationItem[], next: NotificationItem[]) => {
  const seen = new Set(current.map(item => item.notification_id));
  return [...current, ...next.filter(item => !seen.has(item.notification_id))];
};

const ICON_MAP: Record<string, string> = {
  "shopping-bag": "shopping-outline",
  "map-pin": "map-marker-outline",
  support: "lifebuoy",
  wallet: "wallet-outline",
  target: "target",
  "x-circle": "close-circle-outline",
  clock: "clock-outline",
  briefcase: "briefcase-outline",
  "file-check": "file-check-outline",
};

function getIconName(icon?: string | null, module?: string) {
  if (icon && ICON_MAP[icon]) return ICON_MAP[icon];
  if (module === "ecommerce") return "shopping-outline";
  if (module === "service") return "briefcase-outline";
  if (module === "wallet") return "wallet-outline";
  if (module === "fitness") return "target";
  if (module === "bbps") return "receipt-text-outline";
  return "bell-outline";
}

function getModuleMeta(module?: string, highPriority = false) {
  const labels: Record<string, string> = {
    ecommerce: "Order", service: "Service", wallet: "Wallet",
    fitness: "Fitness", bbps: "Payment",
  };
  return { label: highPriority ? "Urgent" : labels[module || ""] || "Update" };
}

function formatNotificationTime(value: string) {
  const normalized = value?.includes("T") ? value : value?.replace(" ", "T");
  const date = new Date(normalized);
  const time = date.getTime();

  if (!Number.isFinite(time)) return value;

  const diffMs = Date.now() - time;
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < minute) return "Just now";
  if (diffMs < hour) return `${Math.floor(diffMs / minute)}m ago`;
  if (diffMs < day) return `${Math.floor(diffMs / hour)}h ago`;
  if (diffMs < 2 * day) return "Yesterday";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

const TAB_LABEL_KEYS: Record<InboxTab, string> = {
  all: "notifications:tabAll",
  offers: "notifications:tabOffers",
  orders: "notifications:tabOrders",
  rewards: "notifications:tabRewards",
  activity: "notifications:tabActivity",
};
const TAB_FALLBACK_LABELS: Record<InboxTab, string> = {
  all: "All", offers: "Offers", orders: "Orders & Services", rewards: "Rewards", activity: "Activity",
};
// What tapping a card opens, by tab; shown only when the card has a destination.
const CTA_KEYS: Record<InboxCategory, [string, string]> = {
  offers: ["notifications:ctaOffers", "Explore offer"],
  orders: ["notifications:ctaOrders", "View details"],
  rewards: ["notifications:ctaRewards", "View rewards"],
  activity: ["notifications:ctaActivity", "Open"],
};
const EMPTY_KEYS: Record<InboxTab, [string, string]> = {
  all: ["notifications:emptyAll", "Important order, wallet, and service updates will appear here."],
  offers: ["notifications:emptyOffers", "No offers right now. Offers you have opted in to will appear here."],
  orders: ["notifications:emptyOrders", "Order, payment and service updates will appear here."],
  rewards: ["notifications:emptyRewards", "RP Coins and achievements you earn will appear here."],
  activity: ["notifications:emptyActivity", "Reminders, messages and account updates will appear here."],
};

function isUnread(item: NotificationItem) {
  return item.is_read === false || Number(item.is_read) === 0;
}

function Notification() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const tabBarInset = useBottomTabsInset();
  const { isDark, theme } = useAppTheme();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [badgeCount, setBadgeCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failedArtwork, setFailedArtwork] = useState<Record<string, true>>({});
  // Notification Center tab; the ref lets stable callbacks read the current tab.
  const [tab, setTab] = useState<InboxTab>("all");
  const tabRef = useRef<InboxTab>("all");
  const [tabUnread, setTabUnread] = useState<Partial<Record<InboxCategory, number>>>({});
  const navigatedFromInbox = useRef(false);
  // Only the latest list request may write state, so a slow older response
  // cannot overwrite newer data (e.g. focus reload racing a push refresh).
  const requestIdRef = useRef(0);
  const themed = useMemo(
    () =>
      StyleSheet.create({
        screen: { backgroundColor: isDark ? "#09090B" : "#FAFAFA" },
        card: {
          backgroundColor: isDark ? "#18181B" : "#FFFFFF",
          borderColor: isDark ? "rgba(255,255,255,0.24)" : "#E5E5E5",
        },
        unreadCard: {
          backgroundColor: isDark ? "#222222" : "#FFFFFF",
          borderColor: isDark ? "#FFFFFF" : "#A3A3A3",
        },
        text: { color: theme.text },
        mutedText: { color: theme.secondaryText },
        softButton: { backgroundColor: isDark ? "#292929" : "#F0F0F0" },
        disabledButton: { backgroundColor: isDark ? "#202024" : "#E5E5E5" },
        emptyIcon: { backgroundColor: isDark ? "#292929" : "#F5F5F5" },
        actionText: { color: isDark ? "#FFFFFF" : "#292929" },
        disabledText: { color: isDark ? "#71717A" : "#A3A3A3" },
      }),
    [isDark, theme.secondaryText, theme.text],
  );

  const loadNotifications = useCallback(async (refresh = false) => {
    const category = tabRef.current;
    const requestId = ++requestIdRef.current;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [notificationsRes, badgeRes] = await Promise.all([
        getMyNotifications({ category }),
        getNotificationBadgeByCategory(),
      ]);
      if (requestId !== requestIdRef.current) return;
      const page = notificationsRes.success ? notificationsRes.data : [];
      // An older backend ignores ?category and has no inbox_category: show all.
      const fetched = page.filter(item => category === "all" || !item.inbox_category || item.inbox_category === category);

      setNotifications(fetched);
      setHasMore(page.length >= NOTIFICATION_PAGE_SIZE);
      setBadgeCount(
        badgeRes.success ? badgeRes.count : fetched.filter(isUnread).length
      );
      setTabUnread(badgeRes.byCategory || {});
    } catch (err: any) {
      if (requestId !== requestIdRef.current) return;
      setError(err?.message || "Failed to load notifications");
      setNotifications([]);
      setHasMore(false);
      setBadgeCount(0);
      setTabUnread({});
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const loadMoreNotifications = useCallback(async () => {
    const lastId = notifications[notifications.length - 1]?.notification_id;
    if (!hasMore || loadingMore || loading || refreshing || !lastId) return;

    const requestId = requestIdRef.current;
    setLoadingMore(true);
    try {
      const res = await getMyNotifications({ beforeId: lastId, category: tabRef.current });
      if (requestId !== requestIdRef.current) return;
      const page = res.success ? res.data : [];
      const merged = mergeById(notifications, page);
      setNotifications(merged);
      // Older backends ignore before_id and resend page one; stop when nothing new arrives.
      setHasMore(page.length >= NOTIFICATION_PAGE_SIZE && merged.length > notifications.length);
    } catch {
      // Keep what is already shown; the next scroll to the end retries.
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loading, loadingMore, notifications, refreshing]);

  const selectTab = useCallback((next: InboxTab) => {
    if (next === tabRef.current) return;
    tabRef.current = next;
    setTab(next);
    setHasMore(false);
    // Refresh mode keeps the tabs and current cards visible until the new
    // tab's page arrives; requestIdRef discards any slower older response.
    loadNotifications(true);
  }, [loadNotifications]);

  const decrementTabUnread = (item: NotificationItem) => {
    const category = item.inbox_category;
    if (!category) return;
    setTabUnread(prev => ({ ...prev, [category]: Math.max(0, (prev[category] || 0) - 1) }));
  };

  useFocusEffect(
    useCallback(() => {
      navigatedFromInbox.current = false;
      loadNotifications();
      // A push received while this screen is open should appear without a manual refresh.
      return subscribeNotificationsChanged(() => loadNotifications(true));
    }, [loadNotifications])
  );

  const handleNotificationPress = (item: NotificationItem) => {
    if (navigatedFromInbox.current) return;
    const target = resolveNotificationTarget({ ...parsePushData(item), metadata: item.metadata });
    if (target.route !== "Notification") navigatedFromInbox.current = true;

    reportNotificationOpened(item.notification_id, {
      app_state: "inbox",
      outcome: target.isFallback ? "fallback" : "opened_target",
      destination_type: target.destinationType,
    }).catch(() => undefined);

    if (isUnread(item)) {
      setNotifications(prev =>
        prev.map(notification =>
          notification.notification_id === item.notification_id
            ? { ...notification, is_read: 1 }
            : notification
        )
      );
      setBadgeCount(prev => Math.max(0, prev - 1));
      decrementTabUnread(item);
      markNotificationAsRead(item.notification_id)
        .then(refreshBellBadge)
        .catch(() => loadNotifications(true));
    }

    // Unknown destinations resolve to this inbox, so there is nowhere to go.
    const route: string = target.route;
    if (route !== "Notification") navigation.navigate(route, target.params);
    if (target.conversationId) {
      openConversationIfOwned(target.conversationId, (next, params) =>
        navigation.navigate(next, params),
      ).catch(() => undefined);
    }
  };

  const handleMarkAllRead = async () => {
    if (badgeCount <= 0) return;

    const previousNotifications = notifications;
    const previousBadgeCount = badgeCount;
    const previousTabUnread = tabUnread;

    setNotifications(prev =>
      prev.map(notification => ({ ...notification, is_read: 1 }))
    );
    setBadgeCount(0);
    setTabUnread({});

    try {
      await markAllNotificationsAsRead();
      refreshBellBadge();
    } catch {
      setNotifications(previousNotifications);
      setBadgeCount(previousBadgeCount);
      setTabUnread(previousTabUnread);
    }
  };

  const handleDeleteNotification = (item: NotificationItem) => {
    Alert.alert(
      "Delete notification",
      "Remove this notification from your list?",
      [
        { text: translateUi('common:cancel'), style: "cancel" },
        {
          text: translateUi('common:delete'),
          style: "destructive",
          onPress: async () => {
            const previousNotifications = notifications;
            const previousBadgeCount = badgeCount;

            setNotifications(prev =>
              prev.filter(
                notification =>
                  notification.notification_id !== item.notification_id
              )
            );
            if (isUnread(item)) {
              setBadgeCount(prev => Math.max(0, prev - 1));
              decrementTabUnread(item);
            }

            try {
              await deleteNotification(item.notification_id);
              if (isUnread(item)) refreshBellBadge();
            } catch {
              setNotifications(previousNotifications);
              setBadgeCount(previousBadgeCount);
            }
          },
        },
      ]
    );
  };

  // Read aloud as separate sentences; trailing punctuation is dropped so
  // "Order paid." does not become "Order paid..".
  const cardLabel = (item: NotificationItem, unread: boolean) =>
    [unread ? translateUi("notifications:unread", "Unread") : null, item.title, item.message, formatNotificationTime(item.created_at)]
      .map(part => String(part || "").trim().replace(/[.!?।]+$/u, ""))
      .filter(Boolean)
      .join(". ");

  const renderNotification = ({ item }: { item: NotificationItem }) => {
    const unread = isUnread(item);
    const target = resolveNotificationTarget({ ...parsePushData(item), metadata: item.metadata });
    const cta = item.inbox_category && target.route !== "Notification" ? CTA_KEYS[item.inbox_category] : null;
    const artwork = Platform.OS === "android" ? getNotificationImage(item) : null;
    if (artwork && !failedArtwork[artwork]) {
      return (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={cardLabel(item, unread)}
          accessibilityHint={translateUi("notifications:cardHint", "Opens the update. Long press to delete.")}
          activeOpacity={0.85}
          style={[styles.card, themed.card, unread && themed.unreadCard, styles.artworkCard]}
          onPress={() => handleNotificationPress(item)}
          onLongPress={() => handleDeleteNotification(item)}
        >
          <FastImage
            testID="notification-artwork"
            source={{ uri: artwork, cache: FastImage.cacheControl.web }}
            resizeMode={FastImage.resizeMode.contain}
            style={[styles.artwork, { backgroundColor: theme.card }]}
            onError={() => setFailedArtwork(current => ({ ...current, [artwork]: true }))}
          />
          <View style={styles.artworkContent}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, themed.text]}>{item.title}</Text>
              {unread ? <View style={[styles.unreadDot, { backgroundColor: isDark ? "#FFFFFF" : "#292929" }]} testID="notification-unread" /> : null}
            </View>
            <Text style={[styles.message, themed.mutedText]}>{item.message}</Text>
            <Text style={[styles.time, themed.mutedText, styles.artworkTime]}>{formatNotificationTime(item.created_at)}</Text>
            {cta ? <Text style={[styles.ctaText, themed.actionText]}>{translateUi(cta[0], cta[1])}</Text> : null}
          </View>
        </TouchableOpacity>
      );
    }

    const highPriority = item.priority === "high";
    const meta = getModuleMeta(item.module, highPriority);
    const metaBackground = isDark ? "#292929" : "#F5F5F5";
    const metaBorder = isDark ? "#404040" : "#E5E5E5";

    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={cardLabel(item, unread)}
        accessibilityHint={translateUi("notifications:cardHint", "Opens the update. Long press to delete.")}
        activeOpacity={0.85}
        style={[
          styles.card,
          themed.card,
          unread && styles.cardUnread,
          unread && themed.unreadCard,
        ]}
        onPress={() => handleNotificationPress(item)}
        onLongPress={() => handleDeleteNotification(item)}
      >
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: metaBackground, borderColor: metaBorder },
          ]}
        >
          <MaterialCommunityIcons
            name={getIconName(item.icon, item.module)}
            size={21}
            color={isDark ? "#F5F5F5" : "#292929"}
          />
        </View>

        <View style={styles.contentWrap}>
          <View style={styles.metaRow}>
            <View style={[styles.modulePill, { backgroundColor: metaBackground }]}>
              <Text style={[styles.moduleText, { color: isDark ? "#F5F5F5" : "#292929" }]}>
                {meta.label}
              </Text>
            </View>
            <Text style={[styles.time, themed.mutedText]}>{formatNotificationTime(item.created_at)}</Text>
          </View>
          <View style={styles.titleRow}>
            <Text style={[styles.title, themed.text]} numberOfLines={1}>
              {item.title}
            </Text>
          </View>
          <Text style={[styles.message, themed.mutedText]} numberOfLines={2}>
            {item.message}
          </Text>
          {cta ? (
            <Text style={[styles.ctaText, themed.actionText]} testID="notification-cta">
              {translateUi(cta[0], cta[1])}
            </Text>
          ) : null}
        </View>

        <View style={styles.cardAction}>
          {unread ? <View style={styles.unreadDot} /> : null}
          {item.action_url ? (
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={isDark ? "#A3A3A3" : "#737373"}
            />
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.safe, themed.screen]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={isDark ? '#202020' : '#F1F1F1'} />
      <AddressHeader title={translateUi('common:notifications')} onBack={() => navigation.goBack()} />
      <View style={styles.toolbar}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => navigation.navigate("NotificationSettings")}
          style={[styles.preferencesButton, themed.card]}
        >
          <MaterialCommunityIcons name="cog-outline" size={18} color={isDark ? '#FFFFFF' : '#292929'} />
          <Text style={[styles.markAllText, themed.text]}>Preferences</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: badgeCount <= 0 || loading }}
          disabled={badgeCount <= 0 || loading}
          onPress={handleMarkAllRead}
          style={[styles.markAllButton, themed.softButton, (badgeCount <= 0 || loading) && themed.disabledButton]}
        >
          <MaterialCommunityIcons name="check-all" size={18} color={isDark ? '#FFFFFF' : '#292929'} />
          <Text style={[styles.markAllText, themed.actionText, (badgeCount <= 0 || loading) && themed.disabledText]}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={isDark ? "#FFFFFF" : "#292929"} />
          <Text style={[styles.loadingText, themed.mutedText]}>Loading notifications...</Text>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={42} color="#DC2626" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadNotifications()}>
            <Text style={styles.retryText}>{translateUi('common:tryAgain')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => String(item.notification_id)}
          renderItem={renderNotification}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 24 + Math.max(insets.bottom, tabBarInset) }]}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMoreNotifications}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footerLoader} color="#292929" />
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadNotifications(true)}
              tintColor={isDark ? "#E5E5E5" : "#292929"}
              colors={[isDark ? "#E5E5E5" : "#292929"]}
            />
          }
<<<<<<< HEAD
          ListHeaderComponent={
            <View>
              <LinearGradient
                colors={isDark
                  ? ["#18181B", "#27233A", "#4338CA"]
                  : ["#2F225F", "#6D5AE6", "#8B5CF6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.summaryCard}
              >
                <View style={styles.summaryIcon}>
                  <MaterialCommunityIcons
                    name={badgeCount > 0 ? "bell-ring-outline" : "bell-check-outline"}
                    size={23}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.summaryCopy}>
                  <Text style={styles.summaryKicker}>NOTIFICATION CENTER</Text>
                  <Text style={styles.summaryText}>
                    {badgeCount > 0
                      ? `${badgeCount} new notification${badgeCount > 1 ? "s" : ""}`
                      : "You are all caught up"}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={translateUi('common:notificationSettings')}
                  activeOpacity={0.78}
                  style={[styles.summaryIcon, styles.settingsButton]}
                  onPress={() => navigation.navigate("NotificationSettings")}
                >
                  <MaterialCommunityIcons name="cog-outline" size={21} color="#FFFFFF" />
                </TouchableOpacity>
              </LinearGradient>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabRow}
                accessibilityRole="tablist"
              >
                {INBOX_TABS.map(option => {
                  const selected = option === tab;
                  const unreadInTab = option === "all" ? badgeCount : tabUnread[option] || 0;
                  const label = translateUi(TAB_LABEL_KEYS[option], TAB_FALLBACK_LABELS[option]);
                  return (
                    <TouchableOpacity
                      key={option}
                      testID={`notification-tab-${option}`}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      accessibilityLabel={unreadInTab ? `${label}, ${unreadInTab} ${translateUi("notifications:unread", "Unread").toLowerCase()}` : label}
                      activeOpacity={0.8}
                      style={[styles.tabChip, themed.softButton, selected && styles.tabChipSelected]}
                      onPress={() => selectTab(option)}
                    >
                      <Text style={[styles.tabText, themed.actionText, selected && styles.tabTextSelected]}>{label}</Text>
                      {unreadInTab > 0 ? (
                        <View style={[styles.tabCount, selected && styles.tabCountSelected]}>
                          <Text style={[styles.tabCountText, selected && styles.tabCountTextSelected]}>
                            {unreadInTab > 99 ? "99+" : unreadInTab}
                          </Text>
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              {notifications.length > 0 ? (
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, themed.mutedText]}>Recent updates</Text>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    disabled={badgeCount <= 0}
                    style={[
                      styles.markAllButton,
                      themed.softButton,
                      badgeCount <= 0 && styles.markAllButtonDisabled,
                      badgeCount <= 0 && themed.disabledButton,
                    ]}
                    onPress={handleMarkAllRead}
                  >
                    <Text
                      style={[
                        styles.markAllText,
                        themed.actionText,
                        badgeCount <= 0 && styles.markAllTextDisabled,
                        badgeCount <= 0 && themed.disabledText,
                      ]}
                    >
                      Mark all read
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
=======
          ListHeaderComponent={notifications.length > 0 ? (
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, themed.text]}>Recent updates</Text>
              <Text style={[styles.time, themed.mutedText]}>{badgeCount} unread</Text>
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
            </View>
          ) : null}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={[styles.emptyIconWrap, themed.emptyIcon]}>
                <MaterialCommunityIcons name="bell-off-outline" size={48} color="#737373" />
              </View>
              <Text style={[styles.emptyTitle, themed.text]}>
                {translateUi("notifications:emptyTitle", "No notifications yet")}
              </Text>
              <Text style={[styles.emptyText, themed.mutedText]}>
                {translateUi(EMPTY_KEYS[tab][0], EMPTY_KEYS[tab][1])}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

export default Notification;

const styles = StyleSheet.create({
<<<<<<< HEAD
  tabRow: {
    gap: 8,
    paddingBottom: 12,
  },
  tabChip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  tabChipSelected: {
    backgroundColor: "#6D5AE6",
  },
  tabText: {
    fontSize: 13,
    fontWeight: "700",
  },
  tabTextSelected: {
    color: "#FFFFFF",
  },
  tabCount: {
    marginLeft: 6,
    minWidth: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    backgroundColor: "#6D5AE6",
    alignItems: "center",
  },
  tabCountSelected: {
    backgroundColor: "#FFFFFF",
  },
  tabCountText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  tabCountTextSelected: {
    color: "#6D5AE6",
  },
  ctaText: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "800",
  },
=======
  toolbar: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 16 },
  preferencesButton: { flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 999, minHeight: 44, paddingHorizontal: 10, paddingVertical: 10 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  safe: {
    flex: 1,
    backgroundColor: "#FAFAFA",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 30,
  },
  sectionHeader: {
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  markAllButton: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: "#F0F0F0",
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  markAllText: {
    flexShrink: 1,
    textAlign: "center",
    fontSize: 13,
    color: "#292929",
    fontWeight: "700",
  },
  sectionTitle: {
    marginLeft: 2,
    fontSize: 12,
    color: "#737373",
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    padding: 15,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  cardUnread: {
    borderColor: "#A3A3A3",
    backgroundColor: "#FFFFFF",
  },
  artworkCard: {
    flexDirection: "column",
    alignItems: "stretch",
    padding: 0,
    overflow: "hidden",
  },
  artwork: {
    width: "100%",
    aspectRatio: 2,
  },
  artworkContent: {
    padding: 15,
  },
  artworkTime: {
    marginTop: 8,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  contentWrap: {
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    gap: 8,
  },
  modulePill: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  moduleText: {
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  title: {
    fontSize: 15,
    color: "#292929",
    fontWeight: "800",
    flex: 1,
    letterSpacing: 0,
  },
  time: {
    fontSize: 11,
    color: "#737373",
    fontWeight: "700",
  },
  message: {
    fontSize: 13,
    color: "#595959",
    lineHeight: 19,
    fontWeight: "500",
  },
  cardAction: {
    alignItems: "center",
    justifyContent: "space-between",
    alignSelf: "stretch",
    marginLeft: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#292929",
    marginTop: 4,
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 58,
    paddingHorizontal: 20,
  },
  emptyIconWrap: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "#F5F5F5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    textAlign: "center",
    color: "#292929",
    fontWeight: "800",
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    color: "#737373",
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 19,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: "#737373",
    fontWeight: "600",
  },
  errorText: {
    marginTop: 10,
    marginBottom: 14,
    fontSize: 14,
    color: "#B91C1C",
    textAlign: "center",
    fontWeight: "600",
  },
  retryButton: {
    backgroundColor: "#292929",
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  footerLoader: {
    paddingVertical: 14,
  },
});
