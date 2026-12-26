import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AddressHeader from '../../components/ItemCardAddress/AddressHeader';

import {
  fetchSupportTickets,
  type SupportTicket,
} from "../../api/SupportApi";
import { useAppTheme } from "../../../../theme/ThemeContext";
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';

type TicketFilter = "all" | "open" | "in_progress" | "closed";

const formatTicketDate = (value: string) => {
  if (!value) {
    return "Recently updated";
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "in_progress":
      return "In Progress";
    case "closed":
      return "Closed";
    case "resolved":
      return "Resolved";
    case "pending":
      return "Pending";
    default:
      return "Open";
  }
};

const normalizeFilterStatus = (status: string): Exclude<TicketFilter, "all"> => {
  if (status === "closed" || status === "resolved") {
    return "closed";
  }

  if (status === "in_progress") {
    return "in_progress";
  }

  return "open";
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "in_progress":
      return {
        backgroundColor: "#E5E5E5",
        textColor: "#404040",
      };
    case "closed":
    case "resolved":
      return {
        backgroundColor: "#292929",
        textColor: "#FFFFFF",
      };
    default:
      return {
        backgroundColor: "#F0F0F0",
        textColor: "#595959",
      };
  }
};

const isImageAttachment = (url?: string) =>
  Boolean(url && /\.(jpe?g|png|webp)(?:\?|$)/i.test(url));

const TicketCard = ({
  item,
  isDark,
  onPreviewImage,
}: {
  item: SupportTicket;
  isDark: boolean;
  onPreviewImage: (url: string) => void;
}) => {
  const statusStyle = getStatusStyle(item.status);

  return (
    <View style={[styles.ticketCard, isDark && darkStyles.ticketCard]}>
      <View style={styles.ticketTopRow}>
        <View style={styles.ticketTitleWrap}>
          <Text
            style={[styles.ticketSubject, isDark && darkStyles.primaryText]}
            numberOfLines={1}
          >
            {item.subject}
          </Text>
          <Text
            style={[styles.ticketCategory, isDark && darkStyles.accentText]}
            numberOfLines={1}
          >
            {item.category_name || "General"}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusStyle.backgroundColor },
          ]}
        >
          <Text style={[styles.statusText, { color: statusStyle.textColor }]}>
            {getStatusLabel(item.status)}
          </Text>
        </View>
      </View>

      <Text
        style={[styles.ticketDescription, isDark && darkStyles.secondaryText]}
        numberOfLines={2}
      >
        {item.description || "No description added for this ticket."}
      </Text>

      <View style={styles.contextRow}>
        <View style={[styles.contextPill, isDark && darkStyles.contextPill]}>
          <MaterialCommunityIcons
            name={item.support_module === 'services' ? 'briefcase-outline' : item.support_module === 'ecommerce' ? 'shopping-outline' : item.support_module === 'bbps' ? 'receipt-text-outline' : item.support_module === 'step_counter' ? 'walk' : 'help-circle-outline'}
            size={14}
            color="#737373"
          />
          <Text style={[styles.contextPillText, isDark && darkStyles.secondaryText]}>
            {item.support_module === 'ecommerce' ? 'Shopping' : item.support_module === 'services' ? 'Services' : item.support_module === 'bbps' ? 'Bills & recharge' : item.support_module === 'step_counter' ? 'Step counter' : 'General'}
          </Text>
        </View>
        {item.reference_type === 'order' && item.reference_label ? (
          <View style={[styles.contextPill, isDark && darkStyles.contextPill]}>
            <MaterialCommunityIcons name="package-variant-closed" size={14} color="#737373" />
            <Text style={[styles.contextPillText, isDark && darkStyles.secondaryText]}>
              Order #{item.reference_label}
            </Text>
          </View>
        ) : null}
      </View>

      {item.attachment_url && isImageAttachment(item.attachment_url) ? (
        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.imageAttachment}
          onPress={() => onPreviewImage(item.attachment_url!)}
        >
          <Image
            source={{ uri: item.attachment_url }}
            style={styles.imageAttachmentPreview}
            resizeMode="cover"
          />
          <View style={styles.imageAttachmentOverlay}>
            <MaterialCommunityIcons name="magnify-plus-outline" size={18} color="#FFFFFF" />
            <Text style={styles.imageAttachmentLabel}>View image</Text>
          </View>
        </TouchableOpacity>
      ) : item.attachment_url ? (
        <TouchableOpacity
          activeOpacity={0.82}
          style={[styles.attachmentLink, isDark && darkStyles.contextPill]}
          onPress={() => Linking.openURL(item.attachment_url!)}
        >
          <MaterialCommunityIcons name="paperclip" size={16} color="#737373" />
          <Text style={[styles.attachmentLinkText, isDark && darkStyles.secondaryText]}>
            View attachment
          </Text>
          <MaterialCommunityIcons name="open-in-new" size={14} color="#737373" />
        </TouchableOpacity>
      ) : null}

      <View style={styles.ticketMetaRow}>
        <View style={styles.metaGroup}>
          <MaterialCommunityIcons
            name="ticket-confirmation-outline"
            size={15}
            color="#292929"
          />
          <Text style={[styles.metaText, isDark && darkStyles.mutedText]}>
            #{item.ticket_id}
          </Text>
        </View>

        <View style={styles.metaGroup}>
          <MaterialCommunityIcons
            name="calendar-month-outline"
            size={15}
            color="#292929"
          />
          <Text style={[styles.metaText, isDark && darkStyles.mutedText]}>
            {formatTicketDate(item.created_at || item.updated_at)}
          </Text>
        </View>
      </View>
    </View>
  );
};

