import React, { useEffect, useRef, useState } from 'react';
import { Linking, Text } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import {
  createPayment, createSip, createXsip, listBanks, listMandates, newIdempotencyKey, purchase, toMFError,
  type MFBank, type MFMandate, type MFOrder, type PaymentMode,
} from '../../../api/MutualFundInvestAPI';
import { Btn, Card, Chips, ErrorBox, Field, H, MFScreen, Muted, Row, inr, useMF } from './ui';

type Mode = 'LUMPSUM' | 'SIP';
const FREQUENCIES = ['MONTHLY', 'QUARTERLY', 'WEEKLY'];
const todayPlus = (days: number) => new Date(Date.now() + days * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);

export default function MFBuyScreen() {
  const t = useMF();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { scheme, frequencies = FREQUENCIES } = useRoute<RouteProp<HomeStackParamList, 'MFBuy'>>().params;

  const [mode, setMode] = useState<Mode>('LUMPSUM');
  const [amount, setAmount] = useState(scheme.min_purchase_amount ? String(Number(scheme.min_purchase_amount)) : '');
  const [frequency, setFrequency] = useState(frequencies[0] || '');
  const [startDate, setStartDate] = useState(todayPlus(7));
  const [installments, setInstallments] = useState('12');
  const [mandateId, setMandateId] = useState<number | null>(null);
  const [folio, setFolio] = useState('');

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
    listBanks().then(b => { setBanks(b); setBankId(b.find(x => x.is_default)?.id ?? b[0]?.id ?? null); }).catch(() => undefined);
    listMandates().then(m => setMandates(m.filter(x => x.status === 'APPROVED'))).catch(() => undefined);
  }, []);

  const amountOk = /^\d{1,9}(\.\d{1,2})?$/.test(amount) && Number(amount) > 0;
  const fail = (e: unknown, key: React.MutableRefObject<string>) => {
    const err = toMFError(e, 'Something went wrong.');
    // NSE refused or input was invalid: a corrected retry is a new action.
    if (err.status === 400 || err.status === 409 || err.status === 422) key.current = newIdempotencyKey();
    setError(err.message);
  };

  const placeOrder = async () => {
    setBusy(true); setError(null);
    try {
      const r = await purchase({ scheme_code: scheme.scheme_code, amount, ...(folio.trim() ? { folio_no: folio.trim(), buy_sell_type: 'ADDITIONAL' as const } : {}) }, orderKey.current);
      if (r.pending) {
        setError('NSE has not confirmed your order yet. Open My orders and refresh it before trying again.');
        return;
      }
      setOrder(r.data);
    } catch (e) { fail(e, orderKey); } finally { setBusy(false); }
  };

  const pay = async () => {
    if (!order) return;
    if (payMode === 'UPI' && !/^[\w.\-]{2,}@[\w]{2,}$/.test(vpa.trim())) return setError('Enter a valid UPI ID, e.g. name@bank.');
    if (!bankId) return setError('Add a bank account first.');
    setBusy(true); setError(null);
    try {
      const r = await createPayment({ payment_mode: payMode, order_ids: [order.id], bank_id: bankId, ...(payMode === 'UPI' ? { vpa: vpa.trim() } : {}) }, payKey.current);
      if (r.data.payment_url) await Linking.openURL(r.data.payment_url).catch(() => undefined);
      navigation.replace('MFPaymentStatus', { paymentId: r.data.id, orderId: order.id });
    } catch (e) { fail(e, payKey); } finally { setBusy(false); }
  };

  const startSip = async () => {
    const n = Number(installments);
    if (!Number.isInteger(n) || n < 1) return setError('Enter the number of instalments.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return setError('Start date must be YYYY-MM-DD.');
    if (!scheme.amc_code) return setError('This fund is missing its AMC code, so a SIP cannot be set up.');
    setBusy(true); setError(null);
    try {
      const body = { scheme_code: scheme.scheme_code, amc_code: scheme.amc_code, amount, frequency, start_date: startDate, installments: n, ...(mandateId ? { mandate_id: mandateId } : {}) };
      const r = await (mandateId ? createXsip : createSip)(body, planKey.current);
      if (r.pending) { setError('NSE has not confirmed your SIP yet. Open SIPs & mandates and refresh before trying again.'); return; }
      navigation.replace('MFPlans');
    } catch (e) { fail(e, planKey); } finally { setBusy(false); }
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
          <Chips<PaymentMode> value={payMode} onChange={setPayMode} options={[{ value: 'UPI', label: 'UPI' }, { value: 'NETBANKING', label: 'Net banking' }]} />
          <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Pay from bank</Text>
          {banks.length ? (
            <Chips<number> value={bankId} onChange={setBankId} options={banks.map(b => ({ value: b.id, label: `${b.ifsc.slice(0, 4)} ${b.account_no}` }))} />
          ) : <Muted>No bank account found.</Muted>}
          {payMode === 'UPI' ? <Field label="UPI ID" value={vpa} onChangeText={setVpa} autoCapitalize="none" placeholder="name@bank" /> : null}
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
      footer={<Btn label={mode === 'LUMPSUM' ? 'Place order' : 'Start SIP'} onPress={mode === 'LUMPSUM' ? placeOrder : startSip} loading={busy} disabled={!amountOk} />}
    >
      <Card>
        <H>{scheme.scheme_name}</H>
        <Muted>{scheme.scheme_type || scheme.scheme_code}</Muted>
        {scheme.min_purchase_amount ? <Muted>Minimum {inr(scheme.min_purchase_amount)}</Muted> : null}
      </Card>
      {frequencies.length > 0 && <Chips<Mode> value={mode} onChange={setMode} options={[{ value: 'LUMPSUM', label: 'One-time' }, { value: 'SIP', label: 'SIP' }]} />}
      <Field label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="5000" />
      {mode === 'LUMPSUM' ? (
        <Field label="Folio number (only if adding to an existing holding)" value={folio} onChangeText={setFolio} autoCapitalize="characters" />
      ) : (
        <Card>
          <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Frequency</Text>
          <Chips<string> value={frequency} onChange={setFrequency} options={frequencies.map(f => ({ value: f, label: f[0] + f.slice(1).toLowerCase() }))} />
          <Field label="First instalment date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} keyboardType="numbers-and-punctuation" maxLength={10} />
          <Field label="Number of instalments" value={installments} onChangeText={setInstallments} keyboardType="number-pad" />
          {mandates.length ? (
            <>
              <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Auto-debit mandate (optional)</Text>
              <Chips<number> value={mandateId} onChange={id => setMandateId(mandateId === id ? null : id)} options={mandates.map(m => ({ value: m.id, label: `Mandate ${inr(m.amount)}` }))} />
            </>
          ) : <Muted>Set up an auto-debit mandate under SIPs & mandates to pay instalments automatically.</Muted>}
        </Card>
      )}
      {error ? <ErrorBox message={error} /> : null}
    </MFScreen>
  );
}
