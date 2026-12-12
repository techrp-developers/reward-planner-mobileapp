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
} from "react-native";
import FastImage from "@d11/react-native-fast-image";
import { SafeAreaView } from "react-native-safe-area-context";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import LinearGradient from "react-native-linear-gradient";
import { useAppTheme } from "../../../theme/ThemeContext";

import OrderHeading from "../../ecommerce/constants/heading/OrderHeading";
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
  if (highPriority) {
    return {
      label: "Urgent",
      color: "#DC2626",
      bg: "#FEF2F2",
      border: "#FECACA",
    };
  }

  switch (module) {
    case "ecommerce":
      return { label: "Order", color: "#7C3AED", bg: "#F4F0FF", border: "#DDD6FE" };
    case "service":
      return { label: "Service", color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" };
    case "wallet":
      return { label: "Wallet", color: "#0F766E", bg: "#ECFDF5", border: "#99F6E4" };
    case "fitness":
      return { label: "Fitness", color: "#16A34A", bg: "#F0FDF4", border: "#BBF7D0" };
    case "bbps":
      return { label: "Payment", color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" };
    default:
      return { label: "Update", color: "#6D5AE6", bg: "#F4F0FF", border: "#E9D5FF" };
  }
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
        screen: { backgroundColor: isDark ? "#09090B" : "#F5F3FA" },
        card: {
          backgroundColor: isDark ? "#18181B" : "#FFFFFF",
          borderColor: isDark ? "rgba(255,255,255,0.24)" : "#ECE8F4",
        },
        unreadCard: {
          backgroundColor: isDark ? "#1E1B2E" : "#FFFEFF",
          borderColor: isDark ? "#FFFFFF" : "#CFC5FF",
        },
        text: { color: theme.text },
        mutedText: { color: theme.secondaryText },
        softButton: { backgroundColor: isDark ? "#27233A" : "#F2EDFF" },
        disabledButton: { backgroundColor: isDark ? "#202024" : "#ECE8F4" },
        emptyIcon: { backgroundColor: isDark ? "#27233A" : "#F1ECFF" },
        actionText: { color: isDark ? "#FFFFFF" : "#6D5AE6" },
        disabledText: { color: isDark ? "#71717A" : "#A19AAD" },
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
              {unread ? <View style={styles.unreadDot} testID="notification-unread" /> : null}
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
    const metaBackground = isDark ? `${meta.color}20` : meta.bg;
    const metaBorder = isDark ? `${meta.color}55` : meta.border;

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
            color={meta.color}
          />
        </View>

        <View style={styles.contentWrap}>
          <View style={styles.metaRow}>
            <View style={[styles.modulePill, { backgroundColor: metaBackground }]}>
              <Text style={[styles.moduleText, { color: meta.color }]}>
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
              color={isDark ? "#818CF8" : "#C4B5FD"}
            />
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, themed.screen]}>
      <OrderHeading
        title={translateUi('common:notifications')}
        onBackPress={() => navigation.goBack()}
        showHelp={false}
        isDark={isDark}
      />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#6D5AE6" />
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
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onEndReached={loadMoreNotifications}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={styles.footerLoader} color="#6D5AE6" />
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadNotifications(true)}
              tintColor={isDark ? "#A5B4FC" : "#6D5AE6"}
              colors={[isDark ? "#A5B4FC" : "#6D5AE6"]}
            />
          }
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
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={[styles.emptyIconWrap, themed.emptyIcon]}>
                <MaterialCommunityIcons name="bell-sleep-outline" size={34} color="#7C3AED" />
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
    </SafeAreaView>
  );
}

export default Notification;

const styles = StyleSheet.create({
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
  safe: {
    flex: 1,
    backgroundColor: "#F5F3FA",
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 30,
  },
  summaryCard: {
    minHeight: 82,
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#2F225F",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 5,
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.17)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  summaryCopy: {
    flex: 1,
  },
  summaryKicker: {
    color: "rgba(255,255,255,0.68)",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 5,
  },
  summaryText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "800",
    letterSpacing: 0,
  },
  sectionHeader: {
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  markAllButton: {
    borderRadius: 999,
    backgroundColor: "#F2EDFF",
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  markAllButtonDisabled: {
    backgroundColor: "#ECE8F4",
  },
  markAllText: {
    fontSize: 11,
    color: "#6D5AE6",
    fontWeight: "700",
  },
  markAllTextDisabled: {
    color: "#A19AAD",
  },
  sectionTitle: {
    marginLeft: 2,
    fontSize: 12,
    color: "#7C728B",
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#ECE8F4",
    padding: 15,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    shadowColor: "#2F225F",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  cardUnread: {
    borderColor: "#CFC5FF",
    backgroundColor: "#FFFEFF",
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
    color: "#1F1738",
    fontWeight: "800",
    flex: 1,
    letterSpacing: 0,
  },
  time: {
    fontSize: 11,
    color: "#9B92A9",
    fontWeight: "700",
  },
  message: {
    fontSize: 13,
    color: "#6F667D",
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
    backgroundColor: "#6D5AE6",
    marginTop: 4,
  },
  emptyWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 58,
    paddingHorizontal: 20,
  },
  emptyIconWrap: {
    width: 74,
    height: 74,
    borderRadius: 25,
    backgroundColor: "#F1ECFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    color: "#1F1738",
    fontWeight: "800",
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    color: "#7C728B",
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
    color: "#7C728B",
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
    backgroundColor: "#6D5AE6",
    borderRadius: 10,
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
  settingsButton: {
    marginRight: 0,
    marginLeft: 10,
  },
});
