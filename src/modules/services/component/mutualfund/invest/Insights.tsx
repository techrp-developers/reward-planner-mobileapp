import React, { useState } from 'react';
import { ScrollView, View, Linking } from 'react-native';
import { Text } from '../MFText';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import {
  getAuthLink,
  getDue,
  getRecommended,
  getCollections,
  portfolioHistory,
  statement,
  StatementKind,
  toMFError,
} from '../../../api/MutualFundInvestAPI';
import {
  FundMark,
  Performance,
  Btn,
  Card,
  Chips,
  ErrorBox,
  H,
  Loading,
  MFScreen,
  Muted,
  Row,
  inr,
  useLoad,
  useMF,
  useOnFocus,
} from './ui';
import Svg, { Polyline } from 'react-native-svg';
type Nav = NativeStackNavigationProp<HomeStackParamList>;
export function Due({ version, terms }: { version: number; terms: React.ReactNode }) {
  const nav = useNavigation<Nav>(),
    t = useMF();
  const { data, error, reload } = useLoad(getDue, [version]);
  useOnFocus(reload);
  const [issue, setIssue] = useState('');
  const [busy, setBusy] = useState('');
  async function act(type: string, id: number) {
    setBusy(type + id);
    setIssue('');
    try {
      const target = type === 'MANDATE_AUTHORISE' ? 'MANDATE' : 'ORDER';
      const link = await getAuthLink({ target, id });
      if (!link.first_holder_link) throw new Error('Link unavailable');
      await Linking.openURL(link.first_holder_link);
      if (target === 'ORDER') nav.navigate('MFOrderDetail', { orderId: id });
      else nav.navigate('MFPlans');
    } catch (e) {
      setIssue(toMFError(e, 'Unable to open NSE.').message);
    } finally {
      setBusy('');
    }
  }
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data?.counts.total) return <>{terms}</>;
  return (
    <Card style={{ backgroundColor: t.colors.primarySoft }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <H>Due in the next 30 days</H>
        <Text style={{ color: t.colors.primary, fontWeight: '800' }}>{data.counts.total}</Text>
      </View>
      {issue ? <ErrorBox message={issue} /> : null}
      {data.actions.map(a =>
        a.type === 'TERMS' ? (
          <React.Fragment key="terms">{terms}</React.Fragment>
        ) : (
          <Card key={a.type + a.reference_id}>
            <H>{a.title}</H>
            <Muted>{a.message}</Muted>
            <Btn
              label={a.action.label + ' on NSE'}
              disabled={!!busy}
              loading={busy === a.type + a.reference_id}
              onPress={() => act(a.type, a.reference_id)}
            />
          </Card>
        ),
      )}
      {!data.actions.some(a => a.type === 'TERMS') && terms}
      {data.sips.map(s => (
        <Card key={s.plan_id} onPress={() => nav.navigate('MFPlans')}>
          <H>{s.scheme_name}</H>
          <Row k={'SIP due ' + s.due_date} v={inr(s.amount)} />
          {s.warning && <Muted style={{ color: '#B45309' }}>{s.warning} Tap to set up autopay.</Muted>}
        </Card>
      ))}
      {data.mandates_expiring.map(m => (
        <Card key={m.mandate_id} onPress={() => nav.navigate('MFPlans')}>
          <Row k={'Autopay ends ' + m.end_date} v={inr(m.amount)} />
        </Card>
      ))}
    </Card>
  );
}
export function Shelves({ collections = false, version = 0 }: { collections?: boolean; version?: number }) {
  const nav = useNavigation<Nav>(),
    t = useMF();
  const { data, error, reload, loading } = useLoad(
    async () => (collections ? { shelves: await getCollections(), disclaimer: '' } : getRecommended()),
    [collections, version],
  );
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading) return <Loading />;
  if (!data?.shelves.length) return collections ? null : <Shelves collections version={version} />;
  return (
    <>
      <H>{collections ? 'Collections' : 'Recommended funds'}</H>
      {data.shelves.map(s => (
        <View key={s.key} style={{ gap: 6 }}>
          <Text style={{ color: t.colors.text, fontWeight: '700' }}>{s.title}</Text>
          {!!s.ranked_by && <Muted>Ranked by {s.ranked_by}</Muted>}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingBottom: 6 }}
          >
            {s.funds.map(f => (
              <Card
                key={f.scheme_code}
                style={{ width: 232 }}
                onPress={() => nav.navigate('MFFund', { code: f.scheme_code })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <FundMark name={f.name} />
                  <Muted style={{ flex: 1 }}>{f.category}</Muted>
                </View>
                <H>{f.name}</H>
                {!!f.reason && <Muted>{f.reason}</Muted>}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Muted>1Y return</Muted>
                  <Performance value={f.returns['1y']} />
                </View>
                <Row
                  k="Minimum"
                  v={f.min_purchase_amount == null ? 'NA' : inr(String(f.min_purchase_amount))}
                />
              </Card>
            ))}
          </ScrollView>
        </View>
      ))}
      {!!data.disclaimer && <Muted>{data.disclaimer}</Muted>}
    </>
  );
}
export function MFStatements() {
  const [kind, setKind] = useState<StatementKind>('transactions');
  const { data, error, loading, reload } = useLoad(() => statement(kind), [kind]);
  return (
    <MFScreen title="Statements">
      <Chips<StatementKind>
        value={kind}
        onChange={setKind}
        options={[
          { label: 'Transactions', value: 'transactions' },
          { label: 'Holdings', value: 'holdings' },
          { label: 'Realised gains', value: 'gains' },
        ]}
      />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        data && (
          <>
            <Muted>{data.note}</Muted>
            {!!data.warnings?.length && (
              <ErrorBox message="Some sales could not be matched to purchases. Figures may be incomplete." />
            )}
            {!data.rows.length && <Muted>No records yet.</Muted>}
            {data.rows.map((r, i) => (
              <Card key={i}>
                <H>{r.scheme_name || r.scheme_code}</H>
                {Object.entries(r)
                  .filter(([k, v]) => k !== 'scheme_name' && v != null && typeof v !== 'object')
                  .map(([k, v]) => (
                    <Row key={k} k={k.replace(/_/g, ' ')} v={String(v)} />
                  ))}
              </Card>
            ))}
          </>
        )
      )}
    </MFScreen>
  );
}
export function ValueChart() {
  const { data, error, reload } = useLoad(portfolioHistory);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data || data.points.length < 2) return null;
  const p = data.points,
    max = Math.max(1, ...p.map(x => Math.max(x.invested, x.value)));
  const line = (key: 'invested' | 'value') =>
    p.map((x, i) => [(i * 300) / (p.length - 1), 110 - (100 * x[key]) / max].join(',')).join(' ');
  return (
    <Card>
      <H>Portfolio over one year</H>
      <Muted>Indigo: invested / Green: value</Muted>
      <Svg width="100%" height={120} viewBox="0 0 300 120">
        <Polyline points={line('invested')} stroke="#6976DD" strokeWidth={2} fill="none" />
        <Polyline points={line('value')} stroke="#159568" strokeWidth={2} fill="none" />
      </Svg>
      <Row k={p[0].date} v={p[p.length - 1].date} />
      <Muted>{data.note}</Muted>
    </Card>
  );
}
