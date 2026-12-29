import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { TAB_BAR_HEIGHT } from '../../bottombar/BottomTabs';
import { useNavbarScroll } from '../../navbar/NavbarScrollContext';
import { moduleContentQueryOptions } from '../common/cms/useModuleContent';
import { getCampaignHome } from '../ecommerce/api/CampaignAPI';
import EmployeeAds, { channelKey } from './EmployeeAds';

/**
 * Shopping ads without the CMS content this screen already shows. The two
 * queries only watch what the Shopping sections load; they never fetch.
 */
export default function ShoppingAds() {
  const { t } = useTranslation('ads');
  const { headerHeight } = useNavbarScroll();
  const { data: zones } = useQuery({ ...moduleContentQueryOptions('product'), enabled: false });
  const { data: campaigns } = useQuery({
    queryKey: ['ecommerce', 'home', 'campaign-home'],
    queryFn: () => getCampaignHome(),
    enabled: false,
  });

  const shown = useMemo(() => {
    const keys = new Set<string>();
    [zones?.promotional_banner, zones?.brand_promotional_banner].forEach(entry => {
      if (entry) keys.add(channelKey('banner', Number(entry.content_id)));
    });
    if (zones?.offers_banner) keys.add(channelKey('offer', Number(zones.offers_banner.content_id)));
    campaigns?.data?.posters?.forEach(row => keys.add(channelKey('poster', Number(row.campaign_id))));
    if (campaigns?.data?.show_flash_sale !== false) {
      campaigns?.data?.flash_sales?.forEach(row => keys.add(channelKey('flash', Number(row.campaign_id))));
    }
    return keys;
  }, [zones, campaigns]);

  return (
    <EmployeeAds
      placement="shopping"
      title={t('shoppingTitle')}
      shownElsewhere={shown}
      topInset={headerHeight}
      bottomInset={TAB_BAR_HEIGHT}
    />
  );
}
