import { Alert, Linking } from 'react-native';
import React, { useEffect, useRef } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import { getPayment, type MFPayment } from '../../../api/MutualFundInvestAPI';
import { Btn, Card, ErrorBox, H, Loading, MFScreen, Muted, Pill, Row, inr, useLoad } from './ui';

const FINAL = ['SUCCESS', 'FAILED'];

/** Polls the payment. INITIATED / AWAITING_CONFIRMATION do not mean paid. */
export default function MFPaymentStatus() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { paymentId, orderId } = useRoute<RouteProp<HomeStackParamList, 'MFPaymentStatus'>>().params;
  const { data, error, loading, reload, pull, refreshing } = useLoad<MFPayment>(
    () => getPayment(paymentId),
    [paymentId],
  );
  const tries = useRef(0);

  useEffect(() => {
    if (data && FINAL.includes(data.status)) return;
    if (tries.current >= 20) return;
    const id = setTimeout(() => {
      tries.current += 1;
      pull();
    }, 5000);
    return () => clearTimeout(id);
  }, [data, pull]);

  const done = data && FINAL.includes(data.status);
  return (
    <MFScreen
      title="Payment status"
      onRefresh={pull}
      refreshing={refreshing}
      footer={
        <>
          {orderId ? (
            <Btn label="View order" onPress={() => navigation.replace('MFOrderDetail', { orderId })} />
          ) : null}
          <Btn
            label="Back to invest home"
            variant="outline"
            onPress={() => navigation.navigate('MFInvestHome')}
          />
        </>
      }
    >
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data ? (
        <Card>
          <H>
            {data.status === 'SUCCESS'
              ? 'Payment received'
              : data.status === 'FAILED'
              ? 'Payment failed'
              : 'Waiting for payment'}
          </H>
          <Pill status={data.status} />
          <Row k="Amount" v={inr(data.amount)} />
          <Row k="Method" v={data.payment_mode} />
          {data.status === 'INITIATED' && data.payment_url && (
            <Btn
              label="Continue payment"
              variant="outline"
              onPress={() =>
                Linking.openURL(data.payment_url!).catch(() =>
                  Alert.alert('Unable to open payment', 'Check the order status.'),
                )
              }
            />
          )}
          {data.remark ? <Muted>{data.remark}</Muted> : null}
          {!done ? (
            <Muted>
              Complete the payment in your UPI / bank app. This page updates automatically; pull down to check
              now.
            </Muted>
          ) : null}
        </Card>
      ) : null}
    </MFScreen>
  );
}
