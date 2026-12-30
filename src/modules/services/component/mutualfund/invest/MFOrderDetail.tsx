import React, { useEffect, useRef, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import {
  cancelOrder,
  getAuthLink,
  getOrder,
  newIdempotencyKey,
  redeem,
  refreshOrder,
  toMFError,
  type MFOrder,
} from '../../../api/MutualFundInvestAPI';
import { Btn, Card, ErrorBox, Field, H, Loading, MFScreen, Muted, Pill, Row, inr, useLoad } from './ui';

export default function MFOrderDetail() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { orderId } = useRoute<RouteProp<HomeStackParamList, 'MFOrderDetail'>>().params;
  const { data, error, loading, refreshing, reload, pull, setData } = useLoad<MFOrder>(
    () => getOrder(orderId),
    [orderId],
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [fail, setFail] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [redeemAmount, setRedeemAmount] = useState('');
  const [redeemFolio, setRedeemFolio] = useState('');
  const redeemKey = useRef(newIdempotencyKey());

  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setFail(null);
    setNote(null);
    try {
      await fn();
    } catch (e) {
      setFail(toMFError(e, 'Something went wrong.').message);
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    if (data?.order_type !== 'PURCHASE' || data.status !== 'SUBMITTED' || data.payment_status === 'SUCCESS')
      return;
    let tries = 0;
    const timer = setInterval(() => {
      if (++tries >= 20) clearInterval(timer);
      if (navigation.isFocused()) pull();
    }, 6000);
    return () => clearInterval(timer);
  }, [orderId, data?.status, data?.order_type, data?.payment_status, navigation]);
  const refresh = () => run('refresh', async () => setData(await refreshOrder(orderId)));
  const authorise = () =>
    run('auth', async () => {
      const r = await getAuthLink({ target: 'ORDER', id: orderId });
      if (r.first_holder_link) await Linking.openURL(r.first_holder_link);
    });
  const cancel = () =>
    Alert.alert('Cancel order?', 'This cannot be undone.', [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: () => run('cancel', async () => setData(await cancelOrder(orderId))),
      },
    ]);
  const doRedeem = (all: boolean) =>
    run('redeem', async () => {
      if (!data) return;
      if (!all && !/^\d+(\.\d{1,2})?$/.test(redeemAmount)) throw new Error('Enter the amount to redeem.');
      try {
        const r = await redeem(
          {
            scheme_code: data.scheme_code,
            folio_no: (redeemFolio || data.folio_no || '').trim() || undefined,
            ...(all ? { all_units: 'Y' as const } : { amount: redeemAmount }),
          },
          redeemKey.current,
        );
        if (r.pending) {
          setNote('NSE has not confirmed the redemption yet. Check My orders before trying again.');
          return;
        }
        navigation.replace('MFOrderDetail', { orderId: r.data.id });
      } catch (e) {
        const err = toMFError(e, 'Unable to place the redemption.');
        if ([400, 409, 422].includes(err.status)) redeemKey.current = newIdempotencyKey();
        throw err;
      }
    });

  const o = data;
  const payable =
    o?.order_type === 'PURCHASE' &&
    o.status === 'SUBMITTED' &&
    ['PENDING', 'FAILED'].includes(o.payment_status);
  const cancellable = o && ['SUBMITTED'].includes(o.status) && o.payment_status !== 'SUCCESS';
  const holding = o?.order_type === 'PURCHASE' && !!o.allotted_units;

  return (
    <MFScreen
      title="Order details"
      onRefresh={pull}
      refreshing={refreshing}
      footer={
        o ? (
          <Btn label="Refresh status" variant="outline" onPress={refresh} loading={busy === 'refresh'} />
        ) : undefined
      }
    >
      {loading && !o ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {fail ? <ErrorBox message={fail} /> : null}
      {note ? <Muted>{note}</Muted> : null}
      {o ? (
        <>
          <Card>
            <H>{o.scheme_code}</H>
            <Pill status={o.status} />
            <Row k="Type" v={o.order_type} />
            <Row k="Order no." v={o.order_id} />
            <Row k="Amount" v={o.amount ? inr(o.amount) : null} />
            <Row k="Units" v={o.all_units ? 'All units' : o.units} />
            <Row k="Folio" v={o.folio_no} />
            <Row k="Payment" v={o.order_type === 'PURCHASE' ? o.payment_status.replace(/_/g, ' ') : null} />
            <Row k="NSE status" v={o.nse_order_status} />
            <Row k="Allotted units" v={o.allotted_units} />
            <Row k="Allotted NAV" v={o.allotted_nav} />
            <Row k="Allotted amount" v={o.allotted_amount ? inr(o.allotted_amount) : null} />
            {o.remark ? <Muted>{o.remark}</Muted> : null}
          </Card>

          {o.status === 'UNKNOWN' ? (
            <Muted>
              NSE's reply for this order was lost. Refresh to find out whether it went through. Do not place
              it again.
            </Muted>
          ) : null}

          {payable ? (
            <Muted>Complete payment on NSE for this order. Check its status before trying again.</Muted>
          ) : null}
          {o.status === 'SUBMITTED' ? (
            <Btn
              label={payable ? 'Continue payment on NSE' : 'Authorise order on NSE'}
              variant="outline"
              onPress={authorise}
              loading={busy === 'auth'}
            />
          ) : null}
          {cancellable ? (
            <Btn label="Cancel order" variant="danger" onPress={cancel} loading={busy === 'cancel'} />
          ) : null}

          {holding ? (
            <Card>
              <H>Redeem</H>
              <Field
                label="Amount (₹)"
                value={redeemAmount}
                onChangeText={setRedeemAmount}
                keyboardType="decimal-pad"
              />
              {!o.folio_no ? (
                <Field
                  label="Folio number"
                  value={redeemFolio}
                  onChangeText={setRedeemFolio}
                  autoCapitalize="characters"
                />
              ) : null}
              <Btn label="Redeem amount" onPress={() => doRedeem(false)} loading={busy === 'redeem'} />
              <Btn
                label="Redeem all units"
                variant="outline"
                onPress={() => doRedeem(true)}
                loading={busy === 'redeem'}
              />
              <Muted>After placing it, open the redemption order and authorise it on NSE.</Muted>
            </Card>
          ) : null}
        </>
      ) : null}
    </MFScreen>
  );
}
