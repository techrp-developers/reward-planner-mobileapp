import React, { useEffect, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import { searchSchemes, toMFError, type MFScheme } from '../../../api/MutualFundInvestAPI';
import { Card, ErrorBox, Loading, MFScreen, Muted, inr, useMF } from './ui';

const PAGE = 20;

export default function MFSchemesScreen() {
  const t = useMF();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<MFScheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (term: string, offset: number) => {
    setLoading(true);
    try {
      const rows = await searchSchemes({ search: term.trim() || undefined, limit: PAGE, offset });
      setItems(prev => (offset ? [...prev, ...rows] : rows));
      setMore(rows.length === PAGE);
      setError(null);
    } catch (e) { setError(toMFError(e, 'Unable to load funds.').message); } finally { setLoading(false); }
  };

  // Debounced search.
  useEffect(() => {
    const id = setTimeout(() => load(query, 0), 350);
    return () => clearTimeout(id);
  }, [query]);

  return (
    <MFScreen title="Explore funds" scroll={false}>
      <TextInput
        value={query} onChangeText={setQuery} placeholder="Search fund name or ISIN" placeholderTextColor={t.colors.subtle}
        style={{ borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: t.colors.text, borderColor: t.colors.border, backgroundColor: t.colors.surface }}
      />
      {error ? <ErrorBox message={error} onRetry={() => load(query, 0)} /> : null}
      <FlatList
        data={items}
        keyExtractor={i => i.scheme_code}
        contentContainerStyle={{ gap: 10, paddingTop: 4 }}
        onEndReachedThreshold={0.4}
        onEndReached={() => { if (more && !loading) load(query, items.length); }}
        ListEmptyComponent={loading ? <Loading /> : <Muted>No funds found. Fund data may not have been synced yet.</Muted>}
        ListFooterComponent={loading && items.length ? <Loading /> : null}
        renderItem={({ item }) => {
          const blocked = String(item.purchase_allowed || '').toUpperCase() === 'N';
          return (
            <Card onPress={blocked ? undefined : () => navigation.navigate('MFBuy', { scheme: item })} style={blocked ? { opacity: 0.5 } : undefined}>
              <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 14 }}>{item.scheme_name}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Muted>{item.scheme_type || item.amc_code || item.scheme_code}</Muted>
                <Muted>{blocked ? 'Not open for purchase' : `Min ${inr(item.min_purchase_amount)}`}</Muted>
              </View>
            </Card>
          );
        }}
      />
    </MFScreen>
  );
}
