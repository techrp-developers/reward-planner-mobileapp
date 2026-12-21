import React, { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    Image,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    StatusBar,
    ActivityIndicator,
    Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import RenderHtml from 'react-native-render-html';
import { getSectionContent, type MFArticleDetails } from '../../api/MutualFundAPI';
import type { HomeStackParamList } from '../../navigation/type';
import { useServicesTheme } from '../../utils/useServicesTheme';

const { width } = Dimensions.get('window');

type ArticleDetailsRouteProp = RouteProp<HomeStackParamList, 'ArticleDetails'>;

function ArticleDetails() {
    const route = useRoute<ArticleDetailsRouteProp>();
    const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
    const servicesTheme = useServicesTheme();
    const tabInset = useBottomTabsInset();
    const safeBottom = useSafeAreaInsets().bottom;
    const bottomInset = tabInset > 0 ? tabInset : safeBottom;
    const { articleId, sectionId } = route.params;

    const [article, setArticle] = useState<MFArticleDetails | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getSectionContent(sectionId)
            .then(content => {
                const found = content.articles.find(a => a.id === articleId);
                setArticle(found ?? null);
            })
            .catch(() => setArticle(null))
            .finally(() => setLoading(false));
    }, [articleId, sectionId]);

    const themedHtmlStyles = useMemo(() => ({
        h2: { ...htmlTagStyles.h2, color: servicesTheme.colors.textStrong },
        h3: { ...htmlTagStyles.h3, color: servicesTheme.colors.text },
        p: { ...htmlTagStyles.p, color: servicesTheme.colors.muted },
        li: { ...htmlTagStyles.li, color: servicesTheme.colors.muted },
        strong: { ...htmlTagStyles.strong, color: servicesTheme.colors.textStrong },
        em: { ...htmlTagStyles.em, color: servicesTheme.colors.subtle },
    }), [servicesTheme.colors.muted, servicesTheme.colors.subtle, servicesTheme.colors.text, servicesTheme.colors.textStrong]);

    return (
        <View style={[styles.safe, { backgroundColor: servicesTheme.colors.background }]}>
            <StatusBar barStyle={servicesTheme.isDark ? 'light-content' : 'dark-content'} backgroundColor={servicesTheme.appTheme.card} />
            <OrderHeading title="Article" />

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={servicesTheme.colors.primary} />
                </View>
            ) : !article ? (
                <View style={styles.center}>
                    <Text style={[styles.errorText, { color: servicesTheme.colors.muted }]}>Article not found.</Text>
                </View>
            ) : (
                <ScrollView
                    style={styles.flex}
                    contentContainerStyle={[styles.scroll, { paddingBottom: 90 + bottomInset }]}
                    showsVerticalScrollIndicator={false}
                >
                    <Image
                        source={{ uri: article.banner_image }}
                        style={styles.banner}
                        resizeMode="contain"
                    />

                    <View style={styles.content}>
                        <Text style={[styles.title, { color: servicesTheme.colors.textStrong }]}>{article.title}</Text>
                        <Text style={[styles.shortDesc, { color: servicesTheme.colors.muted }]}>{article.short_description}</Text>
                        <View style={[styles.divider, { backgroundColor: servicesTheme.colors.divider }]} />

                        <RenderHtml
                            contentWidth={width - 32}
                            source={{ html: article.article_content }}
                            tagsStyles={themedHtmlStyles}
                            renderersProps={{
                                img: { enableExperimentalPercentWidth: true },
                            }}
                        />

                    </View>
                </ScrollView>
            )}

            {article ? (
                <View pointerEvents="box-none" style={[styles.floatWrap, { bottom: 14 + bottomInset }]}>
                    <TouchableOpacity style={styles.ctaBtn} activeOpacity={0.88} onPress={() => navigation.navigate('MFInvestHome')}>
                        <MaterialCommunityIcons name="trending-up" size={18} color="#FFFFFF" />
                        <Text style={styles.ctaText}>Ready to invest</Text>
                        <MaterialCommunityIcons name="arrow-right" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>
            ) : null}
        </View>
    );
}

export default ArticleDetails;

const htmlTagStyles = {
    h2: {
        fontSize: 16,
        fontWeight: '700' as const,
        color: '#1F2937',
        marginTop: 20,
        marginBottom: 8,
    },
    h3: {
        fontSize: 14,
        fontWeight: '700' as const,
        color: '#374151',
        marginTop: 14,
        marginBottom: 6,
    },
    p: {
        fontSize: 14,
        color: '#4B5563',
        lineHeight: 22,
        marginBottom: 10,
    },
    li: {
        fontSize: 14,
        color: '#4B5563',
        lineHeight: 22,
    },
    strong: {
        fontWeight: '700' as const,
        color: '#1F2937',
    },
    em: {
        fontSize: 12,
        color: '#9CA3AF',
    },
};

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    errorText: {
        fontSize: 14,
        color: '#6B7280',
    },
    scroll: {
        paddingBottom: 48,
    },
    banner: {
        width: '100%',
        height: 240,
        backgroundColor: '#E5E7EB',
    },
    content: {
        padding: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: '#111827',
        lineHeight: 28,
        marginBottom: 10,
    },
    shortDesc: {
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 21,
        marginBottom: 14,
    },
    divider: {
        height: 1,
        backgroundColor: '#F0F0F0',
        marginBottom: 16,
    },
    flex: { flex: 1 },
    floatWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
    ctaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        height: 46,
        paddingHorizontal: 20,
        borderRadius: 23,
        backgroundColor: '#3545A3',
        shadowColor: '#080B26',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 6,
    },
    ctaText: { fontSize: 15, fontFamily: 'Manrope', fontWeight: '700', color: '#FFFFFF' },
});
