import React, { useMemo } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useAppTheme } from '../../../theme/ThemeContext';
import { FilterSidebar } from '../components/product/product_section/FilterSheet';
import { useCampaignListing } from '../../common/cms/CampaignListingControls';
import { campaignFilterCount, campaignPrice, campaignPriceBands, campaignSortOptions, defaultCampaignFilters, type CampaignFilters } from '../../common/cms/campaignListing';
import { searchCampaignProducts } from '../utils/searchCampaignProducts';
import type { normalizeProduct } from '../utils/normalizeProduct';

function getProductMetrics(product: ReturnType<typeof normalizeProduct>) {
  const rpPrice = campaignPrice(product.rp_price);
  const price = rpPrice > 0 ? rpPrice : campaignPrice(product.price);
  const originalPrice = campaignPrice(product.originalPrice);
  const discount = Number.parseFloat(product.discount);
  return {
    price,
    rating: Number(product.rating) || 0,
    discount: Number.isFinite(discount)
      ? discount
      : originalPrice > 0 && price < originalPrice
        ? Math.round(100 * (originalPrice - price) / originalPrice)
        : 0,
    brand: String(product.brand ?? product.brand_name ?? '').trim() || undefined,
  };
}

export function usePromotionProducts(
  products: ReturnType<typeof normalizeProduct>[],
) {
  const { theme } = useAppTheme();
  const [search, setSearch] = React.useState('');
  const [searchOpen, setSearchOpen] = React.useState(false);
  const toggleSearch = () => {
    if (searchOpen) setSearch('');
    setSearchOpen(!searchOpen);
  };
  const { results: filtered, ...listingControls } = useCampaignListing(products, getProductMetrics);
  const results = useMemo(() => searchCampaignProducts(filtered, search), [filtered, search]);
  const narrowing = Boolean(search.trim() || campaignFilterCount(listingControls.filters));
  const clear = () => {
    setSearch('');
    listingControls.setFilters(defaultCampaignFilters);
  };
  const { filters, sort, setSort, setFilters, brands } = listingControls;
  const [panel, setPanel] = React.useState<'sort' | 'price' | null>(null);
  const [draft, setDraft] = React.useState(filters);
  const [draftSort, setDraftSort] = React.useState(sort);
  const open = (key: 'sort' | 'price') => {
    Keyboard.dismiss();
    setDraft(filters);
    setDraftSort(sort);
    setPanel(key);
  };
  const option = <K extends keyof CampaignFilters,>(key: K, value: CampaignFilters[K], label: string) => ({
    id: String(value), label, checked: draft[key] === value,
    onPress: () => setDraft(previous => ({
      ...previous, [key]: previous[key] === value ? defaultCampaignFilters[key] : value,
    })),
  });
  const count = campaignFilterCount(filters);
  const controls = (
    <>
      {searchOpen && (
        <View style={[styles.search, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <MaterialIcons name="search" size={21} color={theme.secondaryText} />
          <TextInput autoFocus
            accessibilityLabel="Search products in this promotion"
            placeholder="Search products in this promotion"
            placeholderTextColor={theme.secondaryText}
            style={[styles.input, { color: theme.text }]}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            returnKeyType="search"
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Close search" hitSlop={10} onPress={toggleSearch}>
            <MaterialIcons name="close" size={20} color={theme.text} />
          </Pressable>
        </View>
      )}
      <View style={[styles.toolbar, { borderBottomColor: theme.border }]}>
        <Pressable accessibilityRole="button" onPress={() => open('sort')} style={styles.action}>
          <MaterialIcons name="sort" size={19} color={theme.text} />
          <Text style={[styles.label, { color: theme.text }]}>{sort === 'featured' ? 'Sort' : 'Sorted'}</Text>
        </Pressable>
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <Pressable accessibilityRole="button" onPress={() => open('price')} style={styles.action}>
          <MaterialIcons name="tune" size={19} color={theme.text} />
          <Text style={[styles.label, { color: theme.text }]}>Filter{count ? ` (${count})` : ''}</Text>
        </Pressable>
      </View>
      {panel && (
        <FilterSidebar
          visible
          initialKey={panel}
          onClose={() => setPanel(null)}
          onClear={() => { setFilters(defaultCampaignFilters); setSort('featured'); }}
          onApply={() => { setFilters(draft); setSort(draftSort); }}
          sections={[
            {
              key: 'sort', title: 'Sort By',
              options: campaignSortOptions.map(({ label, value }) => ({
                id: value, label: value === 'featured' ? 'Default order' : label, checked: draftSort === value, onPress: () => setDraftSort(value),
              })),
            },
            {
              key: 'price', title: 'Price',
              options: campaignPriceBands.slice(1).map(({ label }, index) => option('priceBand', index + 1, label)),
            },
            {
              key: 'rating', title: 'Ratings',
              options: [4, 3].map(value => option('rating', value, value + '\u2605 & above')),
            },
            {
              key: 'discount', title: 'Discount',
              options: [10, 25, 50].map(value => option('discount', value, value + '% or more')),
            },
            ...(brands.length ? [{
              key: 'brand', title: 'Brand',
              options: brands.map(brand => option('brand', brand, brand)),
            }] : []),
          ]}
        />
      )}
    </>
  );
  return {
    results, controls, clear, toggleSearch, hasFilters: count > 0,
    clearLabel: search ? 'Clear search and filters' : 'Clear filters',
    needsAllPages: !!panel || narrowing || listingControls.sort !== 'featured',
  };
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  action: { minHeight: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 5 },
  label: { fontWeight: '600', fontSize: 12 },
  divider: { width: 1, height: 18, marginHorizontal: 4 },
  search: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginVertical: 10,
    paddingHorizontal: 14, minHeight: 44, borderRadius: 22, borderWidth: 1, gap: 8,
  },
  input: { flex: 1, paddingVertical: 8, fontSize: 14 },
});
