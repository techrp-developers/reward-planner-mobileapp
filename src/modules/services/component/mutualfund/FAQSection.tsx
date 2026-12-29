import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../navigation/type';
import { getMutualFundCategories, type MFCategory } from '../../api/MutualFundAPI';
import { useServicesTheme } from '../../utils/useServicesTheme';

interface Props {
    navigation: NativeStackNavigationProp<HomeStackParamList>;
}

const FAQSection: React.FC<Props> = ({ navigation }) => {
  const { t: translateUi } = useTranslation('common');
    const servicesTheme = useServicesTheme();
    const [categories, setCategories] = useState<MFCategory[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getMutualFundCategories()
            .then(cats => {
                const faqCats = cats.filter(c => !c.has_children);
                setCategories(faqCats);
            })
            .catch(err => {
                console.error('[FAQSection] fetch error:', err);
                setCategories([]);
            })
            .finally(() => setLoading(false));
    }, []);

    const c = servicesTheme.colors;
    const link = servicesTheme.isDark ? '#FFFFFF' : '#3545A3';
    const renderCard = ({ item, index }: { item: MFCategory; index: number }) => (
        <TouchableOpacity
            style={[styles.card, { backgroundColor: c.surface, borderColor: c.borderSoft }]}
            activeOpacity={0.85}
            onPress={() =>
                navigation.navigate('FAQListing', {
                    categoryId: item.id.toString(),
                    categoryTitle: item.title,
                })
            }
        >
            <View style={[styles.iconTile, { backgroundColor: TILE_COLORS[index % TILE_COLORS.length] }]}>
                <MaterialCommunityIcons name={ICONS[index % ICONS.length]} size={22} color="#FFFFFF" />
            </View>
            <Text style={[styles.cardText, { color: c.textStrong }]} numberOfLines={3}>
                {item.title}
            </Text>
            <View style={styles.cardFoot}>
                <Text style={[styles.cardLink, { color: link }]}>Read answers</Text>
                <MaterialCommunityIcons name="arrow-right" size={14} color={link} />
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.headingBlock}>
                <Text style={[styles.heading, { color: c.textStrong }]}>{translateUi('common:faq')}</Text>
                <Text style={[styles.subheading, { color: c.muted }]}>Quick answers to what investors ask most.</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="small" color="#3545A3" style={styles.loader} />
            ) : (
                <FlatList
                    data={categories}
                    renderItem={renderCard}
                    keyExtractor={item => item.id.toString()}
                    numColumns={2}
                    columnWrapperStyle={styles.row}
                    scrollEnabled={false}
                />
            )}
        </View>
    );
};

const TILE_COLORS = ['#171F59', '#0F766E', '#B45309', '#BE123C', '#5B21B6', '#166534'];

const ICONS = [
    'book-open-page-variant-outline',
    'lightbulb-on-outline',
    'target',
    'chart-line',
    'shield-check-outline',
    'bank-outline',
];

export default FAQSection;

const styles = StyleSheet.create({
    container: { paddingBottom: 12 },
    headingBlock: { marginBottom: 14 },
    heading: { fontSize: 20, fontFamily: 'Manrope', fontWeight: '800' },
    subheading: { fontSize: 13.5, lineHeight: 19, fontFamily: 'Manrope', fontWeight: '500', marginTop: 4 },
    loader: { marginTop: 16 },
    row: { gap: 12, marginBottom: 12 },
    card: {
        flex: 1,
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
        padding: 14,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 2,
    },
    iconTile: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    cardText: { flex: 1, fontSize: 14.5, lineHeight: 20, fontFamily: 'Manrope', fontWeight: '700', minHeight: 40 },
    cardFoot: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 },
    cardLink: { fontSize: 12.5, fontFamily: 'Manrope', fontWeight: '700', color: '#3545A3' },
});
