import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    StyleSheet,
    StatusBar,
    ActivityIndicator,
} from 'react-native';
import ArticleRow from './ArticleRow';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getSectionContent, type MFArticleDetails } from '../../api/MutualFundAPI';
import type { HomeStackParamList } from '../../navigation/type';
import { useServicesTheme } from '../../utils/useServicesTheme';


type SectionArticlesRoute = RouteProp<HomeStackParamList, 'MFSectionArticles'>;

const ACCENT = '#3545A3';

function MFSectionArticles() {
    const route = useRoute<SectionArticlesRoute>();
    const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
    const servicesTheme = useServicesTheme();
  const tabInset = useBottomTabsInset();
  const safeBottomInset = useSafeAreaInsets().bottom;
  const bottomInset = tabInset > 0 ? tabInset : safeBottomInset;

    const { sectionId, sectionTitle } = route.params;
    const accent = ACCENT;

    const [articles, setArticles] = useState<MFArticleDetails[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getSectionContent(sectionId)
            .then(content => setArticles(content.articles))
            .catch(() => setArticles([]))
            .finally(() => setLoading(false));
    }, [sectionId]);

    const renderItem = ({ item }: { item: MFArticleDetails }) => (
        <ArticleRow
            title={item.title}
            excerpt={item.short_description}
            thumbnail={item.thumbnail}
            onPress={() => navigation.navigate('ArticleDetails', { articleId: item.id, sectionId })}
        />
    );

    return (
        <View style={[styles.safe, { backgroundColor: servicesTheme.colors.background }]}>
            <StatusBar barStyle={servicesTheme.isDark ? 'light-content' : 'dark-content'} backgroundColor={servicesTheme.appTheme.card} />
            <OrderHeading title={sectionTitle} />

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={accent} />
                </View>
            ) : articles.length === 0 ? (
                <View style={styles.center}>
                    <Text style={[styles.emptyText, { color: servicesTheme.colors.muted }]}>No articles found.</Text>
                </View>
            ) : (
                <FlatList
                    data={articles}
                    renderItem={renderItem}
                    keyExtractor={item => item.id.toString()}
                    ItemSeparatorComponent={Separator}
                    contentContainerStyle={[styles.listContent, { paddingBottom: 24 + bottomInset }]}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
}

export default MFSectionArticles;

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
    safe: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    emptyText: { fontSize: 14, fontFamily: 'Manrope', fontWeight: '500' },
    listContent: { padding: 16, paddingTop: 8, paddingBottom: 40 },
    separator: { height: 12 },
});
