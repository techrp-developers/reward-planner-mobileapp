import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    StatusBar,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { HomeStackParamList } from '../../navigation/type';
import {
    getMutualFundCategories,
    type MFChildCategory,
} from '../../api/MutualFundAPI';
import { useServicesTheme } from '../../utils/useServicesTheme';
import ArticleRow from './ArticleRow';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';

const ACCENT = '#3545A3';

type Tab = 'beginners' | 'informed';

interface Props {
    navigation: NativeStackNavigationProp<HomeStackParamList, 'MFInvestorsDetail'>;
    route: RouteProp<HomeStackParamList, 'MFInvestorsDetail'>;
}

const TAB_COPY: Record<Tab, { label: string; title: string; subtitle: string }> = {
    beginners: {
        label: 'Beginners',
        title: 'Mutual Funds for Beginners',
        subtitle: 'Simple guides to start investing with confidence.',
    },
    informed: {
        label: 'Informed',
        title: 'For the Informed Investor',
        subtitle: 'Fund types, goal planning and retirement strategies.',
    },
};

// ── Segmented tabs ──────────────────────────────────────────────
const Tabs: React.FC<{ value: Tab; onChange: (v: Tab) => void }> = ({ value, onChange }) => {
    const t = useServicesTheme();
    return (
        <View style={[styles.tabs, { backgroundColor: t.colors.surfaceAlt }]}>
            {(['beginners', 'informed'] as Tab[]).map(tab => {
                const on = value === tab;
                return (
                    <TouchableOpacity
                        key={tab}
                        activeOpacity={0.8}
                        onPress={() => onChange(tab)}
                        style={[styles.tab, on && { backgroundColor: '#171F59' }]}
                    >
                        <Text style={[styles.tabText, { color: on ? '#FFFFFF' : t.colors.muted }]}>
                            {TAB_COPY[tab].label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

// ── Section ─────────────────────────────────────────────────────
const SectionRow: React.FC<{
    section: MFChildCategory;
    onArticlePress: (articleId: number, sectionId: number) => void;
    onViewAll: (sectionId: number, sectionTitle: string) => void;
}> = ({ section, onArticlePress, onViewAll }) => {
    const { t: translateUi } = useTranslation('common');
    const t = useServicesTheme();

    return (
        <View style={styles.sectionRow}>
            <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: t.colors.textStrong }]} numberOfLines={1}>{section.title}</Text>
                <TouchableOpacity
                    onPress={() => onViewAll(section.id, section.title)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.viewAll}
                >
                    <Text style={[styles.viewAllText, { color: t.isDark ? '#FFFFFF' : ACCENT }]}>{translateUi('common:viewAll')}</Text>
                    <MaterialCommunityIcons name="chevron-right" size={18} color={t.isDark ? '#FFFFFF' : ACCENT} />
                </TouchableOpacity>
            </View>

            <View style={styles.list}>
                {section.articles.slice(0, 3).map(item => (
                    <ArticleRow
                        key={item.id}
                        title={item.title}
                        excerpt={item.short_description}
                        thumbnail={item.thumbnail}
                        onPress={() => onArticlePress(item.id, section.id)}
                    />
                ))}
            </View>
        </View>
    );
};

// ── Screen ──────────────────────────────────────────────────────
const MFInvestorsDetail: React.FC<Props> = ({ navigation, route }) => {
    const t = useServicesTheme();
  const tabInset = useBottomTabsInset();
  const safeBottomInset = useSafeAreaInsets().bottom;
  const bottomInset = tabInset > 0 ? tabInset : safeBottomInset;

    const { categoryId } = route.params;

    const [activeTab, setActiveTab] = useState<Tab>(categoryId === 6 ? 'informed' : 'beginners');
    const [beginnersSections, setBeginnersSections] = useState<MFChildCategory[]>([]);
    const [informedSections, setInformedSections] = useState<MFChildCategory[]>([]);
    const [loading, setLoading] = useState(true);

    const copy = TAB_COPY[activeTab];
    const sections = activeTab === 'beginners' ? beginnersSections : informedSections;

    useEffect(() => {
        getMutualFundCategories()
            .then(cats => {
                setBeginnersSections(cats.find(c => c.id === 5)?.children ?? []);
                setInformedSections(cats.find(c => c.id === 6)?.children ?? []);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    return (
        <View style={[styles.safeArea, { backgroundColor: t.colors.background }]}>
            <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} backgroundColor={t.appTheme.card} />
            <OrderHeading title="Learn" />

            {loading ? (
                <View style={styles.loaderContainer}>
                    <ActivityIndicator size="large" color={ACCENT} />
                </View>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, { paddingBottom: 24 + bottomInset }]}>
                    <View style={styles.intro}>
                        <Text style={[styles.introTitle, { color: t.colors.textStrong }]}>{copy.title}</Text>
                        <Text style={[styles.introSub, { color: t.colors.muted }]}>{copy.subtitle}</Text>
                    </View>

                    <View style={styles.toggleWrap}>
                        <Tabs value={activeTab} onChange={setActiveTab} />
                    </View>

                    {sections.length === 0 ? (
                        <View style={styles.emptyWrap}>
                            <Text style={[styles.emptyText, { color: t.colors.muted }]}>No content available.</Text>
                        </View>
                    ) : (
                        sections.map(section => (
                            <SectionRow
                                key={section.id}
                                section={section}
                                onArticlePress={(articleId, sectionId) => navigation.navigate('ArticleDetails', { articleId, sectionId })}
                                onViewAll={(sectionId, sectionTitle) => navigation.navigate('MFSectionArticles', { sectionId, sectionTitle })}
                            />
                        ))
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default MFInvestorsDetail;

const styles = StyleSheet.create({
    safeArea: { flex: 1 },
    loaderContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scrollContent: { paddingBottom: 40 },

    intro: { paddingHorizontal: 16, paddingTop: 8 },
    introTitle: { fontSize: 22, lineHeight: 29, fontFamily: 'Manrope', fontWeight: '800' },
    introSub: { fontSize: 13.5, lineHeight: 19, fontFamily: 'Manrope', fontWeight: '500', marginTop: 4 },

    toggleWrap: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 22 },
    tabs: { flexDirection: 'row', borderRadius: 999, padding: 4 },
    tab: { flex: 1, minHeight: 42, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
    tabText: { fontSize: 14, fontFamily: 'Manrope', fontWeight: '700' },

    emptyWrap: { alignItems: 'center', paddingTop: 60 },
    emptyText: { fontSize: 14, fontFamily: 'Manrope', fontWeight: '500' },

    sectionRow: { marginBottom: 26 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12, gap: 12 },
    sectionTitle: { flex: 1, fontSize: 18, fontFamily: 'Manrope', fontWeight: '800' },
    viewAll: { flexDirection: 'row', alignItems: 'center' },
    viewAllText: { fontSize: 14, fontFamily: 'Manrope', fontWeight: '700', color: ACCENT },

    list: { paddingHorizontal: 16, gap: 12 },
});
