import React, { useEffect, useRef, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { Text } from '../MFText';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import {
  getAuthLink,
  getPortfolio,
  createPayment,
  createSip,
  createXsip,
  listBanks,
  listMandates,
  newIdempotencyKey,
  purchase,
  toMFError,
  type MFBank,
  type MFMandate,
  type MFOrder,
  type PaymentMode,
} from '../../../api/MutualFundInvestAPI';
import { Btn, Card, Chips, ErrorBox, Field, H, MFScreen, Muted, Row, inr, useLoad, useMF } from './ui';

type Mode = 'LUMPSUM' | 'SIP';
const FREQUENCIES = ['MONTHLY', 'QUARTERLY', 'WEEKLY'];
const todayPlus = (days: number) =>
  new Date(Date.now() + days * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);

export default function MFBuyScreen() {
  const t = useMF();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const {
    scheme,
    rules,
    initialMode = 'LUMPSUM',
    frequencies = FREQUENCIES,
  } = useRoute<RouteProp<HomeStackParamList, 'MFBuy'>>().params;

  const [mode, setMode] = useState<Mode>(frequencies.length ? initialMode : 'LUMPSUM');
  const [amount, setAmount] = useState(
    scheme.min_purchase_amount ? String(Number(scheme.min_purchase_amount)) : '',
  );
  const [frequency, setFrequency] = useState(frequencies[0] || '');
  const [startDate, setStartDate] = useState(todayPlus(7));
  const [installments, setInstallments] = useState('12');
  const [mandateId, setMandateId] = useState<number | null>(null);
  const portfolio = useLoad(getPortfolio);
  const folios = Array.from(
    new Set(
      (portfolio.data?.holdings ?? [])
        .filter(h => h.scheme_code === scheme.scheme_code && h.folio_no)
        .map(h => h.folio_no!),
    ),
  );
  const [selected, setSelected] = useState('');
  const folio = folios.length === 1 ? folios[0] : selected;

  const [banks, setBanks] = useState<MFBank[]>([]);
  const [mandates, setMandates] = useState<MFMandate[]>([]);
  const [order, setOrder] = useState<MFOrder | null>(null);
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [bankId, setBankId] = useState<number | null>(null);
  const [vpa, setVpa] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // One key per user action; replaced only after a definite outcome so retries stay safe.
  const orderKey = useRef(newIdempotencyKey());
  const payKey = useRef(newIdempotencyKey());
  const planKey = useRef(newIdempotencyKey());

  useEffect(() => {
    listBanks()
      .then(b => {
        setBanks(b);
        setBankId(b.find(x => x.is_default)?.id ?? b[0]?.id ?? null);
      })
      .catch(() => undefined);
    listMandates()
      .then(m => setMandates(m.filter(x => x.status === 'APPROVED')))
      .catch(() => undefined);
  }, []);

  const min =
    (folio ? rules?.min_additional : rules?.min_new) ??
    rules?.min_new ??
    rules?.min_additional ??
    Number(scheme.min_purchase_amount);
  const amountIssue =
    mode !== 'LUMPSUM' || !amount
      ? ''
      : Number(amount) < min
      ? 'Minimum purchase is ' + inr(String(min))
      : folio && rules?.max_additional && Number(amount) > rules.max_additional
      ? 'Maximum additional purchase is ' + inr(String(rules.max_additional))
      : rules?.multiple &&
        rules.multiple > 1 &&
        Math.round(Number(amount) * 100) % Math.round(rules.multiple * 100) !== 0
      ? 'Enter a multiple of ' + inr(String(rules.multiple))
      : '';
  const amountOk = /^\d{1,9}(\.\d{1,2})?$/.test(amount) && Number(amount) > 0;
  const fail = (e: unknown, key: React.MutableRefObject<string>) => {
    const err = toMFError(e, 'Something went wrong.');
    // NSE refused or input was invalid: a corrected retry is a new action.
    if (err.status === 400 || err.status === 409 || err.status === 422) key.current = newIdempotencyKey();
    setError(err.message);
  };

  const placeOrder = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await purchase(
        {
          scheme_code: scheme.scheme_code,
          amount,
          ...(folio.trim() ? { folio_no: folio.trim(), buy_sell_type: 'ADDITIONAL' as const } : {}),
        },
        orderKey.current,
      );
      if (r.pending) {
        navigation.replace('MFOrderDetail', { orderId: r.data.id });
        return;
      }
      setOrder(r.data);
    } catch (e) {
      fail(e, orderKey);
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    if (!order) return;
    if (payMode === 'UPI' && !/^[\w.\-]{2,}@[\w]{2,}$/.test(vpa.trim()))
      return setError('Enter a valid UPI ID, e.g. name@bank.');
    if (payMode === 'MANDATE' && !mandateId) return setError('Select an approved mandate.');
    if (payMode !== 'MANDATE' && !bankId) return setError('Add a bank account first.');
    setBusy(true);
    setError(null);
    try {
      const r = await createPayment(
        {
          payment_mode: payMode,
          order_ids: [order.id],
          ...(payMode === 'MANDATE' ? { mandate_id: mandateId! } : { bank_id: bankId! }),
          ...(payMode === 'UPI' ? { vpa: vpa.trim() } : {}),
        },
        payKey.current,
      );
      if (!r.pending && r.data.payment_url)
        await Linking.openURL(r.data.payment_url).catch(() =>
          Alert.alert(
            'Unable to open payment',
            'Check the payment status before continuing from your order.',
          ),
        );
      navigation.replace('MFPaymentStatus', { paymentId: r.data.id, orderId: order.id });
    } catch (e) {
      const err = toMFError(e, 'Payment unavailable.');
      if (
        err.status === 422 &&
        err.code === 'NSE_REJECTED' &&
        /non[- ]?trusted|not (?:a )?trusted/i.test(err.message)
      ) {
        navigation.replace('MFOrderDetail', { orderId: order.id });
        try {
          const link = await getAuthLink({ target: 'ORDER', id: order.id });
          if (link.first_holder_link) await Linking.openURL(link.first_holder_link);
        } catch {
          Alert.alert('Continue on NSE', 'Open the authorisation link from this order to complete payment.');
        }
      } else fail(e, payKey);
    } finally {
      setBusy(false);
    }
  };

  const startSip = async () => {
    const n = Number(installments);
    if (!Number.isInteger(n) || n < 1) return setError('Enter the number of instalments.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return setError('Start date must be YYYY-MM-DD.');
    if (!scheme.amc_code) return setError('This fund is missing its AMC code, so a SIP cannot be set up.');
    setBusy(true);
    setError(null);
    try {
      const body = {
        scheme_code: scheme.scheme_code,
        amc_code: scheme.amc_code,
        amount,
        frequency,
        start_date: startDate,
        installments: n,
        ...(mandateId ? { mandate_id: mandateId } : {}),
      };
      const r = await (mandateId ? createXsip : createSip)(body, planKey.current);
      if (r.pending) Alert.alert('Processing', 'Check the SIP status before trying again.');
      navigation.replace('MFPlans');
    } catch (e) {
      fail(e, planKey);
    } finally {
      setBusy(false);
    }
  };

  // ── Phase 2: pay ──────────────────────────────────────────────
  if (order) {
    return (
      <MFScreen title="Pay" footer={<Btn label={`Pay ${inr(order.amount)}`} onPress={pay} loading={busy} />}>
        <Card>
          <H>{scheme.scheme_name}</H>
          <Row k="Order amount" v={inr(order.amount)} />
          <Row k="Order status" v={order.status} />
        </Card>
        <Card>
          <H>Payment method</H>
          <Chips<PaymentMode>
            value={payMode}
            onChange={setPayMode}
            options={[
              { value: 'UPI', label: 'UPI' },
              { value: 'NETBANKING', label: 'Net banking' },
              ...(mandates.length ? [{ value: 'MANDATE' as const, label: 'Mandate' }] : []),
            ]}
          />
          {payMode === 'MANDATE' ? (
            <Chips<number>
              value={mandateId}
              onChange={setMandateId}
              options={mandates.map(m => ({ value: m.id, label: 'Mandate ' + m.id + ' / ' + inr(m.amount) }))}
            />
          ) : (
            <>
              <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Pay from bank</Text>
              {banks.length ? (
                <Chips<number>
                  value={bankId}
                  onChange={setBankId}
                  options={banks.map(b => ({ value: b.id, label: `${b.ifsc.slice(0, 4)} ${b.account_no}` }))}
                />
              ) : (
                <Muted>No bank account found.</Muted>
              )}
            </>
          )}
          {payMode === 'UPI' ? (
            <Field
              label="UPI ID"
              value={vpa}
              onChangeText={setVpa}
              autoCapitalize="none"
              placeholder="name@bank"
            />
          ) : null}
        </Card>
        {error ? <ErrorBox message={error} /> : null}
        <Muted>Your order is placed. If you leave now, find it under My orders to pay later.</Muted>
      </MFScreen>
    );
  }

  // ── Phase 1: details ──────────────────────────────────────────
  return (
    <MFScreen
      title="Invest"
      footer={
        <Btn
          label={mode === 'LUMPSUM' ? 'Place order' : 'Start SIP'}
          onPress={mode === 'LUMPSUM' ? placeOrder : startSip}
          loading={busy}
          disabled={
            !amountOk ||
            (mode === 'LUMPSUM' && (!portfolio.data || (folios.length > 0 && !folio) || !!amountIssue))
          }
        />
      }
    >
      <Card>
        <H>{scheme.scheme_name}</H>
        <Muted>{scheme.scheme_type || scheme.scheme_code}</Muted>
        {mode === 'LUMPSUM' && min > 0 ? <Muted>Minimum {inr(String(min))}</Muted> : null}
      </Card>
      {frequencies.length > 0 && (
        <Chips<Mode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'LUMPSUM', label: 'One-time' },
            { value: 'SIP', label: 'SIP' },
          ]}
        />
      )}
      <Field
        label="Amount (₹)"
        error={amountIssue}
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="5000"
      />
      {mode === 'LUMPSUM' ? (
        portfolio.error ? (
          <ErrorBox message={portfolio.error} onRetry={portfolio.reload} />
        ) : folios.length ? (
          <Card>
            <H>Additional purchase</H>
            <Chips<string>
              value={folio}
              onChange={setSelected}
              options={folios.map(value => ({ value, label: 'Folio ' + value }))}
            />
          </Card>
        ) : null
      ) : (
        <Card>
          <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Frequency</Text>
          <Chips<string>
            value={frequency}
            onChange={setFrequency}
            options={frequencies.map(f => ({ value: f, label: f[0] + f.slice(1).toLowerCase() }))}
          />
          <Field
            label="First instalment date (YYYY-MM-DD)"
            value={startDate}
            onChangeText={setStartDate}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <Field
            label="Number of instalments"
            value={installments}
            onChangeText={setInstallments}
            keyboardType="number-pad"
          />
          {mandates.length ? (
            <>
              <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>
                Auto-debit mandate (optional)
              </Text>
              <Chips<number>
                value={mandateId}
                onChange={id => setMandateId(mandateId === id ? null : id)}
                options={mandates.map(m => ({ value: m.id, label: `Mandate ${inr(m.amount)}` }))}
              />
            </>
          ) : (
            <Muted>
              Set up an auto-debit mandate under SIPs & mandates to pay instalments automatically.
            </Muted>
          )}
        </Card>
      )}
      {error ? <ErrorBox message={error} /> : null}
    </MFScreen>
  );
}
