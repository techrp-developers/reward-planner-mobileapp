import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../common/auth/context/AuthContext';
import { fetchEmployeeOffers, offerErrorStatus, type AdPlacement } from './employeeOffersApi';
import { employeeOffersKey } from './queryKeys';

const REFRESH_MS = 60 * 1000;
const MAX_TIMEOUT_MS = 2 ** 31 - 1;
const DENIED = [400, 401, 403, 404];

/**
 * The signed-in employee's feed for one placement. Fetches when the screen gains
 * focus and every minute while it is focused and the app is in the foreground.
 */
export function useEmployeeOffers(placement: AdPlacement, observeOnly = false) {
  const { isAuthenticated, user } = useAuth();
  const userId = isAuthenticated ? user?.user_id ?? null : null;
  const [foreground, setForeground] = useState(() => AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      setNow(Date.now());
    });
    return () => subscription.remove();
  }, []);
  const [visible, setFocused] = useState(false);
  const [now, setNow] = useState(Date.now);

  useFocusEffect(useCallback(() => {
    setNow(Date.now());
    setFocused(true);
    return () => setFocused(false);
  }, []));

  const focused = visible && foreground;
  const query = useQuery({
    queryKey: employeeOffersKey(userId, placement),
    queryFn: ({ signal }) => fetchEmployeeOffers(placement, signal),
    enabled: !observeOnly && userId !== null && focused,
    staleTime: 0,
    gcTime: 5 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchInterval: observeOnly ? false : REFRESH_MS,
    retry: (count, error) => count < 1 && !DENIED.includes(offerErrorStatus(error)),
  });

  // A network failure keeps the last feed; a definite refusal hides it.
  const denied = query.isError && DENIED.includes(offerErrorStatus(query.error));
  const data = userId === null || denied ? undefined : query.data;

  const feed = useMemo(() => {
    const time = Math.max(now, Date.now());
    return {
      ads: data?.ads.filter(ad => ad.ends > time) ?? [],
      channels: data?.channels.filter(row => row.ends > time) ?? [],
    };
  }, [data, now]);

  // Drop campaigns the moment they expire, without waiting for the next poll.
  useEffect(() => {
    if (!focused) return;
    const ends = [...feed.ads, ...feed.channels].map(row => row.ends);
    if (!ends.length) return;
    const delay = Math.max(0, Math.min(...ends) - Date.now()) + 50;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(delay, MAX_TIMEOUT_MS));
    return () => clearTimeout(timer);
  }, [feed, focused]);

  return { ...feed, userId, focused, denied, query };
}
