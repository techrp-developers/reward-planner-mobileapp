import { defaultCampaignFilters, filterCampaignItems } from '../src/modules/common/cms/campaignListing';
import { searchCampaignProducts } from '../src/modules/ecommerce/utils/searchCampaignProducts';

const sale = [
  { product_name: 'Travel bag', brand: 'Atlas' },
  { product_name: 'Laptop bag', brand: 'Atlas' },
  { product_name: 'Watch', brand: 'Nova' },
];

it('searches only the current sale by product and brand', () => {
  expect(searchCampaignProducts(sale, '  ATLAS   travel ')).toEqual([sale[0]]);
  expect(searchCampaignProducts(sale.slice(1), 'travel')).toEqual([]);
});

it('preserves filters and sort order when searching and clearing search', () => {
  const offers = sale.map((item, index) => ({
    item, metrics: { price: 900 - index * 200, rating: 4, discount: 10, brand: item.brand },
  }));
  const filtered = filterCampaignItems(offers, { ...defaultCampaignFilters, brand: 'Atlas' }, 'price-low');
  expect(searchCampaignProducts(filtered, 'bag')).toEqual([sale[1], sale[0]]);
  expect(searchCampaignProducts(filtered, 'watch')).toEqual([]);
  expect(searchCampaignProducts(filtered, '  ')).toBe(filtered);
});
