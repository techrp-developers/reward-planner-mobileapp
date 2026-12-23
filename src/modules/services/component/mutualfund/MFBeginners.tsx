import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../navigation/type';
import {
    getMutualFundCategories,
    type MFArticleSummary,
} from '../../api/MutualFundAPI';
import ArticleRow from './ArticleRow';
import { useServicesTheme } from '../../utils/useServicesTheme';


const BEGINNERS_CATEGORY_ID = 5;

type SliderArticle = MFArticleSummary & { sectionId: number };

interface Props {
    navigation: NativeStackNavigationProp<HomeStackParamList, 'MutualFundCalculators'>;
}

const MFBeginners: React.FC<Props> = ({ navigation }) => {
  const { t: translateUi } = useTranslation('common');
    const servicesTheme = useServicesTheme();
    const [articles, setArticles] = useState<SliderArticle[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getMutualFundCategories()
            .then(cats => {
                const target = cats.find(c => c.id === BEGINNERS_CATEGORY_ID);
                if (!target) return;
                const flat: SliderArticle[] = [];
                for (const child of target.children) {
                    for (const article of child.articles) {
                        flat.push({ ...article, sectionId: child.id });
                    }
                }
                setArticles(flat);
            })
            .catch(err => {
                console.error('[MFBeginners] fetch error:', err);
                setArticles([]);
            })
            .finally(() => setLoading(false));
    }, []);


    const renderItem = (item: SliderArticle) => (
        <ArticleRow
            key={item.id}
            title={item.title}
            excerpt={item.short_description}
            thumbnail={item.thumbnail}
            tag="Mutual funds"
            onPress={() => navigation.navigate('ArticleDetails', { articleId: item.id, sectionId: item.sectionId })}
        />
    );

    if (loading) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="small" color="#3545A3" />
            </View>
        );
    }

    if (articles.length === 0) return null;

    return (
        <View style={styles.section}>
            <View style={styles.header}>
                <View style={styles.headerRow}>
                    <Text style={[styles.sectionTitle, { color: servicesTheme.colors.textStrong }]} numberOfLines={1}>Start Your Mutual Fund Journey</Text>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('MFInvestorsDetail', { categoryId: BEGINNERS_CATEGORY_ID })}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={styles.viewAllLink}
                    >
                        <Text style={[styles.viewAllText, { color: servicesTheme.isDark ? '#FFFFFF' : '#3545A3' }]}>{translateUi('common:viewAll')}</Text>
                        <MaterialCommunityIcons name="chevron-right" size={18} color={servicesTheme.isDark ? '#FFFFFF' : '#3545A3'} />
                    </TouchableOpacity>
                </View>
                <Text style={[styles.sectionSubtitle, { color: servicesTheme.colors.muted }]}>New to mutual funds? Simple guides to begin investing with confidence.</Text>
            </View>

            <View style={styles.list}>{articles.slice(0, 3).map(renderItem)}</View>
        </View>
    );
};

export default MFBeginners;

const styles = StyleSheet.create({
    loaderContainer: { height: 80, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
    section: { marginBottom: 24 },
    header: { marginBottom: 14 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    sectionTitle: { flex: 1, fontSize: 18, fontFamily: 'Manrope', fontWeight: '800' },
    sectionSubtitle: { fontSize: 13.5, fontFamily: 'Manrope', fontWeight: '500', lineHeight: 19, marginTop: 4 },
    viewAllLink: { flexDirection: 'row', alignItems: 'center' },
    viewAllText: { fontSize: 14, fontFamily: 'Manrope', fontWeight: '700', color: '#3545A3' },
    list: { gap: 12 },
});
