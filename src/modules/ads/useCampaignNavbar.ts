import { useState } from 'react';
import { campaignBanner } from './campaignShell';
import { sendChannelEvent, type AdPlacement } from './employeeOffersApi';
import { useEmployeeOffers } from './useEmployeeOffers';
import { useImpressions } from './useImpressions';

// Observe the landing screen's query without initiating a request in the shell.
export function useCampaignNavbar(placement: AdPlacement, enabled: boolean) {
  const { channels, focused, userId, query } = useEmployeeOffers(placement, true);
  const [failed, setFailed] = useState('');
  const [loaded, setLoaded] = useState('');
  const channel = enabled && focused && !query.isError
    ? channels.find(row => row.kind === 'navbar' && (!row.src || row.src !== failed) && campaignBanner(row))
    : undefined;
  const banner = channel && campaignBanner(channel);
  const key = channel ? [userId, channel.ad_id, channel.kind, channel.source_id].join(':') : '';
  const register = useImpressions(Boolean(channel && (!channel.src || loaded === channel.src)), id => {
    if (channel && id === key && channel.ends > Date.now()) sendChannelEvent(channel, 'view').catch(() => undefined);
  });
  return {
    banner, channel, onError: setFailed, onLoad: setLoaded,
    measure: (node: unknown) => register(key, node),
  };
}
