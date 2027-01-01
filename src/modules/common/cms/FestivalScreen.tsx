import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useQuery } from '@tanstack/react-query';
import { useAppTheme } from '../../../theme/ThemeContext';
import { fetchProductsByIds } from '../../ecommerce/api/ProductsByIdsAPI';
import ProductCard from '../../ecommerce/constants/product_cart/ProductCard';
import { normalizeProduct } from '../../ecommerce/utils/normalizeProduct';
import {
  festivalDetail,
  ink,
  remaining,
  selectListings,
  type Festival,
  type FestivalParams,
  type Listing,
} from './festival';

async function load(params: FestivalParams) {
  const festival = await festivalDetail(params);
  if (params.module === 'service') return { festival, items: festival.services ?? [] };
  const ids = festival.sections.flatMap(s => (s.layout === 'category' ? [] : s.ids));
  const products = await fetchProductsByIds(ids);
  const items: Listing[] = products.map(raw => {
    const product = normalizeProduct({
      ...raw,
      id: raw.product_id ?? raw.id,
      title: raw.title || raw.product_name,
      brand: raw.brand || raw.brand_name,
      originalPrice: raw.originalPrice ?? raw.original_sale_price ?? raw.original_price ?? raw.mrp,
    });
    const amount = Number(product.rp_price) > 0 ? Number(product.rp_price) : Number(product.price);
    return {
      id: Number(product.id),
      title: product.title || '',
      product,
      price: Number.isFinite(amount) ? amount : null,
    };
  });
  return { festival, items };
}

function Clock({ festival }: { festival: Festival }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <Text style={[styles.clock, { color: ink(festival.accent), backgroundColor: festival.accent }]}>
      Ends in {remaining(festival.ends, now)}
    </Text>
  );
}

