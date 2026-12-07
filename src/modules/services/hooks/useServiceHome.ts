import { useQuery } from '@tanstack/react-query';
import { getServiceHome } from '../api/ServiceAPI';
import { queryClient } from '../../../query/queryClient';

export const SERVICE_HOME_QUERY_KEY = ['service-home'];

export const prefetchServiceHome = () =>
  queryClient.prefetchQuery({
    queryKey: SERVICE_HOME_QUERY_KEY,
    queryFn: getServiceHome,
    staleTime: 5 * 60 * 1000,
  });

export const useServiceHome = () => {
  return useQuery({
    queryKey: SERVICE_HOME_QUERY_KEY,
    queryFn: getServiceHome,
    staleTime: 5 * 60 * 1000, // 5 minutes cache
    gcTime: 30 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};
