import React, { useRef, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { Text } from '../MFText';
import {
  changePlan,
  topUpPlan,
  getJourney,
  cancelPlan,
  createMandate,
  getAuthLink,
  listBanks,
  listMandates,
  listPlans,
  newIdempotencyKey,
  refreshMandate,
  refreshPlan,
  toMFError,
  type MFBank,
  type MFMandate,
  type MFPlan,
} from '../../../api/MutualFundInvestAPI';
import {
  Btn,
  Card,
  Chips,
  ErrorBox,
  Field,
  H,
  Loading,
  MFScreen,
  Muted,
  Pill,
  Row,
  inr,
  useLoad,
  useMF,
  useOnFocus,
} from './ui';

import { useRoute, type RouteProp } from '@react-navigation/native';
import type { HomeStackParamList } from '../../../navigation/type';
import { TermsCard } from './Planner';
const todayPlus = (days: number) =>
  new Date(Date.now() + days * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);

export default function MFPlansScreen() {
  const t = useMF();
  const focus = useRoute<RouteProp<HomeStackParamList, 'MFPlans'>>().params;
  const journey = useLoad(getJourney);
  const terms = journey.data?.terms;
  const plans = useLoad<MFPlan[]>(listPlans);
  const mandates = useLoad<MFMandate[]>(listMandates);
  const banks = useLoad<MFBank[]>(listBanks);
  useOnFocus(() => {
    plans.reload();
    mandates.reload();
  });

  const [busy, setBusy] = useState<string | null>(null);
  const [fail, setFail] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [bankId, setBankId] = useState<number | null>(null);
  const [limit, setLimit] = useState('');
  const [endDate, setEndDate] = useState(todayPlus(365 * 5));
  const mandateKey = useRef(newIdempotencyKey());

  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setFail(null);
    try {
      await fn();
    } catch (e) {
      setFail(toMFError(e, 'Something went wrong.').message);
    } finally {
      setBusy(null);
    }
  };
  const open = (target: 'PLAN' | 'MANDATE', id: number, action?: string) =>
    run(`${target}${id}`, async () => {
      const r = await getAuthLink({ target, id, action });
      if (r.first_holder_link) await Linking.openURL(r.first_holder_link);
    });
  const cancel = (p: MFPlan) =>
    Alert.alert('Cancel SIP?', 'Future instalments will stop once NSE processes this.', [
      { text: 'Keep SIP', style: 'cancel' },
      {
        text: 'Cancel SIP',
        style: 'destructive',
        onPress: () =>
          run(`c${p.id}`, async () => {
            await cancelPlan(p.id, { reason_code: '13', remarks: 'Cancelled by investor' });
            plans.reload();
          }),
      },
    ]);
  const addMandate = () =>
    run('mandate', async () => {
      if (!bankId) throw new Error('Choose a bank account.');
      try {
        const result = await createMandate(
          { bank_id: bankId, mandate_type: 'E', amount: limit, start_date: todayPlus(1), end_date: endDate },
          mandateKey.current,
        );
        if (result.pending)
          Alert.alert('Processing', 'Refresh this mandate before submitting another request.');
        mandateKey.current = newIdempotencyKey();
        setAdding(false);
        setLimit('');
        mandates.reload();
      } catch (e) {
        const err = toMFError(e, 'Unable to create the mandate.');
        if ([400, 409, 422].includes(err.status)) mandateKey.current = newIdempotencyKey();
        throw err;
      }
    });

  const refreshing = plans.refreshing || mandates.refreshing;
  const pull = () => {
    plans.pull();
    mandates.pull();
  };

  return (
    <MFScreen title="SIPs & mandates" onRefresh={pull} refreshing={refreshing}>
      {fail ? <ErrorBox message={fail} /> : null}

      {!focus?.mandateId && <H>Your SIPs</H>}
      {plans.loading && !plans.data ? <Loading /> : null}
      {plans.error ? <ErrorBox message={plans.error} onRetry={plans.reload} /> : null}
      {!focus?.mandateId && plans.data && !plans.data.length ? (
        <Muted>No SIPs yet. Open a fund and choose Monthly SIP.</Muted>
      ) : null}
      {plans.data
        ?.filter(p => !focus?.mandateId && (!focus?.planId || p.id === focus.planId))
        .map(p => (
          <Card key={p.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: t.colors.text, fontWeight: '700', flex: 1 }}>
                {p.scheme_code} · {p.plan_type}
              </Text>
              <Pill status={p.status} />
            </View>
            <Row k="Amount" v={p.amount ? inr(p.amount) : null} />
            <Row k="Frequency" v={p.frequency} />
            <Row k="Starts" v={p.start_date?.slice(0, 10)} />
            <Row k="Instalments" v={p.installments ? String(p.installments) : null} />
            {p.remark ? <Muted>{p.remark}</Muted> : null}
            {['REGISTERED', 'PAUSED', 'CANCEL_REQUESTED', 'UNKNOWN'].includes(p.status) ? (
              <Btn
                label="Refresh status"
                variant="outline"
                loading={busy === `r${p.id}`}
                onPress={() =>
                  run(`r${p.id}`, async () => {
                    await refreshPlan(p.id);
                    plans.reload();
                  })
                }
              />
            ) : null}
            {['SIP', 'XSIP'].includes(p.plan_type) && ['REGISTERED', 'PAUSED'].includes(p.status) && (
              <Manage plan={p} reload={plans.reload} />
            )}
            {p.status === 'REGISTERED' ? (
              <>
                <Btn
                  label="Authorise on NSE"
                  variant="outline"
                  loading={busy === `PLAN${p.id}`}
                  onPress={() => open('PLAN', p.id, 'REGISTER')}
                />
                <Btn
                  label="Cancel SIP"
                  variant="danger"
                  loading={busy === `c${p.id}`}
                  onPress={() => cancel(p)}
                />
              </>
            ) : null}
          </Card>
        ))}

      {!focus?.planId && <H>Auto-debit mandates</H>}
      {mandates.error && <ErrorBox message={mandates.error} onRetry={mandates.reload} />}
      {focus?.mandateId && mandates.data && !mandates.data.some(m => m.id === focus.mandateId) && (
        <Muted>Mandate not found.</Muted>
      )}
      {focus?.planId && plans.data && !plans.data.some(p => p.id === focus.planId) && (
        <Muted>SIP not found.</Muted>
      )}
      {mandates.data
        ?.filter(m => !focus?.planId && (!focus?.mandateId || m.id === focus.mandateId))
        .map(m => (
          <Card key={m.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: t.colors.text, fontWeight: '700' }}>{inr(m.amount)} limit</Text>
              <Pill status={m.status} />
            </View>
            <Row k="Valid" v={`${m.start_date?.slice(0, 10)} → ${m.end_date?.slice(0, 10)}`} />
            <Row k="UMRN" v={m.umrn} />
            {m.remark ? <Muted>{m.remark}</Muted> : null}
            {m.status !== 'APPROVED' && m.status !== 'FAILED' ? (
              <>
                <Btn
                  label="Authorise mandate"
                  variant="outline"
                  loading={busy === `MANDATE${m.id}`}
                  onPress={() => open('MANDATE', m.id)}
                />
                <Btn
                  label="Refresh status"
                  variant="outline"
                  loading={busy === `m${m.id}`}
                  onPress={() =>
                    run(`m${m.id}`, async () => {
                      await refreshMandate(m.id);
                      mandates.reload();
                    })
                  }
                />
              </>
            ) : null}
          </Card>
        ))}
      {focus?.planId ? null : journey.error ? (
        <ErrorBox message={journey.error} onRetry={journey.reload} />
      ) : !journey.data ? (
        <Loading />
      ) : terms?.required && !terms.accepted ? (
        <TermsCard terms={terms} reload={journey.reload} />
      ) : adding ? (
        <Card>
          <H>New eNACH mandate</H>
          {banks.data?.length ? (
            <Chips<number>
              value={bankId}
              onChange={setBankId}
              options={banks.data.map(b => ({ value: b.id, label: `${b.ifsc.slice(0, 4)} ${b.account_no}` }))}
            />
          ) : (
            <Muted>Add a bank account first.</Muted>
          )}
          <Field
            label="Maximum debit amount (₹)"
            value={limit}
            onChangeText={setLimit}
            keyboardType="decimal-pad"
          />
          <Field
            label="Valid until (YYYY-MM-DD)"
            value={endDate}
            onChangeText={setEndDate}
            maxLength={10}
            keyboardType="numbers-and-punctuation"
          />
          <Btn
            label="Create mandate"
            onPress={addMandate}
            loading={busy === 'mandate'}
            disabled={!/^\d+(\.\d{1,2})?$/.test(limit)}
          />
        </Card>
      ) : (
        <Btn label="Add mandate" variant="outline" onPress={() => setAdding(true)} />
      )}
    </MFScreen>
  );
}