export default function FestivalScreen() {
  const { params } = useRoute<RouteProp<{ FestivalCollection: FestivalParams }, 'FestivalCollection'>>();
  const navigation = useNavigation<any>();
  const { theme } = useAppTheme();
  const query = useQuery({
    queryKey: ['festival', params.module, params.id],
    queryFn: () => load(params),
    refetchInterval: 60000,
    retry: 1,
  });
  const festival = query.data?.festival;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!festival) return;
    const delay = festival.ends - Date.now();
    if (delay <= 0) {
      setNow(Date.now());
      return;
    }
    const timer = setTimeout(() => setNow(Date.now()), Math.min(delay + 10, 2147483647));
    return () => clearTimeout(timer);
  }, [festival, now]);
  const unavailable =
    (query.error as { response?: { status?: number } })?.response?.status === 404 ||
    (festival && festival.ends <= now);
  const [search, setSearch] = useState(false);
  const color = festival ? ink(festival.background) : theme.text;
  const backgroundColor = festival?.background || theme.background;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor }}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          onPress={() => navigation.goBack()}
        >
          <MaterialIcons name="arrow-back" color={color} size={24} />
        </Pressable>
        <Text numberOfLines={1} style={[styles.navTitle, { color }]}>
          {festival?.title || 'Festival collection'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search collection"
          hitSlop={8}
          onPress={() => setSearch(!search)}
        >
          <MaterialIcons name={search ? 'close' : 'search'} size={24} color={color} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cart"
          hitSlop={8}
          onPress={() => navigation.navigate(params.module === 'product' ? 'Cart' : 'CartScreen')}
        >
          <MaterialIcons name="shopping-cart" size={23} color={color} />
        </Pressable>
      </View>
      {query.data && !unavailable ? (
        <Collection key={params.module + params.id} {...query.data} search={search} />
      ) : (
        <View style={styles.empty}>
          <Text style={{ color }}>
            {unavailable
              ? 'This festival is no longer available.'
              : query.isLoading
              ? 'Loading collection…'
              : 'Could not load the collection.'}
          </Text>
          {!query.isLoading && (
            <Pressable onPress={() => (unavailable ? navigation.goBack() : query.refetch())}>
              <Text style={{ color, fontWeight: '700', padding: 15 }}>
                {unavailable ? 'Go back' : 'Try again'}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

function Collection({
  festival: f,
  items,
  search,
}: {
  festival: Festival;
  items: Listing[];
  search: boolean;
}) {
  const navigation = useNavigation<any>();
  const { theme } = useAppTheme();
  const { width } = useWindowDimensions();
  const [term, setTerm] = useState('');
  const [order, setOrder] = useState(0);
  const [max, setMax] = useState<number | null>(null);
  const [prices, setPrices] = useState(false);
  const color = ink(f.background);
  const text = { color: theme.text };
  const categories = f.sections.filter(s => s.layout === 'category');
  const byId = useMemo(() => new Map(items.map(item => [Number(item.id), item])), [items]);
  const brands = f.sections.filter(s => s.layout === 'brand' && s.ids.some(id => byId.has(id)));
  const promotion = f.pageType === 'promotion';
  const filtered = selectListings(items, search ? term : '', max, order);
  const cardWidth = (width - 42) / 2;
  const isProduct = f.module === 'product';
  const card = (item: Listing, size: number) =>
    item.product ? (
      <ProductCard
        key={item.id}
        item={item.product}
        cardWidth={size}
        shouldLoadImage
        onProductPress={(productId, product) =>
          navigation.navigate('ProductDescription', { productId, variantId: product.variant_id })
        }
      />
    ) : (
      <Pressable
        key={item.id}
        accessibilityRole="button"
        style={[styles.service, { width: size, backgroundColor: theme.card }]}
        onPress={() => navigation.navigate('ServiceDescription', { serviceId: item.id, title: item.title })}
      >
        <View style={[styles.picture, { backgroundColor: f.background + '15' }]}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.serviceImage} resizeMode="contain" />
          ) : (
            <MaterialIcons name="work-outline" size={38} color={theme.secondaryText} />
          )}
        </View>
        <Text style={[styles.serviceTitle, text]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={[styles.amount, text]}>
          {item.enquiry
            ? 'Enquire now'
            : item.price != null
            ? (item.from ? 'From ' : '') + '₹' + Number(item.price).toLocaleString('en-IN')
            : 'View details'}
        </Text>
      </Pressable>
    );
  const chip = (label: string, selected: boolean, press: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={press}
      style={[
        styles.chip,
        { backgroundColor: selected ? f.background : theme.card, borderColor: theme.secondaryText + '55' },
      ]}
    >
      <Text style={{ color: selected ? color : theme.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
  const openSelection = (ids: number[], title: string) => {
    const available = ids.filter(id => byId.has(id));
    if (!available.length) return;
    if (isProduct) navigation.navigate('ProductOffer', { productIds: available, title });
    else navigation.navigate('ServiceHomeSection', { serviceIds: available, title });
  };
  const header = (
    <View>
      {!search && (
        <>
          <View style={[styles.hero, { backgroundColor: f.background }]}>
            {!!f.image && <Image source={{ uri: f.image }} style={styles.art} />}
            {promotion ? <Text style={[styles.kicker, { color: ink(f.accent), backgroundColor: f.accent }]}>SPECIAL OFFERS</Text> :
            <Text style={[styles.ornament, { color }]}>✧　 ✦　 ✧</Text>}
            <Text style={[styles.title, { color }]}>{f.title}</Text>
            {!!f.subtitle && <Text style={[styles.sub, { color }]}>{f.subtitle}</Text>}
            {f.countdown && <Clock festival={f} />}
          </View>
          {!!brands.length && (
            <View>
              <Text style={[styles.heading, text]}>Shop by brand</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                {brands.map((brand, index) => (
                  <Pressable key={index} accessibilityRole="button" accessibilityLabel={'Shop ' + brand.title}
                    style={styles.brand} onPress={() => openSelection(brand.ids, brand.title)}>
                    <View style={[styles.logoRing, {borderColor: f.accent}]}>
                      <Image resizeMode="contain" source={{uri: brand.image}} style={styles.logo}/>
                    </View>
                    <Text style={[styles.categoryText, text]} numberOfLines={2}>{brand.title}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
          {!!categories.length && (
            <>
              <Text style={[styles.heading, text]}>
                {isProduct ? 'Shop by category' : 'Explore services'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.strip}
              >
                {categories.map((s, i) => (
                  <Pressable
                    key={i}
                    style={styles.category}
                    accessibilityRole="button"
                    onPress={() =>
                      navigation.navigate(isProduct ? 'Category' : 'Government_Document_Screen', {
                        categoryId: s.ids[0],
                        title: s.title,
                      })
                    }
                  >
                    <View style={[styles.icon, { backgroundColor: f.accent }]}>
                      {s.image ? (
                        <Image style={styles.icon} source={{ uri: s.image }} />
                      ) : (
                        <Text style={[styles.initial, { color: ink(f.accent) }]}>{s.title.charAt(0)}</Text>
                      )}
                    </View>
                    <Text numberOfLines={2} style={[styles.categoryText, text]}>
                      {s.title}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          )}
          {f.sections.map((s, i) => {
            if (s.layout === 'category' || s.layout === 'brand') return null;
            const rows = s.ids.map(id => byId.get(id)).filter((v): v is Listing => !!v);
            if (!rows.length) return null;
            const open = () => openSelection(s.ids, s.title);
            if (s.layout === 'banner') return (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={s.title}
                onPress={open} style={[styles.promo, {backgroundColor:f.background}]}>
                <Image source={{uri:s.image}} style={styles.art}/>
                <View style={styles.caption}>
                  <Text numberOfLines={2} style={[styles.captionTitle, {color}]}>{s.title}</Text>
                  <View style={[styles.arrow, {backgroundColor:f.accent}]}>
                    <MaterialIcons name="arrow-forward" size={20} color={ink(f.accent)}/>
                  </View>
                </View>
              </Pressable>
            );
            return (
              <View key={i}>
                <View style={styles.sectionBar}>
                  <Text style={[styles.heading, text, { flex: 1 }]}>{s.title}</Text>
                  <Pressable onPress={open} accessibilityRole="button">
                    <Text style={[styles.viewAll, text]}>View all →</Text>
                  </Pressable>
                </View>
                {!!s.image && (
                  <Pressable onPress={open} style={styles.sectionArt}>
                    <Image source={{ uri: s.image }} style={styles.art} />
                  </Pressable>
                )}
                {s.layout === 'grid' ? (
                  <View style={styles.grid}>{rows.slice(0, 4).map(item => card(item, cardWidth))}</View>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.strip}
                  >
                    {rows.slice(0, 8).map(item => card(item, Math.min(190, width * 0.43)))}
                  </ScrollView>
                )}
              </View>
            );
          })}
        </>
      )}
      {search && (
        <TextInput
          autoFocus
          placeholder="Search this collection"
          placeholderTextColor={theme.secondaryText}
          value={term}
          onChangeText={setTerm}
          style={[styles.input, text, { backgroundColor: theme.card }]}
        />
      )}
      {!!items.length && (
        <>
          <Text style={[styles.heading, text]}>{promotion ? 'All' : 'All festival'} {isProduct ? 'deals' : 'services'}</Text>
          <ScrollView horizontal contentContainerStyle={styles.strip} showsHorizontalScrollIndicator={false}>
            {chip(order === 1 ? 'Price ↑' : order === -1 ? 'Price ↓' : 'Sort by price', !!order, () =>
              setOrder(order === 0 ? 1 : order === 1 ? -1 : 0),
            )}
            {chip(max ? 'Up to ₹' + max : 'Price filter', prices || !!max, () => setPrices(!prices))}
            {(!!max || !!order) &&
              chip('Reset', false, () => {
                setOrder(0);
                setMax(null);
                setPrices(false);
              })}
          </ScrollView>
          {prices && (
            <ScrollView horizontal contentContainerStyle={styles.strip}>
              {[499, 999, 1999, 4999].map(n =>
                chip('≤ ₹' + n, n === max, () => {
                  setMax(n === max ? null : n);
                  setPrices(false);
                }),
              )}
            </ScrollView>
          )}
        </>
      )}
    </View>
  );
  return (
    <FlatList
      key={search ? 'search' : 'browse'}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: 120 }}
      keyboardShouldPersistTaps="handled"
      data={filtered}
      numColumns={2}
      columnWrapperStyle={styles.grid}
      ListHeaderComponent={header}
      keyExtractor={item => String(item.id)}
      renderItem={({ item }) => card(item, cardWidth)}
      ListEmptyComponent={
        items.length || !categories.length || search ? (
          <Text style={[styles.message, text]}>
            {items.length ? 'No matches. Try another search or price.' : 'No items available right now.'}
          </Text>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 18, height: 54 },
  navTitle: { flex: 1, fontWeight: '700', fontSize: 17 },
  hero: {
    alignItems: 'center',
    paddingBottom: 26,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  art: { width: '100%', aspectRatio: 2.5 },
  kicker: {fontSize:10, letterSpacing:1.8, fontWeight:'800', marginTop:18, marginBottom:4, paddingVertical:6, paddingHorizontal:14, borderRadius:15, overflow:'hidden'},
  brand: { width: 84, alignItems: 'center', gap: 7 },
  logoRing: { width:78, height:78, borderRadius:39, borderWidth:2, backgroundColor:'white', alignItems:'center', justifyContent:'center' },
  logo: { width:60, height:60, borderRadius:14 },
  promo: {borderRadius:20, marginHorizontal:15, marginTop:18, overflow:'hidden'},
  caption: {flexDirection:'row', alignItems:'center', gap:12, paddingVertical:12, paddingHorizontal:16},
  captionTitle: {flex:1, fontSize:17, fontWeight:'700'},
  arrow: {width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center'},
  ornament: { fontSize: 16, marginTop: 14, opacity: 0.8 },
  title: {
    fontSize: 30,
    letterSpacing: -0.8,
    fontWeight: '800',
    textAlign: 'center',
    marginHorizontal: 18,
    marginTop: 6,
  },
  sub: { fontSize: 16, fontWeight: '500', textAlign: 'center', marginTop: 5, marginHorizontal: 18 },
  clock: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
    overflow: 'hidden',
    marginTop: 16,
  },
  heading: {
    fontWeight: '800',
    fontSize: 19,
    letterSpacing: -0.45,
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 14,
  },
  strip: { paddingHorizontal: 15, gap: 12, paddingBottom: 10 },
  category: { width: 74, alignItems: 'center', gap: 7 },
  icon: { height: 60, width: 60, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  initial: { fontWeight: '800', fontSize: 23 },
  categoryText: { fontSize: 12, textAlign: 'center', fontWeight: '600' },
  sectionBar: { flexDirection: 'row', alignItems: 'center' },
  viewAll: { fontSize: 13, fontWeight: '700', padding: 15, marginTop: 10 },
  sectionArt: { borderRadius: 16, overflow: 'hidden', marginHorizontal: 15, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 15, gap: 12, marginBottom: 12 },
  service: { overflow: 'hidden', borderRadius: 18, borderWidth: 1, borderColor: '#9586aa35', padding: 8 },
  picture: { aspectRatio: 1.35, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  serviceImage: { width: '88%', height: '88%' },
  serviceTitle: { fontSize: 14, fontWeight: '600', margin: 6, minHeight: 36 },
  amount: { fontSize: 15, fontWeight: '800', marginHorizontal: 6, marginBottom: 6 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1 },
  input: {
    margin: 16,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#9586aa55',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  message: { padding: 28, textAlign: 'center' },
});
