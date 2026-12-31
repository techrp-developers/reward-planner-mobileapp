// src/navigation/types.ts
import type { NavigatorScreenParams } from '@react-navigation/native';

export type ProductCollectionSource =
  | 'all'
  | 'bestSellers'
  | 'newArrivals'
  | 'mostViewed'
  | 'recommended'
  | 'recent'
  | 'topRated';

export type HomeStackParamList = {
  FestivalCollection: import('../../common/cms/festival').FestivalParams;
  Home: undefined;
  Department: { section: 'men' | 'women' | 'kids'; title: string };
  BrandProducts: { brandName: string };
  Category: {
    categoryId: number | string;
    title: string;
    subcategoryId?: number | string;
    subcategoryTitle?: string;
  };
  ProductDescription: {
    productId: number | string;
    variantId?: number | string;
    campaignId?: number | string;
    contentId?: number | string;
  };
  Cart: undefined;
  AddressSelect: { fromCart?: boolean; manageOnly?: boolean } | undefined;
  WithAddress: undefined;
  WalletHistory: undefined;
  Coupan: undefined;
  CategoriesScreen: undefined;
  OrderReceipt:  undefined;
  Explore : undefined;
  ProductScreen: { source: ProductCollectionSource; title?: string; search?: string } | undefined;
  CampaignProducts: { campaignId?: number | string; contentId?: number | string; imageId?: number; title: string };
  FeaturedCampaignProducts: { campaignId: number | string; title: string };
  /** Admin-picked products by ID (banner / splash with 2+ products), shown in that order. */
  ProductOffer: { productIds: number[]; title: string };
  ReviewScreen: {
    product_id: number;
    variant_id: number;
    order_id: number;
    product_name?: string;
    image?: string;
    delivered_on?: string;
  };
  SearchScreen: undefined;
    WishList: undefined;
  OrderStepUI: {
    cart_item_ids?: number[];
    use_rewards?: boolean;
    mode?: 'cart' | 'buy_now';
    product_id?: number;
    variant_id?: number;
    qty?: number;
    campaign_id?: number;
    content_id?: number;
  };

  OrderConfirm: { order_id?: number; items?: any[]; total?: number };
  MyOrder: undefined;
  BuyNow: undefined;
  PrivacyPolicy: undefined;
  TermsAndConditions: undefined;
  TodoList: undefined;
    Profile : { context?: 'ecommerce' } | undefined;

  AddAddressMap: { fromCart?: boolean; manageOnly?: boolean } | undefined;
  AddressDetails:
    | undefined
    | {
        mode?: "add" | "edit";
        addressId?: number;
        manageOnly?: boolean;
        initialData?: {
          saveAs?: "Home" | "Work" | "Other";
          flatHouseBuilding?: string;
          areaLocality?: string;
          landmark?: string;
          name?: string;
          phone?: string;
          pincode?: string;
          city?: string;
          state?: string;
          state_id?: number;
          isDefault?: boolean;
        };
      };
OrderConfirmedScreen: {
    order_id: number;
  };
  SelectItemCancellationReason: {
    orderItemId: number;
    orderId: number;
    orderRef?: string;
    productTitle?: string;
    productWeight?: string;
  };
  ItemCancellationDetails: {
    orderItemId: number;
  };
  ItemReturnRequest: {
    orderItemId: number;
    orderId: number;
    orderRef?: string;
    productTitle?: string;
    productMeta?: string;
    canReturn: boolean;
    canReplace: boolean;
    windowEndsAt?: string | null;
  };
  ItemReturnDetails: {
    orderItemId: number;
  };
  EditProfile: undefined;
  Settings: undefined;
  Privacy: undefined;
  Support: undefined;
  HelpForm: { context?: 'dashboard' | 'ecommerce' | 'services' | 'bbps' | 'step_counter'; subject?: import('../api/SupportApi').SupportSubject } | undefined;
  MyTickets: undefined;
};

export type MainTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList>;
  Cart: undefined;
  Profile: undefined;
};

// Allow OrderStepUI to accept optional params for buy-now flow
export type OrderStepParams = {
  mode?: 'buy_now' | 'cart';
  product_id?: number | string;
  variant_id?: number | string;
  qty?: number;
  campaign_id?: number | string;
  content_id?: number | string;
};

// Extend HomeStackParamList OrderStepUI to accept params
declare module './types' {}
