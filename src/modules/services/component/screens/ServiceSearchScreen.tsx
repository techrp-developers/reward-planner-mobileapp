import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  TextInput,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { HomeStackParamList } from '../../navigation/type';
import SkeletonBox from '../constant/SkeletonBox';
import { useTranslation } from 'react-i18next';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import { useServiceHomeLayout } from '../../hooks/useServiceHome';
import type { ServiceItem } from '../../navigation/type';
import {
  getSearchSuggestions,
  getSearchHistory,
  saveSearchHistory,
  clearSearchHistory,
  type SearchSuggestion,
} from '../../api/SearchAPI';
import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = NativeStackScreenProps<HomeStackParamList, 'ServiceSearch'>;

export default function ServiceSearchScreen({ navigation }: Props) {
  const { colors, isDark } = useServicesTheme();
  const { t } = useTranslation('common');
  const inset = useBottomTabsInset();
  const { data, layout } = useServiceHomeLayout();
  const input = useRef<TextInput>(null);
  const tile = isDark ? '#232831' : '#F3F4F6';
  const featured = React.useMemo(() => {
    const popular = data?.data?.find(section => section.section_key === 'popular_services');
    const names = layout
      ? layout.sections.flatMap(section =>
          section.renderer === 'service_offer_cards' || section.renderer === 'service_carousel' || section.renderer === 'quick_picks_grid'
            ? section.items.map(item => item.title)
            : [])
      : ((popular?.items ?? []) as ServiceItem[]).map(item => item.title || item.name);
    return [...new Set(names.map(name => name?.trim()).filter(name => name && name.length >= 2))].slice(0, 6);
  }, [data, layout]);
  const [search, setSearch]               = useState('');
  const [loading, setLoading]             = useState(false);
  const [suggestions, setSuggestions]     = useState<SearchSuggestion[]>([]);
  const [history, setHistory]             = useState<string[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  useEffect(() => {
    const load = async () => {
      setHistoryLoading(true);
      const data = await getSearchHistory();
      setHistory(data);
      setHistoryLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (search.trim().length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let active = true;
    const timer = setTimeout(async () => {
      const data = await getSearchSuggestions(search.trim());
      if (!active) return;
      setSuggestions(data);
      setLoading(false);
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [search]);

  const handleSuggestionPress = useCallback(
    async (item: SearchSuggestion) => {
      await saveSearchHistory(item.title);
      setHistory((prev) =>
        [item.title, ...prev.filter((h) => h !== item.title)].slice(0, 10),
      );
      navigation.navigate('ServiceDescription', {
        serviceId: item.id,
        title: item.title,
      });
    },
    [navigation],
  );

  const handleHistoryPress = useCallback((keyword: string) => {
    setSearch(keyword);
    input.current?.focus();
  }, []);

  const handleClearHistory = useCallback(async () => {
    setHistory([]);
    await clearSearchHistory();
  }, []);

  const isSearchActive = search.trim().length >= 2;

  const renderChips = (items: string[], icon: string) => (
    <View style={styles.chipWrap}>
      {items.map(keyword => (
        <TouchableOpacity
          key={keyword}
          accessibilityRole="button"
          onPress={() => handleHistoryPress(keyword)}
          style={[styles.chip, { borderColor: colors.divider }]}
        >
          <MaterialCommunityIcons name={icon} size={16} color={colors.muted} />
          <Text numberOfLines={1} style={[styles.chipText, { color: colors.text }]}>{keyword}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: isDark ? colors.background : colors.surface }]} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityLabel={t('back')} onPress={() => navigation.goBack()} hitSlop={10} style={styles.backBtn}>
          <MaterialCommunityIcons name="chevron-left" size={30} color={colors.text} />
        </TouchableOpacity>
        <View style={[styles.searchPill, { backgroundColor: isDark ? tile : '#EEEEEE' }]}>
          <MaterialCommunityIcons name="magnify" size={22} color={colors.muted} />
          <TextInput
            ref={input}
            autoFocus
            value={search}
            onChangeText={setSearch}
            placeholder="Search by service name"
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity accessibilityLabel="Clear search" onPress={() => handleHistoryPress('')} hitSlop={10}>
              <MaterialCommunityIcons name="close" size={20} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: inset + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!isSearchActive && (
          <>
            {historyLoading && <SkeletonBox pulse={pulse} width="52%" height={34} borderRadius={17} />}
            {history.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Searches</Text>
                  <TouchableOpacity onPress={handleClearHistory} hitSlop={8}>
                    <Text style={[styles.clear, { color: colors.primary }]}>{t('clearAll')}</Text>
                  </TouchableOpacity>
                </View>
                {renderChips(history, 'history')}
              </>
            )}
            {featured.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, styles.sectionGap, { color: colors.text }]}>Explore Services</Text>
                {renderChips(featured, 'trending-up')}
              </>
            )}
            {!historyLoading && ((!history.length && !featured.length) || search.trim().length === 1) && (
              <Text style={[styles.hint, { color: colors.muted }]}>Type at least 2 characters to search services</Text>
            )}
          </>
        )}
        {isSearchActive && loading && Array.from({ length: 4 }, (_, i) => (
          <View key={i} style={styles.suggestRow}>
            <SkeletonBox pulse={pulse} width={34} height={34} borderRadius={8} />
            <SkeletonBox pulse={pulse} width="60%" height={13} borderRadius={7} />
          </View>
        ))}
        {isSearchActive && !loading && !suggestions.length && (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="magnify-close" size={36} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>No services found</Text>
            <Text style={{ color: colors.muted }}>{t('differentKeyword')}</Text>
          </View>
        )}
        {isSearchActive && !loading && suggestions.map(item => (
          <View key={item.id} style={styles.suggestRow}>
            <TouchableOpacity style={styles.result} onPress={() => handleSuggestionPress(item)}>
              <View style={[styles.suggestIcon, { backgroundColor: tile }]}>
                <MaterialCommunityIcons name="magnify" size={18} color={colors.muted} />
              </View>
              <Text numberOfLines={1} style={[styles.suggestText, { color: colors.text }]}>{item.title}</Text>
            </TouchableOpacity>
            <TouchableOpacity hitSlop={10} accessibilityLabel={`Fill search with ${item.title}`} onPress={() => handleHistoryPress(item.title)}>
              <MaterialCommunityIcons name="arrow-top-left" size={18} color={colors.muted} />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  backBtn: { width: 32, alignItems: 'center', justifyContent: 'center' },
  searchPill: { flex: 1, minHeight: 42, borderRadius: 999, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8 },
  searchInput: { flex: 1, fontSize: 14.5, fontWeight: '700', paddingVertical: 0 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, marginTop: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '800', letterSpacing: -0.2, marginBottom: 2 },
  sectionGap: { marginTop: 22, marginBottom: 14 },
  clear: { fontSize: 12.5, fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 11, minHeight: 34, maxWidth: '100%', borderRadius: 999, borderWidth: 1, gap: 6 },
  chipText: { flexShrink: 1, fontSize: 12.5, fontWeight: '600' },
  suggestRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  result: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 5 },
  suggestIcon: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  suggestText: { flex: 1, fontSize: 14, fontWeight: '500' },
  hint: { marginTop: 24, fontSize: 13, textAlign: 'center' },
  empty: { marginTop: 64, alignItems: 'center', gap: 8 },
});
