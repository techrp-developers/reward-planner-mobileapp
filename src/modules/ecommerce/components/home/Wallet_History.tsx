import { queryClient as offersClient } from '../../../ads/../../query/queryClient';
import { EMPLOYEE_OFFERS_QUERY_ROOT } from '../../../ads/queryKeys';
import EmployeeAds from '../../../ads/EmployeeAds';
import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import Reward from "../../../../assets/product/rewards.svg";

import {
  fetchWalletBalance,
  fetchWalletTransactions,
  type WalletBalanceResponse,
} from "../../api/WalleteAPI";
import AddressHeader from '../ItemCardAddress/AddressHeader';
import { useAppTheme } from "../../../../theme/ThemeContext";

type Transaction = {
  id: string;
  txnId?: string;
  title: string;
  subtitle?: string;
  date: string;
  expiryLabel?: string;
  coins: number;
};

const FILTERS = ["All Transactions", "Additions", "Expired", "Deductions"];

export default function WalletHistoryScreen({ navigation }: any) {
  const { t: translateUi } = useTranslation('common');
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const tabBarInset = useBottomTabsInset();
  const [showHelp, setShowHelp] = useState(false);
  const [showFaq, setShowFaq] = useState(false);
  const colors = {
    background: isDark ? '#09090B' : '#F5F5F5',
    card: isDark ? '#18181B' : '#FFFFFF',
    text: isDark ? '#F5F5F5' : '#292929',
    muted: isDark ? '#A3A3A3' : '#737373',
    border: isDark ? '#404040' : '#DDDDDD',
    active: isDark ? '#F5F5F5' : '#292929',
    onActive: isDark ? '#18181B' : '#FFFFFF',
  };
  const [activeFilter, setActiveFilter] = useState("All Transactions");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState(0);
  const [totalEarnedPoints, setTotalEarnedPoints] = useState(0);
  const [expiringCoins, setExpiringCoins] = useState(0);
  const [expiryDate, setExpiryDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [txnLoading, setTxnLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasEarnedTotalFromBalance = useRef(false);
  const getType = (filter: string) => {
    if (filter === "Additions") return "credit";
    if (filter === "Deductions") return "debit";
    if (filter === "Expired") return "expired";
    return "all";
  };

  const formatExpiryLabel = useCallback((txn: any) => {
    if (!txn?.expiry_date) return undefined;

    const formattedDate = new Date(txn.expiry_date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    return Number(txn.is_expired) === 1
      ? `Expired on ${formattedDate}`
      : `Expires on ${formattedDate}`;
  }, []);

  const mapTransactions = useCallback((rows: any[]) =>
    rows.map((txn: any) => ({
      id: String(txn.transaction_id),
      txnId: txn.transaction_id,
      title: txn.title,
      subtitle: txn.description,
      date: new Date(txn.created_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      expiryLabel: formatExpiryLabel(txn),
      coins: txn.transaction_type === "credit" ? txn.coins : -txn.coins,
    })), [formatExpiryLabel]);

  const getTotalEarnedFromBalance = (data: any) => {
    const value =
      data?.total_earned_points ??
      data?.total_earned ??
      data?.total_earned_coins ??
      data?.earned_points ??
      data?.earned_coins;

    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
  };

  const loadBalance = useCallback(async () => {
    const balanceRes = await fetchWalletBalance();
    const balanceData: WalletBalanceResponse["data"] =
      balanceRes?.data || {
        balance: 0,
        expiring_coins: 0,
        expiry_date: null,
      };
    setBalance(balanceData.balance || 0);
    setExpiringCoins(balanceData.expiring_coins || 0);
    setExpiryDate(balanceData.expiry_date || null);

    const earnedFromBalance = getTotalEarnedFromBalance(balanceData);
    if (earnedFromBalance !== null) {
      hasEarnedTotalFromBalance.current = true;
      setTotalEarnedPoints(earnedFromBalance);
    }
  }, []);

  const loadTransactions = useCallback(async (type: any = "all") => {
    const txnRes = await fetchWalletTransactions(type);
    if (type === "all" && !hasEarnedTotalFromBalance.current) {
      const totalCredits = (txnRes.data || []).reduce((sum: number, txn: any) => {
        if (txn?.transaction_type !== "credit") return sum;
        return sum + (Number(txn?.coins) || 0);
      }, 0);
      setTotalEarnedPoints(totalCredits);
    }
    setTransactions(mapTransactions(txnRes.data));
  }, [mapTransactions]);

  // Initial load: fetch balance + transactions together, full-screen loader.
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await Promise.all([loadBalance(), loadTransactions("all")]);
      } catch (err) {
        __DEV__ && console.log("Wallet error:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [loadBalance, loadTransactions]);

  // Filter switch: only refetch transactions, keep card/list mounted (no flicker).
  const onFilterChange = async (filter: string) => {
    setActiveFilter(filter);
    try {
      setTxnLoading(true);
      await loadTransactions(getType(filter));
    } catch (err) {
      __DEV__ && console.log("Wallet error:", err);
    } finally {
      setTxnLoading(false);
    }
  };

  const onRefresh = async () => {
    void offersClient.invalidateQueries({ queryKey: EMPLOYEE_OFFERS_QUERY_ROOT }, { cancelRefetch: false });
    setRefreshing(true);
    try {
      await Promise.all([loadBalance(), loadTransactions(getType(activeFilter))]);
    } catch (err) {
      __DEV__ && console.log("Wallet error:", err);
    } finally {
      setRefreshing(false);
    }
  };


  const renderInfo = (title: string, expanded: boolean, toggle: () => void, children: React.ReactNode) => (
    <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }} onPress={toggle} style={styles.infoHeader}>
        <MaterialCommunityIcons name="comment-question-outline" size={22} color={colors.text} />
        <Text style={[styles.infoTitle, { color: colors.text, flex: 1 }]}>{title}</Text>
        <MaterialCommunityIcons name={expanded ? 'chevron-up' : 'chevron-down'} size={24} color={colors.text} />
      </TouchableOpacity>
      {expanded && <View style={styles.infoBody}>{children}</View>}
    </View>
  );
  const faqs = [
    ['earnQuestion', 'earnAnswer'],
    ['historyQuestion', 'historyAnswer'],
    ['expiryQuestion', 'expiryAnswer'],
  ];
  const renderHeader = () => (
    <View>
      <View style={[styles.balanceCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.infoTitle, { color: colors.text }]}>{translateUi('walletUi.availableBalance')}</Text>
        <View style={styles.balanceRow}>
          <Reward width={32} height={32} />
          <Text style={[styles.balance, { color: colors.text }]}>{balance.toLocaleString('en-IN')}</Text>
          <Text style={[styles.bodyText, { color: colors.muted }]}>RP Points</Text>
        </View>
        <Text style={[styles.bodyText, { color: colors.muted }]}>{translateUi('walletUi.totalEarned', { count: totalEarnedPoints })}</Text>
        <View style={[styles.expiryRow, { borderTopColor: colors.border }]}>
          <MaterialCommunityIcons name="clock-outline" size={18} color={colors.muted} />
          <Text style={[styles.meta, { color: colors.muted, flex: 1 }]}>
            {translateUi('walletUi.expiring', { count: expiringCoins })}
            {expiryDate ? ' ? ' + new Date(expiryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
          </Text>
        </View>
      </View>
      {renderInfo(translateUi('walletUi.howToUse'), showHelp, () => setShowHelp(value => !value),
        <Text style={[styles.bodyText, { color: colors.muted }]}>{translateUi('walletUi.useHelp')}</Text>
      )}
      {renderInfo(translateUi('walletUi.faq'), showFaq, () => setShowFaq(value => !value),
        faqs.map(([question, answer], index) => (
          <View key={question} style={[styles.faqItem, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 16 }]}>
            <Text style={[styles.infoTitle, { color: colors.text }]}>{translateUi('walletUi.' + question)}</Text>
            <Text style={[styles.bodyText, { color: colors.muted, marginTop: 8 }]}>{translateUi('walletUi.' + answer)}</Text>
          </View>
        ))
      )}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{translateUi('common:transactionHistory')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {FILTERS.map((filter, index) => {
          const active = filter === activeFilter;
          return (
            <TouchableOpacity key={filter} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => onFilterChange(filter)}
              style={[styles.filter, { backgroundColor: active ? colors.active : colors.card, borderColor: active ? colors.active : colors.border }]}>
              <Text style={[styles.filterText, { color: active ? colors.onActive : colors.text }]}>
                {translateUi('walletUi.' + ['viewAll', 'credited', 'expired', 'debited'][index])}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {txnLoading && <ActivityIndicator style={styles.loader} color={colors.text} />}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={isDark ? '#202020' : '#F1F1F1'} />
      <AddressHeader title={translateUi('common:wallet')} onBack={() => navigation.goBack()} />
      {loading ? <ActivityIndicator style={styles.loader} color={colors.text} /> : (
        <FlatList
          data={transactions}
          ListHeaderComponent={<>{renderHeader()}<EmployeeAds placement="rewards" /></>}
          keyExtractor={item => item.id}
          refreshing={refreshing}
          onRefresh={onRefresh}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.list, { paddingBottom: 24 + Math.max(insets.bottom, tabBarInset) }]}
          ListEmptyComponent={!txnLoading ? <View style={[styles.empty, { backgroundColor: colors.card }]}>
            <MaterialCommunityIcons name="receipt-text-outline" size={30} color={colors.muted} />
            <Text style={[styles.bodyText, { color: colors.muted }]}>{translateUi('walletUi.empty')}</Text>
          </View> : null}
          renderItem={({ item, index }) => (
            <View style={[styles.transaction, { backgroundColor: colors.card },
              index === 0 && styles.firstTransaction,
              index === transactions.length - 1 && styles.lastTransaction]}>
              <View style={styles.transactionTop}>
                <Text style={[styles.transactionTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.amount, { color: item.coins > 0 ? (isDark ? '#4ADE80' : '#15803D') : (isDark ? '#93C5FD' : '#2563EB') }]}>
                  {item.coins > 0 ? '+' : ''}{item.coins.toLocaleString('en-IN')}
                </Text>
              </View>
              <Text style={[styles.meta, { color: colors.muted }]}>{item.txnId ? '#' + item.txnId + ' ? ' : ''}{item.date}</Text>
              {!!item.subtitle && <Text style={[styles.meta, { color: colors.muted }]}>{item.subtitle}</Text>}
              {!!item.expiryLabel && <Text style={[styles.meta, { color: colors.muted }]}>{item.expiryLabel}</Text>}
              {index < transactions.length - 1 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingHorizontal: 16, paddingTop: 16 },
  balanceCard: { borderRadius: 24, padding: 18, marginBottom: 16 },
  balanceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  balance: { fontSize: 26, fontWeight: '800', flexShrink: 1 },
  expiryRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, marginTop: 14, paddingTop: 12 },
  infoCard: { borderRadius: 22, marginBottom: 14, overflow: 'hidden' },
  infoHeader: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 10 },
  infoTitle: { flexShrink: 1, fontSize: 15, fontWeight: '700', lineHeight: 22 },
  infoBody: { paddingHorizontal: 18, paddingBottom: 18 },
  bodyText: { fontSize: 13, fontWeight: '500', lineHeight: 21 },
  faqItem: { marginTop: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginTop: 16, marginBottom: 16 },
  filters: { gap: 8, paddingBottom: 18 },
  filter: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, minHeight: 40, justifyContent: 'center' },
  filterText: { fontSize: 13, fontWeight: '700' },
  loader: { marginVertical: 20 },
  empty: { borderRadius: 22, padding: 24, alignItems: 'center', gap: 10 },
  transaction: { paddingHorizontal: 18, paddingTop: 18 },
  firstTransaction: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  lastTransaction: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingBottom: 18 },
  transactionTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 6 },
  transactionTitle: { flex: 1, fontSize: 14, fontWeight: '700', lineHeight: 21 },
  amount: { fontSize: 15, fontWeight: '700', maxWidth: '40%' },
  meta: { fontSize: 13, lineHeight: 20, marginTop: 3 },
  divider: { height: StyleSheet.hairlineWidth, marginTop: 18 },
});
