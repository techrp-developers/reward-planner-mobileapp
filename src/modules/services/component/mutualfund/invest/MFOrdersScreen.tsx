import React from 'react';
import { View } from 'react-native';
import { Text } from '../MFText';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import { listOrders, type MFOrder } from '../../../api/MutualFundInvestAPI';
import { Card, ErrorBox, Loading, MFScreen, Muted, Pill, inr, useLoad, useMF, useOnFocus } from './ui';

export default function MFOrdersScreen() {
  const t = useMF();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<MFOrder[]>(listOrders);
  useOnFocus(reload);

  return (
    <MFScreen title="My orders" onRefresh={pull} refreshing={refreshing}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data && !data.length ? <Muted>No orders yet. Explore funds to place your first one.</Muted> : null}
      {data?.map(o => (
        <Card key={o.id} onPress={() => navigation.navigate('MFOrderDetail', { orderId: o.id })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 14, flex: 1 }}>{o.scheme_code}</Text>
            <Pill status={o.status} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Muted>{o.order_type.toLowerCase()} · {o.created_at?.slice(0, 10) ?? ''}</Muted>
            <Muted>{o.amount ? inr(o.amount) : o.all_units ? 'All units' : `${o.units ?? ''} units`}</Muted>
          </View>
          {o.order_type === 'PURCHASE' ? <Muted>Payment: {o.payment_status.replace(/_/g, ' ').toLowerCase()}</Muted> : null}
        </Card>
      ))}
    </MFScreen>
  );
}
