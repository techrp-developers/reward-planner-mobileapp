import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Animated,
  Image,
  RefreshControl,
  ListRenderItem,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { HomeStackParamList } from '../../navigation/type';
import SkeletonBox from '../constant/SkeletonBox';
import { getSectionContent, type MFArticleDetails } from '../../api/MutualFundAPI';
import { useServicesTheme } from '../../utils/useServicesTheme';

// ─── Types ────────────────────────────────────────────────────────

interface Props {
  navigation: NativeStackNavigationProp<HomeStackParamList, 'FAQListing'>;
  route: RouteProp<HomeStackParamList, 'FAQListing'>;
}

// ─── Skeleton ─────────────────────────────────────────────────────

function SkeletonArticleCard({ pulse }: { pulse: Animated.Value }) {
  return (
    <View style={styles.skeletonCard}>
      <SkeletonBox pulse={pulse} width={88} height={100} borderRadius={14} />
      <View style={styles.skeletonContent}>
        <SkeletonBox pulse={pulse} width="90%" height={14} />
        <SkeletonBox pulse={pulse} width="75%" height={14} style={{ marginTop: 8 }} />
        <SkeletonBox pulse={pulse} width="95%" height={11} style={{ marginTop: 12 }} />
        <SkeletonBox pulse={pulse} width="80%" height={11} style={{ marginTop: 6 }} />
        <View style={styles.skeletonFooter}>
          <SkeletonBox pulse={pulse} width={60} height={24} borderRadius={12} />
          <SkeletonBox pulse={pulse} width={100} height={24} borderRadius={12} />
        </View>
      </View>
    </View>
  );
}

// ─── Article Card ─────────────────────────────────────────────────

const ArticleCard: React.FC<{
  item: MFArticleDetails;
  index: number;
  onPress: () => void;
}> = ({ item, onPress }) => {
  const t = useServicesTheme();
  const c = t.colors;
  const link = t.isDark ? '#FFFFFF' : '#3545A3';

  return (
    <TouchableOpacity
      style={[styles.articleCard, { backgroundColor: c.surface, borderColor: c.borderSoft }]}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <View style={[styles.thumbContainer, { backgroundColor: c.surfaceAlt }]}>
        <Image source={{ uri: item.thumbnail }} style={styles.thumbImage} resizeMode="contain" />
      </View>

      <View style={styles.articleContent}>
        <Text style={[styles.articleTitle, { color: c.textStrong }]} numberOfLines={2}>{item.title}</Text>
        <Text style={[styles.articleSnippet, { color: c.muted }]} numberOfLines={2}>
          {item.short_description}
        </Text>
        <View style={styles.readBtn}>
          <Text style={[styles.readBtnText, { color: link }]}>Read</Text>
          <MaterialCommunityIcons name="arrow-right" size={14} color={link} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ─── Screen ───────────────────────────────────────────────────────

const FAQListingScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t: translateUi } = useTranslation('common');
  const servicesTheme = useServicesTheme();
  const { categoryId, categoryTitle } = route.params;
  const tabInset = useBottomTabsInset();
  const safeBottomInset = useSafeAreaInsets().bottom;
  const bottomInset = tabInset > 0 ? tabInset : safeBottomInset;

  const sectionId = parseInt(categoryId, 10);

  const [articles, setArticles] = useState<MFArticleDetails[]>([]);
  const [sectionTitle, setSectionTitle] = useState(categoryTitle);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;

  const startPulse = useCallback(() => {
    pulse.setValue(0);
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    ).start();
  }, [pulse]);

  const fetchArticles = useCallback(async () => {
    try {
      __DEV__ && console.log('[FAQListingScreen] fetching sectionId:', sectionId, '| categoryId param:', categoryId);
      const content = await getSectionContent(sectionId);
      __DEV__ && console.log('[FAQListingScreen] section title:', content.section.title);
      __DEV__ && console.log('[FAQListingScreen] articles count:', content.articles.length);
      setSectionTitle(content.section.title ?? categoryTitle);
      setArticles(content.articles);
    } catch (err) {
      console.error('[FAQListingScreen] fetch error:', err);
      setArticles([]);
    }
  }, [sectionId, categoryTitle, categoryId]);

  useEffect(() => {
    startPulse();
    fetchArticles().finally(() => {
      setLoading(false);
      pulse.stopAnimation();
    });
  }, [fetchArticles, pulse, startPulse]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchArticles();
    setRefreshing(false);
  }, [fetchArticles]);

  const renderSkeleton = () => (
    <View style={styles.pad}>
      {[0, 1, 2, 3].map(i => (
        <SkeletonArticleCard key={i} pulse={pulse} />
      ))}
    </View>
  );

  const renderItem: ListRenderItem<MFArticleDetails> = ({ item, index }) => (
    <ArticleCard
      item={item}
      index={index}
      onPress={() =>
        navigation.navigate('ArticleDetails', {
          articleId: item.id,
          sectionId,
        })
      }
    />
  );

  return (
    <View style={[styles.safe, { backgroundColor: servicesTheme.colors.background }]}>
      <StatusBar barStyle={servicesTheme.isDark ? 'light-content' : 'dark-content'} backgroundColor={servicesTheme.appTheme.card} />
      <OrderHeading title={translateUi('common:faq')} />

      {/* ── Content ────────────────────────────────────────── */}
      {loading ? (
        renderSkeleton()
      ) : (
        <FlatList
          data={articles}
          renderItem={renderItem}
          keyExtractor={item => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[styles.listContent, { paddingBottom: 20 + bottomInset }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[servicesTheme.colors.primary]}
              tintColor={servicesTheme.colors.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={[styles.listHeaderTitle, { color: servicesTheme.colors.textStrong }]}>{sectionTitle}</Text>
              {articles.length === 0 ? (
                <Text style={[styles.listHeaderSub, { color: servicesTheme.colors.muted }]}>No articles available</Text>
              ) : null}
            </View>
          }
          ListFooterComponent={<View style={{ height: 40 }} />}
        />
      )}
    </View>
  );
};

export default FAQListingScreen;

// ─── Styles ───────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1 },

  listContent: { paddingHorizontal: 16, paddingBottom: 20 },
  listHeader: { paddingTop: 8, paddingBottom: 16 },
  listHeaderTitle: { fontSize: 22, lineHeight: 29, fontFamily: 'Manrope', fontWeight: '800' },
  listHeaderSub: { fontSize: 13.5, fontFamily: 'Manrope', fontWeight: '500', marginTop: 4 },

  row: { gap: 12, marginBottom: 12 },
  articleCard: {
    flex: 1,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  thumbContainer: { width: '100%', height: 112, padding: 8 },
  thumbImage: { width: '100%', height: '100%' },
  articleContent: { padding: 12, flex: 1 },
  articleTitle: { fontSize: 14, lineHeight: 19, fontFamily: 'Manrope', fontWeight: '700' },
  articleSnippet: { fontSize: 12.5, lineHeight: 17, fontFamily: 'Manrope', fontWeight: '500', marginTop: 4 },
  readBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 'auto', paddingTop: 10 },
  readBtnText: { fontSize: 13, fontFamily: 'Manrope', fontWeight: '700', color: '#3545A3' },

  pad: { padding: 16, paddingTop: 12 },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    flexDirection: 'row',
    padding: 14,
    marginBottom: 14,
    gap: 12,
    elevation: 2,
  },
  skeletonContent: { flex: 1, justifyContent: 'center' },
  skeletonFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
});
