import React, { useRef, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import {
  cancelPlan, createMandate, getAuthLink, listBanks, listMandates, listPlans, newIdempotencyKey, refreshMandate,
  refreshPlan, toMFError, type MFBank, type MFMandate, type MFPlan,
} from '../../../api/MutualFundInvestAPI';
import { Btn, Card, Chips, ErrorBox, Field, H, Loading, MFScreen, Muted, Pill, Row, inr, useLoad, useMF, useOnFocus } from './ui';

const todayPlus = (days: number) => new Date(Date.now() + days * 86400000 + 5.5 * 3600000).toISOString().slice(0, 10);

export default function MFPlansScreen() {
  const t = useMF();
  const plans = useLoad<MFPlan[]>(listPlans);
  const mandates = useLoad<MFMandate[]>(listMandates);
  const banks = useLoad<MFBank[]>(listBanks);
  useOnFocus(() => { plans.reload(); mandates.reload(); });

  const [busy, setBusy] = useState<string | null>(null);
  const [fail, setFail] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [bankId, setBankId] = useState<number | null>(null);
  const [limit, setLimit] = useState('');
  const [endDate, setEndDate] = useState(todayPlus(365 * 5));
  const mandateKey = useRef(newIdempotencyKey());

  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name); setFail(null);
    try { await fn(); } catch (e) { setFail(toMFError(e, 'Something went wrong.').message); } finally { setBusy(null); }
  };
  const open = (target: 'PLAN' | 'MANDATE', id: number, action?: string) => run(`${target}${id}`, async () => {
    const r = await getAuthLink({ target, id, action });
    if (r.first_holder_link) await Linking.openURL(r.first_holder_link);
  });
  const cancel = (p: MFPlan) => Alert.alert('Cancel SIP?', 'Future instalments will stop once NSE processes this.', [
    { text: 'Keep SIP', style: 'cancel' },
    { text: 'Cancel SIP', style: 'destructive', onPress: () => run(`c${p.id}`, async () => {
      await cancelPlan(p.id, { reason_code: '13', remarks: 'Cancelled by investor' });
      plans.reload();
    }) },
  ]);
  const addMandate = () => run('mandate', async () => {
    if (!bankId) throw new Error('Choose a bank account.');
    try {
      await createMandate({ bank_id: bankId, mandate_type: 'E', amount: limit, start_date: todayPlus(1), end_date: endDate }, mandateKey.current);
      mandateKey.current = newIdempotencyKey();
      setAdding(false); setLimit(''); mandates.reload();
    } catch (e) {
      const err = toMFError(e, 'Unable to create the mandate.');
      if ([400, 409, 422].includes(err.status)) mandateKey.current = newIdempotencyKey();
      throw err;
    }
  });

  const refreshing = plans.refreshing || mandates.refreshing;
  const pull = () => { plans.pull(); mandates.pull(); };

  return (
    <MFScreen title="SIPs & mandates" onRefresh={pull} refreshing={refreshing}>
      {fail ? <ErrorBox message={fail} /> : null}

      <H>Your SIPs</H>
      {plans.loading && !plans.data ? <Loading /> : null}
      {plans.error ? <ErrorBox message={plans.error} onRetry={plans.reload} /> : null}
      {plans.data && !plans.data.length ? <Muted>No SIPs yet. Open a fund and choose Monthly SIP.</Muted> : null}
      {plans.data?.map(p => (
        <Card key={p.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: t.colors.text, fontWeight: '700', flex: 1 }}>{p.scheme_code} · {p.plan_type}</Text>
            <Pill status={p.status} />
          </View>
          <Row k="Amount" v={p.amount ? inr(p.amount) : null} />
          <Row k="Frequency" v={p.frequency} />
          <Row k="Starts" v={p.start_date?.slice(0, 10)} />
          <Row k="Instalments" v={p.installments ? String(p.installments) : null} />
          {p.remark ? <Muted>{p.remark}</Muted> : null}
          {['REGISTERED', 'PAUSED', 'CANCEL_REQUESTED', 'UNKNOWN'].includes(p.status) ? (
            <Btn label="Refresh status" variant="outline" loading={busy === `r${p.id}`}
              onPress={() => run(`r${p.id}`, async () => { await refreshPlan(p.id); plans.reload(); })} />
          ) : null}
          {p.status === 'REGISTERED' ? (
            <>
              <Btn label="Authorise on NSE" variant="outline" loading={busy === `PLAN${p.id}`} onPress={() => open('PLAN', p.id, 'REGISTER')} />
              <Btn label="Cancel SIP" variant="danger" loading={busy === `c${p.id}`} onPress={() => cancel(p)} />
            </>
          ) : null}
        </Card>
      ))}

      <H>Auto-debit mandates</H>
      {mandates.data?.map(m => (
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
              <Btn label="Authorise mandate" variant="outline" loading={busy === `MANDATE${m.id}`} onPress={() => open('MANDATE', m.id)} />
              <Btn label="Refresh status" variant="outline" loading={busy === `m${m.id}`}
                onPress={() => run(`m${m.id}`, async () => { await refreshMandate(m.id); mandates.reload(); })} />
            </>
          ) : null}
        </Card>
      ))}
      {adding ? (
        <Card>
          <H>New eNACH mandate</H>
          {banks.data?.length ? (
            <Chips<number> value={bankId} onChange={setBankId} options={banks.data.map(b => ({ value: b.id, label: `${b.ifsc.slice(0, 4)} ${b.account_no}` }))} />
          ) : <Muted>Add a bank account first.</Muted>}
          <Field label="Maximum debit amount (₹)" value={limit} onChangeText={setLimit} keyboardType="decimal-pad" />
          <Field label="Valid until (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} maxLength={10} keyboardType="numbers-and-punctuation" />
          <Btn label="Create mandate" onPress={addMandate} loading={busy === 'mandate'} disabled={!/^\d+(\.\d{1,2})?$/.test(limit)} />
        </Card>
      ) : <Btn label="Add mandate" variant="outline" onPress={() => setAdding(true)} />}
    </MFScreen>
  );
}
