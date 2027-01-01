import { CommonActions, type NavigationProp, type NavigatorScreenParams } from '@react-navigation/native';
import { Linking } from 'react-native';
import type { CmsContentTarget, CmsModuleKey, CmsOfferImage, CmsZoneEntry } from '../../common/cms/cmsContentApi';
import type { HomeStackParamList as ServiceHomeStackParamList } from '../../services/navigation/type';
import type { HomeStackParamList } from '../navigation/types';
import { guardTap, resolveProductTarget, type ProductTargetRoute } from './productTargetRoute';

type ProductPromotionRoutes = Pick<HomeStackParamList, 'FestivalCollection' | 'CampaignProducts' | 'ProductOffer' | 'ProductDescription' | 'Category'>;
type ServicePromotionRoutes = Pick<
  ServiceHomeStackParamList,
  'ServiceCampaign' | 'PackScreen'
>;
type PromotionRoutes = ProductPromotionRoutes & {
  Home: NavigatorScreenParams<{
    ProductModule: NavigatorScreenParams<ProductPromotionRoutes>;
    ServicesModule: NavigatorScreenParams<ServicePromotionRoutes>;
  }>;
};
export type CmsPromotionNavigation = NavigationProp<PromotionRoutes, keyof PromotionRoutes, string>;

const positiveId = (value: unknown) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
};

function openProductPromotion(
  navigation: CmsPromotionNavigation,
  module: CmsModuleKey,
  route: ProductTargetRoute,
) {
  if (module === 'product') {
    (navigation as any).navigate(route.screen, route.params);
    return;
  }
  (navigation.getParent<CmsPromotionNavigation>('AppStack') ?? navigation).navigate('Home', {
    screen: 'ProductModule', params: { screen: route.screen, params: route.params } as any,
  });
}

function openServicePromotion(
  navigation: CmsPromotionNavigation,
  module: CmsModuleKey,
  destination: NavigatorScreenParams<ServicePromotionRoutes>,
) {
  if (module === 'service' && destination.screen) {
    navigation.dispatch(CommonActions.navigate(destination.screen, destination.params));
    return;
  }
  (navigation.getParent<CmsPromotionNavigation>('AppStack') ?? navigation).navigate('Home', {
    screen: 'ServicesModule', params: destination,
  });
}

function getBannerLinkPress(navigation: CmsPromotionNavigation, module: CmsModuleKey, banner: CmsZoneEntry) {
  const link = banner.redirect_link?.trim();
  if (!link) return;
  const festival = /^rewardplanners:\/\/festival\/(\d+)$/.exec(link);
  if (festival && module === 'mobile_dashboard') {
    const id = positiveId(festival[1]);
    if (!id) return;
    return guardTap(() => (navigation.getParent<CmsPromotionNavigation>('AppStack') ?? navigation).navigate('Home', {
      screen: 'ProductModule', params: { screen: 'FestivalCollection', params: { module: 'product', id } },
    }), link);
  }
  if (festival && (module === 'product' || module === 'service')) {
    const id = positiveId(festival[1]);
    if (id) return guardTap(() => navigation.navigate('FestivalCollection', { module, id }), link);
    return;
  }
  const openLink = () => { Linking.openURL(link).catch(() => undefined); };
  const appPrefix = /^reward(?:planners|app):\/\//i;
  if (!appPrefix.test(link)) return openLink;

  const [path, query = ''] = link.replace(appPrefix, '').split('#', 1)[0].split('?');
  const match = /^(?:\/?)(offers\/products|offers\/services|campaign-products|campaignproducts|service-campaign|servicecampaign)(?:\/(\d+))?\/?$/i.exec(path);
  if (!match) return openLink;
  try {
    const search = new URLSearchParams(query);
    const contentId = positiveId(match[2] ?? search.get('contentId'));
    const campaignId = contentId ? undefined : positiveId(search.get('campaignId'));
    const title = banner.title || undefined;
    let params: ServicePromotionRoutes['ServiceCampaign'];
    if (contentId) {
      params = { contentId, imageId: positiveId(search.get('imageId')), title };
    } else if (campaignId) {
      params = { campaignId, title };
    } else {
      return;
    }
    if (/^(offers\/services|service)/i.test(match[1])) {
      return () => openServicePromotion(navigation, module, { screen: 'ServiceCampaign', params });
    }
    return () => openProductPromotion(navigation, module, { screen: 'CampaignProducts', params: { ...params, title: title || 'Promotional Products' } });
  } catch {
    return undefined;
  }
}

function getTargetIds(target: CmsContentTarget): number[] {
  let values = target.target_ids;
  if (typeof values === 'string') {
    try {
      values = JSON.parse(values);
    } catch {
      values = null;
    }
  }
  const ids = Array.isArray(values)
    ? Array.from(new Set(values.map(Number).filter(id => Number.isInteger(id) && id > 0)))
    : [];
  const id = Number(target.target_id);
  return ids.length || !Number.isInteger(id) || id <= 0 ? ids : [id];
}

export function getCmsPromotionPress(
  navigation: CmsPromotionNavigation,
  module: CmsModuleKey,
  banner: CmsZoneEntry,
  image?: CmsOfferImage,
): (() => void) | undefined {
  // An image with its own destination overrides the campaign-level one.
  const target = image?.target_type ? image : banner;
  const productRoute = resolveProductTarget({
    targetType: target.target_type,
    targetId: target.target_id,
    targetIds: target.target_ids,
    title: banner.title,
    contentId: banner.content_id,
    imageId: image?.image_id,
  });
  if (productRoute) return guardTap(() => openProductPromotion(navigation, module, productRoute), JSON.stringify(productRoute));

  if (target.target_type !== 'service' && target.target_type !== 'service_category' && target.target_type !== 'service_bundle') {
    return getBannerLinkPress(navigation, module, banner);
  }
  const ids = getTargetIds(target);
  if (!ids.length) return getBannerLinkPress(navigation, module, banner);
  const [id] = ids;
  const title = banner.title || undefined;
  const destination: NavigatorScreenParams<ServicePromotionRoutes> = target.target_type === 'service_bundle'
    ? { screen: 'PackScreen', params: { bundleId: id, title } }
    : { screen: 'ServiceCampaign', params: { contentId: banner.content_id, imageId: image?.image_id ?? undefined, title } };
  return guardTap(() => openServicePromotion(navigation, module, destination), JSON.stringify(destination));
}
