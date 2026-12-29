import { useEffect, useState } from 'react';
import { Alert, Linking, Share } from 'react-native';
import api from '../modules/common/auth/api/axios';
import { isAppStackMounted, navigationRef } from './navigationRef';

export function shareToken(url: string) {
  const prefix = ['https://rewardplanners.com/api/crm/v1/shares/', 'rewardplanners://share/']
    .find(value => url.startsWith(value));
  const token = prefix && url.slice(prefix.length);
  return token && /^[a-f0-9]{48}$/.test(token) ? token : null;
}

export async function shareProduct(id: number) {
  try {
    const { data } = await api.post('/v1/shares', { type: 'product', id });
    if (typeof data.url !== 'string' || !shareToken(data.url)) throw Error();
    await Share.share({ message: 'For eligible colleagues only. Open in Reward Planners: ' + data.url });
  } catch {
    Alert.alert('Unable to share', 'Check your connection and product availability.');
  }
}

export function useMemberShares(ready: boolean) {
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    let initial = true;
    const accept = (url: string) => {
      const token = shareToken(url);
      if (token) setPending(token);
    };
    const subscription = Linking.addEventListener('url', ({ url }) => {
      initial = false;
      accept(url);
    });
    Linking.getInitialURL().then(url => {
      if (initial && url) accept(url);
    }).catch(() => undefined);
    return () => { initial = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (!ready || !pending) return;
    const controller = new AbortController();
    const { signal } = controller;
    api.post('/v1/shares/' + pending + '/resolve', {}, { signal })
      .then(({ data }) => {
        if (signal.aborted) return;
        if (!isAppStackMounted() || data.type !== 'product' || !Number.isSafeInteger(data.id)) throw Error();
        navigationRef.navigate('App', { screen: 'ProductDetails', params: { productId: data.id } });
      })
      .catch(() => {
        if (!signal.aborted) Alert.alert('Cannot open item', 'Check your connection. This link may have expired or be unavailable to your account.');
      })
      .finally(() => { if (!signal.aborted) setPending(null); });
    return () => controller.abort();
  }, [ready, pending]);
}