const FilterCard = ({
  label,
  count,
  active,
  isDark,
  onPress,
}: {
  label: string;
  count: number;
  active: boolean;
  isDark: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    activeOpacity={0.85}
    style={[
      styles.filterCard,
      isDark && darkStyles.filterCard,
      active && styles.filterCardActive,
    ]}
    onPress={onPress}
  >
    <Text
      style={[
        styles.filterCardCount,
        isDark && darkStyles.filterCardCount,
        active && styles.filterCardCountActive,
      ]}
    >
      {count}
    </Text>
    <Text
      style={[
        styles.filterCardLabel,
        isDark && darkStyles.filterCardLabel,
        active && styles.filterCardLabelActive,
      ]}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

export default function MyTickets({ navigation }: any) {
  const { t: translateUi } = useTranslation('common');
  const tabBarInset = useBottomTabsInset();
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<TicketFilter>("all");
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const loadTickets = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const res = await fetchSupportTickets();
      setTickets(res.data || []);
    } catch (error) {
      __DEV__ && console.log("Support ticket history error", error);
      setTickets([]);
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await loadTickets(false);
    } finally {
      setRefreshing(false);
    }
  }, [loadTickets]);

  const ticketCounts = tickets.reduce(
    (acc, ticket) => {
      const status = normalizeFilterStatus(ticket.status);

      acc.all += 1;
      acc[status] += 1;
      return acc;
    },
    {
      all: 0,
      open: 0,
      in_progress: 0,
      closed: 0,
    } as Record<TicketFilter, number>
  );

  const filteredTickets = tickets.filter((ticket) => {
    if (activeFilter === "all") {
      return true;
    }

    return normalizeFilterStatus(ticket.status) === activeFilter;
  });

  return (
    <View style={[styles.screen, isDark && darkStyles.screen]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={isDark ? "#09090B" : "#F5F5F5"}
      />
      <AddressHeader title="My Tickets" onBack={() => navigation.goBack()} />

      <FlatList
        data={filteredTickets}
        keyExtractor={(item) => String(item.ticket_id)}
        renderItem={({ item }) => (
          <TicketCard
            item={item}
            isDark={isDark}
            onPreviewImage={setPreviewImageUrl}
          />
        )}
        contentContainerStyle={[styles.listContent, { paddingBottom: 24 + Math.max(tabBarInset, insets.bottom) }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? "#E5E5E5" : "#292929"}
            colors={["#292929"]}
            progressBackgroundColor={isDark ? "#27272A" : "#FFFFFF"}
          />
        }
        ListHeaderComponent={
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersRow}
            >
              <FilterCard
                label="All Tickets"
                count={ticketCounts.all}
                active={activeFilter === "all"}
                isDark={isDark}
                onPress={() => setActiveFilter("all")}
              />
              <FilterCard
                label="Open"
                count={ticketCounts.open}
                active={activeFilter === "open"}
                isDark={isDark}
                onPress={() => setActiveFilter("open")}
              />
              <FilterCard
                label={translateUi('common:inProgress')}
                count={ticketCounts.in_progress}
                active={activeFilter === "in_progress"}
                isDark={isDark}
                onPress={() => setActiveFilter("in_progress")}
              />
              <FilterCard
                label="Closed"
                count={ticketCounts.closed}
                active={activeFilter === "closed"}
                isDark={isDark}
                onPress={() => setActiveFilter("closed")}
              />
            </ScrollView>

            <Text style={[styles.sectionTitle, isDark && darkStyles.primaryText]}>
              Available Tickets
            </Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color="#292929" />
              <Text style={[styles.loaderText, isDark && darkStyles.mutedText]}>
                Loading your tickets...
              </Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="ticket-outline"
                size={54}
                color="#E5E5E5"
              />
              <Text style={[styles.emptyTitle, isDark && darkStyles.primaryText]}>
                No tickets found
              </Text>
              <Text
                style={[
                  styles.emptyDescription,
                  isDark && darkStyles.secondaryText,
                ]}
              >
                Once a user raises a support request, it will appear here.
              </Text>
            </View>
          )
        }
      />

      <Modal
        visible={Boolean(previewImageUrl)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewImageUrl(null)}
      >
        <View style={styles.previewModal}>
          <TouchableOpacity
            accessibilityLabel="Close image preview"
            activeOpacity={0.8}
            style={styles.previewCloseButton}
            onPress={() => setPreviewImageUrl(null)}
          >
            <MaterialCommunityIcons name="close" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          {previewImageUrl ? (
            <Image
              source={{ uri: previewImageUrl }}
              style={styles.fullImagePreview}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  listContent: {
    padding: 16,
    paddingBottom: 28,
    flexGrow: 1,
  },

  filtersRow: {
    paddingBottom: 16,
    paddingRight: 6,
  },

  filterCard: {
    minWidth: 92,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },

  filterCardActive: {
    backgroundColor: "#292929",
    borderColor: "#292929",
  },

  filterCardCount: {
    fontSize: 17,
    fontWeight: "800",
    color: "#292929",
  },

  filterCardCountActive: {
    color: "#FFFFFF",
  },

  filterCardLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "700",
    color: "#737373",
  },

  filterCardLabelActive: {
    color: "rgba(255,255,255,0.92)",
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#292929",
    marginBottom: 12,
  },

  ticketCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    shadowColor: "#292929",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },

  ticketTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },

  ticketTitleWrap: {
    flex: 1,
    paddingRight: 12,
  },

  ticketSubject: {
    fontSize: 16,
    fontWeight: "800",
    color: "#292929",
  },

  ticketCategory: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "700",
    color: "#737373",
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  statusText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },

  ticketDescription: {
    marginTop: 12,
    fontSize: 13,
    lineHeight: 20,
    color: "#595959",
  },

  ticketMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 14,
  },

  metaGroup: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
    marginBottom: 6,
  },

  metaText: {
    marginLeft: 6,
    color: "#737373",
    fontSize: 12,
    fontWeight: "600",
  },

  loaderWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 48,
  },

  loaderText: {
    marginTop: 12,
    color: "#737373",
    fontSize: 14,
    fontWeight: "600",
  },

  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingTop: 44,
  },

  emptyTitle: {
    marginTop: 14,
    fontSize: 18,
    fontWeight: "800",
    color: "#292929",
  },

  emptyDescription: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    color: "#737373",
  },

  contextRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F0F0F0',
    borderWidth: 1,
    borderColor: '#DDDDDD',
  },

  contextPillText: {
    color: '#595959',
    fontSize: 11,
    fontWeight: '700',
  },
  attachmentLink: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 10, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10,
    backgroundColor: '#F0F0F0', borderWidth: 1, borderColor: '#DDDDDD',
  },
  attachmentLinkText: { color: '#595959', fontSize: 12, fontWeight: '700' },
  imageAttachment: {
    height: 150,
    marginTop: 12,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
  imageAttachmentPreview: { width: '100%', height: '100%' },
  imageAttachmentOverlay: {
    position: 'absolute', right: 10, bottom: 10, flexDirection: 'row',
    alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7,
    borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.72)',
  },
  imageAttachmentLabel: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  previewModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCloseButton: {
    position: 'absolute', top: 48, right: 18, zIndex: 2,
    width: 44, height: 44, borderRadius: 22, alignItems: 'center',
    justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)',
  },
  fullImagePreview: { width: '100%', height: '82%' },
});

const darkStyles = StyleSheet.create({
  screen: {
    backgroundColor: "#09090B",
  },

  primaryText: {
    color: "#F4F4F5",
  },

  secondaryText: {
    color: "#D4D4D8",
  },

  mutedText: {
    color: "#A1A1AA",
  },

  accentText: {
    color: "#E5E5E5",
  },

  filterCard: {
    backgroundColor: "#18181B",
    borderColor: "rgba(255,255,255,0.12)",
  },

  filterCardCount: {
    color: "#E5E5E5",
  },

  filterCardLabel: {
    color: "#A1A1AA",
  },

  ticketCard: {
    backgroundColor: "#18181B",
    borderColor: "rgba(255,255,255,0.12)",
    shadowOpacity: 0,
    elevation: 0,
  },
  contextPill: {
    backgroundColor: '#27272A',
    borderColor: 'rgba(255,255,255,0.12)',
  },
});
