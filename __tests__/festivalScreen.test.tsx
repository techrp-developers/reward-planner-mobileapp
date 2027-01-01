import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { Text } from 'react-native';
import FestivalHome from '../src/modules/common/cms/FestivalHome';
import FestivalScreen from '../src/modules/common/cms/FestivalScreen';

const mockNavigate = jest.fn();
let mockModule = 'product';
let mockData: unknown;
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ params: { module: mockModule, id: 9 } }),
  useIsFocused: () => true,
}));
jest.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: mockData }) }));
jest.mock('../src/config/cmsApiClient', () => ({ cmsApi: {} }));
jest.mock('../src/modules/ecommerce/api/ProductsByIdsAPI', () => ({}));
jest.mock('../src/modules/ecommerce/constants/product_cart/ProductCard', () => () => null);
jest.mock('../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ theme: { background: '#fff', text: '#111', secondaryText: '#222', card: '#fff' } }),
}));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View }));
jest.mock('react-native-vector-icons/MaterialIcons', () => () => null);
const collection = {
  id: 9,
  title: 'New Year',
  subtitle: 'Celebrate',
  ends: Date.now() + 600000,
  starts: 1,
  countdown: true,
  background: '#331155',
  accent: '#ffccaa',
  sections: [
    { layout: 'category', title: 'Popular', ids: [3] },
    { layout: 'rail', title: 'Picks', ids: [8] },
  ],
};
it('opens only the available products selected for each brand and poster', () => {
  mockModule='product';
  mockData={festival:{...collection,module:'product',pageType:'promotion',sections:[
    {layout:'brand',title:'Maple',image:'https://example.com/a.webp',ids:[8,12]},
    {layout:'banner',title:'Gift edit',image:'https://example.com/b.webp',ids:[7]},
  ]},items:[7,8].map(id=>({id,title:'Item',price:400,product:{id}}))};
  let r!: ReactTestRenderer;
  act(()=>{r=TestRenderer.create(<FestivalScreen/>);});
  for(const label of ['Shop Maple','Gift edit']){
    const button=r.root.findAll(node=>node.props.accessibilityLabel===label && typeof node.props.onPress==='function')[0];
    act(()=>button.props.onPress());
  }
  expect(mockNavigate).toHaveBeenCalledWith('ProductOffer',{productIds:[8],title:'Maple'});
  expect(mockNavigate).toHaveBeenCalledWith('ProductOffer',{productIds:[7],title:'Gift edit'});
  act(()=>r.unmount());
});

it.each(['product', 'service'] as const)(
  'opens the %s collection, category and selection and renders its detail',
  module => {
    mockModule = module;
    const festival = { ...collection, module };
    mockData = [festival];
    let r!: ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(<FestivalHome module={module} />);
    });
    const buttons = r.root.findAll(
      n => n.props.accessibilityRole === 'button' && typeof n.props.onPress === 'function',
    );
    expect(buttons.length).toBeGreaterThanOrEqual(3);
    act(() => {
      buttons.forEach(b => b.props.onPress());
    });
    expect(mockNavigate).toHaveBeenCalledWith('FestivalCollection', { module, id: 9 });
    expect(mockNavigate).toHaveBeenCalledWith(
      module === 'product' ? 'Category' : 'Government_Document_Screen',
      { categoryId: 3, title: 'Popular' },
    );
    expect(mockNavigate).toHaveBeenCalledWith(
      module === 'product' ? 'ProductOffer' : 'ServiceHomeSection',
      expect.objectContaining({ title: 'Picks' }),
    );
    act(() => r.unmount());
    mockData = {
      festival,
      items: [{ id: 8, title: 'Item', price: 400, ...(module === 'product' ? { product: { id: 8 } } : {}) }],
    };
    act(() => {
      r = TestRenderer.create(<FestivalScreen />);
    });
    const text = r.root
      .findAllByType(Text)
      .map(t => t.props.children)
      .flat()
      .join(' ');
    expect(text).toContain('Picks');
    expect(text).toContain('New Year');
    expect(text).toContain('Ends in');
    act(() => r.unmount());
  },
);