function Manage({ plan, reload }: { plan: MFPlan; reload: () => void }) {
  type Action = 'pause' | 'modify' | 'topup';
  const [action, setAction] = useState<Action | null>(null);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayPlus(7));
  const [end, setEnd] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(newIdempotencyKey());
  const paused = plan.status === 'PAUSED';
  const options: { label: string; value: Action }[] = [];
  if (plan.frequency !== 'DAILY') options.push({ label: paused ? 'Resume' : 'Pause', value: 'pause' });
  if (!paused)
    options.push({ label: 'Change amount', value: 'modify' }, { label: 'Annual top-up', value: 'topup' });
  async function send() {
    if (!action || busy) return;
    setBusy(true);
    setError('');
    try {
      if (action === 'topup') {
        const r = await topUpPlan(
          plan.id,
          { topup_amount: amount, start_date: date, end_date: end },
          key.current,
        );
        key.current = newIdempotencyKey();
        if (r.pending) Alert.alert('Top-up processing', 'Refresh your plans before trying again.');
      } else if (action === 'pause')
        await changePlan(plan.id, action, { pause: paused ? 'N' : 'Y', effective_date: date });
      else await changePlan(plan.id, action, { amount });
      setAction(null);
      setAmount('');
      reload();
    } catch (e) {
      const err = toMFError(e, 'Unable to update SIP.');
      setError(err.message);
      if ([400, 422].includes(err.status)) key.current = newIdempotencyKey();
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Chips<Action>
        options={options}
        value={action}
        onChange={a => {
          if (!busy) {
            setAction(action === a ? null : a);
            setAmount('');
            setError('');
          }
        }}
      />
      {action && (
        <>
          {action !== 'pause' && (
            <Field
              label={action === 'modify' ? 'New instalment (INR)' : 'Annual increase (INR)'}
              value={amount}
              keyboardType="decimal-pad"
              onChangeText={setAmount}
            />
          )}
          {action !== 'modify' && (
            <Field label="Effective date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
          )}
          {action === 'topup' && <Field label="End date (YYYY-MM-DD)" value={end} onChangeText={setEnd} />}
          {error && <ErrorBox message={error} />}
          <Btn
            label={'Confirm ' + options.find(o => o.value === action)?.label.toLowerCase()}
            loading={busy}
            onPress={() =>
              Alert.alert('Update SIP?', plan.scheme_code + ' / ' + plan.id, [
                { text: 'Cancel' },
                { text: 'Confirm', onPress: send },
              ])
            }
          />
        </>
      )}
    </>
  );
}
