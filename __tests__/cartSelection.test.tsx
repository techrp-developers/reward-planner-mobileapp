import React from 'react';
import { act, create } from 'react-test-renderer';
import {
  ProductSelectionProvider,
  useCartSelection,
} from '../src/modules/common/CartSelection';
import { fetchCartSummary } from '../src/modules/ecommerce/api/CartApi';
import {
  fetchCheckoutCart,
  addCartOrder,
} from '../src/modules/ecommerce/api/CheckoutApi';
import {
  getCheckoutPreview,
  placeCartOrder,
} from '../src/modules/services/api/CartAPI';
import productApi from '../src/modules/common/auth/api/axios';
import axios from 'axios';

jest.mock('../src/modules/common/auth/api/axios', () => ({
  get: jest.fn(),
  post: jest.fn(),
}));
jest.mock('axios', () => ({ get: jest.fn(), post: jest.fn() }));
jest.mock('../src/modules/common/auth/api/AuthAPI', () => ({
  getAuthHeaders: async () => ({}),
}));
jest.mock('../src/modules/services/api/api', () => ({
  BASE_API_URL: 'https://example.invalid/v1',
}));
jest.mock('../src/theme/ThemeContext', () => ({}));
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

test('all, partial and empty selection survive the product address screen change', async () => {
  let state!: ReturnType<typeof useCartSelection>;
  function Cart() {
    state = useCartSelection(['7', '12'], true);
    return null;
  }
  const view = (key: string) => (
    <ProductSelectionProvider>
      <Cart key={key} />
    </ProductSelectionProvider>
  );
  let root!: ReturnType<typeof create>;
  await act(async () => {
    root = create(view('no address'));
  });
  expect(state.all).toBe(true);
  await act(async () => state.toggle('7'));
  await act(async () => root.update(view('with address')));
  expect(state.checked('7')).toBe(false);
  expect(state.count).toBe(1);
  await act(async () => state.toggleAll());
  expect(state.count).toBe(2);
  await act(async () => state.toggleAll());
  expect(state.count).toBe(0);
  await act(async () => root.unmount());
});

test('both carts send the exact preview IDs to place order', async () => {
  const ids = [7, 12];
  for (const api of [productApi, axios]) {
    (api.get as jest.Mock).mockResolvedValue({ data: { data: {} } });
    (api.post as jest.Mock).mockResolvedValue({ data: { success: true } });
  }
  await fetchCartSummary(false, ids);
  await fetchCheckoutCart(false, 8, 'cheapest', ids);
  await getCheckoutPreview(0, ids);
  await addCartOrder({
    cart_item_ids: ids,
    address_id: 8,
    expected_total: 100,
    expected_redeemable: 0,
    use_rewards: false,
  });
  await placeCartOrder({ cart_item_ids: ids, address_id: 8 });
  expect(productApi.get).toHaveBeenCalledTimes(2);
  expect(axios.get).toHaveBeenCalledTimes(1);
  for (const api of [productApi, axios]) {
    for (const call of (api.get as jest.Mock).mock.calls)
      expect(call[1].params.cart_item_ids).toBe('7,12');
    expect((api.post as jest.Mock).mock.calls[0][1].cart_item_ids).toEqual(ids);
  }
});
