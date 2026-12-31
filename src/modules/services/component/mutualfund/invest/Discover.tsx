import Svg, { Path, Ellipse } from 'react-native-svg';
import React, { useState } from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Text } from '../MFText';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import {
  getFunds,
  getRecommended,
  getPortfolio,
  getJourney,
  listPlans,
  getFund,
  type Fund,
} from '../../../api/MutualFundInvestAPI';
import {
  useMF,
  useLoad,
  useOnFocus,
  inr,
  H,
  Card,
  Muted,
  Btn,
  FundMark,
  Performance,
  MFScreen,
  Loading,
  ErrorBox,
} from './ui';
type Nav = NativeStackNavigationProp<HomeStackParamList>;
const row = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 } as const;
export function Title({ label, action }: { label: string; action?: () => void }) {
  const { colors: c } = useMF();
  return (
    <View style={row}>
      <View style={{ flex: 1 }}>
        <H>{label}</H>
      </View>
      {action && (
        <TouchableOpacity onPress={action} hitSlop={9} style={{ ...row, gap: 2 }}>
          <Text style={{ color: c.muted, fontWeight: '600' }}>View all</Text>
          <Icon name="chevron-right" size={19} color={c.muted} />
        </TouchableOpacity>
      )}
    </View>
  );
}
export function Grid({ funds, period }: { funds: Fund[]; period: string }) {
  const nav = useNavigation<Nav>(),
    { colors: c } = useMF();
  return (
    <View style={{ gap: 12 }}>
      {[0, 2].map(
        i =>
          funds[i] && (
            <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
              {funds.slice(i, i + 2).map(f => (
                <Card
                  key={f.scheme_code}
                  style={{ flex: 1, minHeight: 154, gap: 9 }}
                  onPress={() => nav.navigate('MFFund', { code: f.scheme_code })}
                >
                  <FundMark name={f.fund_house || f.name} />
                  <Text
                    numberOfLines={3}
                    style={{ color: c.text, fontSize: 14, lineHeight: 20, flexGrow: 1, minHeight: 40 }}
                  >
                    {f.name}
                  </Text>
                  <View style={{ ...row, flexWrap: 'wrap', gap: 3 }}>
                    <Performance value={f.returns[period]} />
                    <Muted>{period.toUpperCase()}</Muted>
                  </View>
                </Card>
              ))}
              {!funds[i + 1] && <View style={{ flex: 1 }} />}
            </View>
          ),
      )}
    </View>
  );
}
export function FundLine({
  fund,
  period,
  note,
  action,
}: {
  fund: Fund;
  period: string;
  note?: string;
  action?: React.ReactNode;
}) {
  const { colors: c } = useMF(),
    nav = useNavigation<Nav>();
  return (
    <View style={{ ...row, gap: 12 }}>
      <FundMark name={fund.fund_house || fund.name} />
      <View style={{ ...row, flex: 1, borderBottomWidth: 1, borderColor: c.border }}>
        <TouchableOpacity
          style={{ ...row, flex: 1, minHeight: 75, paddingVertical: 12 }}
          onPress={() => nav.navigate('MFFund', { code: fund.scheme_code })}
        >
          <View style={{ flex: 1, gap: 5 }}>
            <Text numberOfLines={2} style={{ color: c.text, fontSize: 14, lineHeight: 20 }}>
              {fund.name}
            </Text>
            <Muted style={{ fontSize: 12 }}>
              {note || [fund.scheme_class, fund.category || fund.plan].filter(Boolean).join('  \u00b7  ')}
            </Muted>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Performance value={fund.returns[period]} />
            <Muted style={{ fontSize: 11 }}>{period.toUpperCase()}</Muted>
          </View>
        </TouchableOpacity>
        {action}
      </View>
    </View>
  );
}
const topics = ['3Y returns', 'Index funds', 'Silver funds', 'Flexi cap', 'Mid cap', 'Small cap'];

function CollectionArt({ index }: { index: number }) {
  const deep = '#155B6A',
    mint = '#6BC4B2',
    ice = '#C5DBE9';
  const block = (x: number, y: number, w: number, h: number, key: number) => (
    <React.Fragment key={key}>
      <Path fill={deep} d={`M${x - w} ${y}l${w} ${w / 2}v${h}l-${w} -${w / 2}z`} />
      <Path fill={mint} d={`M${x + w} ${y}l-${w} ${w / 2}v${h}l${w} -${w / 2}z`} />
      <Path
        fill={ice}
        stroke={deep}
        strokeWidth={0.6}
        d={`M${x - w} ${y}l${w} -${w / 2}l${w} ${w / 2}l-${w} ${w / 2}z`}
      />
    </React.Fragment>
  );
  return (
    <Svg width={54} height={54} viewBox="0 0 64 64">
      {index === 0 && (
        <>
          {block(29, 36, 24, 13, 0)}
          {[25, 20, 15, 10].map(y => (
            <React.Fragment key={y}>
              <Ellipse cx={28} cy={y + 4} rx={12} ry={6} fill={mint} stroke={deep} />
              <Ellipse cx={28} cy={y} rx={12} ry={6} fill={ice} stroke={deep} />
            </React.Fragment>
          ))}
          <Path fill={mint} d="M50 5l2 7 6 2-6 2-2 7-2-7-6-2 6-2z" />
        </>
      )}
      {index === 1 && (
        <>
          <Path fill={deep} d="M3 32L25 3l32 20-9 35H19z" />
          <Path fill={mint} stroke={deep} d="M7 31L26 6l24 17-13 19z" />
          <Path fill={ice} stroke={deep} strokeWidth={2} d="M9 32L45 9l13 24-37 18z" />
          <Path fill={mint} stroke={deep} d="M3 30h36l9 11 9-4-8 22H18z" />
          <Path fill={deep} d="M46 41l12-6 2 7-11 5z" />
        </>
      )}
      {index === 2 && (
        <>
          {block(20, 36, 17, 8, 0)}
          {block(44, 36, 17, 8, 1)}
          {block(32, 24, 20, 9, 2)}
          <Path fill={ice} d="M5 5l2 7 6 2-6 2-2 7-2-7-3-2 3-2z" />
        </>
      )}
      {index === 3 && (
        <>
          {block(16, 40, 10, 12, 0)}
          {block(34, 29, 10, 23, 1)}
          {block(51, 14, 10, 38, 2)}
          <Path stroke={mint} strokeWidth={3} fill="none" d="M4 25l11-12 8 5L36 4M28 4h8v8" />
        </>
      )}
      {index === 4 && (
        <>
          {block(30, 19, 22, 29, 0)}
          {block(39, 37, 18, 12, 1)}
          <Path fill={deep} d="M35 31l13-6v7l-13 6zm6 18 7-4v9l-7 4z" />
        </>
      )}
      {index === 5 && (
        <>
          {block(30, 23, 22, 23, 0)}
          <Path fill={ice} d="M10 30l15 8v8l-15-8zM30 34l22-11 8 10-22 12z" />
          <Path fill={mint} d="M34 32l5-3 8 10-5 3zm10-5 5-3 8 10-5 3z" />
        </>
      )}
    </Svg>
  );
}
function Art({ name, size = 42 }: { name: string; size?: number }) {
  const { isDark } = useMF();
  return (
    <View style={{ width: size + 6, height: size + 6, alignItems: 'center', justifyContent: 'center' }}>
      <Icon
        name={name}
        size={size}
        color={isDark ? '#155C70' : '#087965'}
        style={{ position: 'absolute', left: 0, top: 6 }}
      />
      <Icon
        name={name}
        size={size}
        color={isDark ? '#75C9BC' : '#51BAAB'}
        style={{ position: 'absolute', left: 2, top: 3 }}
      />
      <Icon
        name={name}
        size={size}
        color={isDark ? '#BEDBE9' : '#376D86'}
        style={{ position: 'absolute', left: 4, top: 0 }}
      />
    </View>
  );
}
function Analysis() {
  const { data, reload } = useLoad(getPortfolio);
  useOnFocus(reload);
  const { colors: c } = useMF();
  if (!data?.holdings.length) return null;
  const bands = [
    { label: 'In gain', color: c.primary },
    { label: 'Unchanged', color: c.muted },
    { label: 'In loss', color: c.loss },
  ];
  const values = [0, 0, 0];
  for (const h of data.holdings) {
    if (h.needs_review || h.current_value == null || h.gain == null) return null;
    values[h.gain > 0 ? 0 : h.gain < 0 ? 2 : 1] += h.current_value;
  }
  const total = values.reduce((a, b) => a + b, 0);
  if (!total) return null;
  return (
    <>
      <H>Portfolio analysis</H>
      <Card style={{ gap: 16 }}>
        <H>Current value by return</H>
        <View style={{ height: 5, borderRadius: 4, overflow: 'hidden', flexDirection: 'row' }}>
          {bands.map((b, i) =>
            values[i] > 0 ? (
              <View key={i} style={{ flex: values[i] / total, backgroundColor: b.color }} />
            ) : null,
          )}
        </View>
        <View style={row}>
          {bands.map((b, i) => (
            <View key={i} style={{ flex: 1, gap: 4 }}>
              <Muted style={{ fontSize: 11 }}>{b.label.toUpperCase()}</Muted>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: b.color, fontWeight: '600' }}>
                {inr(String(values[i]))}
              </Text>
            </View>
          ))}
        </View>
      </Card>
    </>
  );
}
export function Explore({
  version,
  active,
  offline,
}: {
  version: number;
  active: boolean;
  offline?: boolean;
}) {
  const nav = useNavigation<Nav>(),
    { colors: c } = useMF();
  const rec = useLoad(getRecommended, [version]);
  const rising = useLoad(() => getFunds('', 'return_6m', 0), [version]);
  const list = useLoad(() => getFunds('', 'return_3y', 0), [version]);
  const [filter, setFilter] = useState('');
  const [period, setPeriod] = useState('3y');
  const filtered = useLoad(
    () => (filter || period !== '3y' ? getFunds(filter, 'return_' + period, 0) : Promise.resolve(null)),
    [filter, period, version],
  );
  const page = filter || period !== '3y' ? filtered : list;
  const all = () => nav.navigate('MFSchemes', { view: 'return_3y' });
  const shelves = rec.data?.shelves.filter(s => s.funds.length) ?? [];
  const [shelf, setShelf] = useState(0);
  const first = shelves[shelf] ?? shelves[0];
  const picks = first?.funds || list.data?.funds || [];
  const six = (rising.data?.funds || []).filter(f => f.returns['6m'] != null && f.returns['6m']! > 0);
  const tools = [
    { label: 'Portfolio', icon: 'chart-pie', open: () => nav.navigate('MFPortfolio') },
    { label: 'Activity', icon: 'history', open: () => nav.navigate('MFActivity') },
    { label: 'SIP calculator', icon: 'percent', open: () => nav.navigate('SIPCalculator') },
    { label: 'Compare funds', icon: 'scale-balance', open: () => nav.navigate('MFSchemes', { compare: '' }) },
    {
      label: 'All tools',
      icon: 'calculator-variant-outline',
      open: () => nav.navigate('MutualFundCalculators'),
    },
  ];
  return (
    <>
      {rec.loading ? (
        <Loading />
      ) : rec.error && !offline && !page.error ? (
        <ErrorBox message={rec.error} onRetry={rec.reload} />
      ) : null}
      {!!picks.length && (
        <>
          <Title label={first ? 'Recommended funds' : 'Explore funds'} action={all} />
          {shelves.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {shelves.map((s, i) => (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => setShelf(i)}
                  style={{
                    paddingVertical: 7,
                    paddingHorizontal: 12,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: s === first ? c.primary : c.border,
                  }}
                >
                  <Text style={{ color: s === first ? c.primary : c.text, fontSize: 12 }}>{s.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
          {first && (
            <Muted>
              {first.title} / Ranked by {first.ranked_by}
            </Muted>
          )}
          <Grid funds={picks} period={first?.ranked_by?.startsWith('1') ? '1y' : '3y'} />
          {first && <Muted>{rec.data?.disclaimer}</Muted>}
        </>
      )}
      {active && <Analysis />}
      <H>Collections</H>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 24 }}>
        {topics.map((name, i) => (
          <TouchableOpacity
            key={name}
            onPress={() =>
              i === 0
                ? all()
                : nav.navigate('MFSchemes', {
                    view: 'name',
                    search: i === 1 ? 'Index' : i === 2 ? 'Silver' : name,
                  })
            }
            style={{ width: '33.33%', alignItems: 'center', gap: 10 }}
          >
            <CollectionArt index={i} />
            <Text style={{ color: c.text, fontSize: 13 }}>{name}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {!!six.length && (
        <>
          <Title label="Rising funds" action={() => nav.navigate('MFSchemes', { view: 'return_6m' })} />
          <Grid funds={six} period="6m" />
        </>
      )}
      <H>Products &amp; tools</H>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {tools.map(x => (
          <TouchableOpacity key={x.label} style={{ flex: 1, gap: 10, alignItems: 'center' }} onPress={x.open}>
            <Art name={x.icon} size={30} />
            <Text style={{ color: c.text, fontSize: 12, lineHeight: 18, textAlign: 'center' }}>
              {x.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {!offline && (
        <>
          {' '}
          <Title label="All Mutual Funds" action={all} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {['Sort by', 'Index', 'Flexi Cap', 'Sectoral', 'Small Cap'].map((v, i) => (
              <TouchableOpacity
                key={v}
                onPress={() =>
                  i ? setFilter(filter === v ? '' : v) : nav.navigate('MFSchemes', { view: 'name' })
                }
                style={{
                  ...row,
                  borderRadius: 24,
                  borderWidth: 1,
                  borderColor: v === filter ? c.primary : c.border,
                  paddingVertical: 9,
                  paddingHorizontal: 13,
                }}
              >
                {!i && <Icon name="sort-variant" size={17} color={c.text} />}
                <Text style={{ color: v === filter ? c.primary : c.text, fontSize: 13, fontWeight: '600' }}>
                  {v}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View>
            <View style={row}>
              <Muted>{page.data?.total ?? '...'} funds</Muted>
              <TouchableOpacity
                hitSlop={8}
                onPress={() => setPeriod(period === '3y' ? '1y' : period === '1y' ? '6m' : '3y')}
              >
                <Text style={{ color: c.text, fontWeight: '600' }}>
                  &lt; &gt; {period.toUpperCase()} Returns
                </Text>
              </TouchableOpacity>
            </View>
            {page.loading ? (
              <Loading />
            ) : page.error ? (
              <ErrorBox message={page.error} onRetry={page.reload} />
            ) : (
              page.data?.funds.slice(0, 6).map(f => <FundLine key={f.scheme_code} fund={f} period={period} />)
            )}
            {page.data?.total === 0 && <Muted>No funds available for this selection.</Muted>}
          </View>
        </>
      )}
    </>
  );
}

export function MFSips() {
  const nav = useNavigation<Nav>(),
    { colors: c } = useMF();
  const [cancelled, setCancelled] = useState(false);
  const account = useLoad(async () => {
    const j = await getJourney();
    return { active: j.ready_to_invest, plans: j.ready_to_invest ? await listPlans() : [] };
  });
  useOnFocus(account.reload);
  const options = useLoad(async () => {
    const page = await getFunds('', 'return_3y', 0);
    const details = await Promise.allSettled(
      page.funds
        .filter(f => f.purchase_allowed)
        .slice(0, 5)
        .map(f => getFund(f.scheme_code)),
    );
    if (details.length && details.every(d => d.status === 'rejected'))
      throw new Error('Unable to load SIP options');
    return details.flatMap(d => {
      if (d.status !== 'fulfilled') return [];
      const min = d.value.sip.find(r => r.frequency === 'MONTHLY')?.min_amount;
      return min != null && min > 0 && min <= 500 ? [{ fund: d.value, min }] : [];
    });
  });
  const plans = (account.data?.plans || []).filter(p => ['SIP', 'XSIP'].includes(p.plan_type));
  const monthly = plans
    .filter(p => p.frequency === 'MONTHLY' && p.status === 'REGISTERED')
    .reduce((sum, p) => sum + Number(p.amount), 0);
  return (
    <MFScreen
      title="Mutual Funds"
      section="SIPs"
      refreshing={account.refreshing || options.refreshing}
      onRefresh={() => {
        account.pull();
        options.pull();
      }}
    >
      {account.loading ? (
        <Loading />
      ) : account.error ? (
        <ErrorBox message={account.error} onRetry={account.reload} />
      ) : (
        <>
          <Card style={{ padding: 0, gap: 0 }}>
            <View style={{ padding: 16, gap: 8 }}>
              <Muted style={{ letterSpacing: 1.6, fontWeight: '700', fontSize: 11 }}>
                MONTHLY SIP AMOUNT
              </Muted>
              <Text style={{ color: c.text, fontWeight: '700', fontSize: 23 }}>{inr(String(monthly))}</Text>
            </View>
            <TouchableOpacity
              style={{ ...row, borderTopWidth: 1, borderColor: c.border, padding: 15 }}
              onPress={() => setCancelled(!cancelled)}
            >
              <Icon name="calendar-blank-outline" color={c.text} size={18} />
              <Text style={{ flex: 1, color: c.text }}>
                {cancelled ? 'Hide cancelled SIPs' : 'View cancelled SIPs'}
              </Text>
              <Icon name={cancelled ? 'chevron-up' : 'chevron-right'} size={18} color={c.muted} />
            </TouchableOpacity>
          </Card>
          {cancelled && !plans.some(p => p.status === 'CANCELLED') && <Muted>No cancelled SIPs.</Muted>}
          {plans
            .filter(p => (cancelled ? p.status === 'CANCELLED' : p.status !== 'CANCELLED'))
            .map(p => (
              <TouchableOpacity
                key={p.id}
                onPress={() => nav.navigate('MFPlans', { planId: p.id })}
                style={row}
              >
                <View>
                  <H>{p.scheme_code}</H>
                  <Muted>
                    {p.frequency} / {p.status}
                  </Muted>
                </View>
                <H>{inr(p.amount)}</H>
              </TouchableOpacity>
            ))}
          {account.data?.active && (
            <Btn label="Manage SIPs and mandates" variant="outline" onPress={() => nav.navigate('MFPlans')} />
          )}
        </>
      )}
      {options.loading ? (
        <Loading />
      ) : options.error ? (
        <ErrorBox message={options.error} onRetry={options.reload} />
      ) : options.data?.length ? (
        <View>
          <View style={row}>
            <H>SIPs up to {'\u20b9'}500</H>
            <Muted>3Y Returns</Muted>
          </View>
          {options.data.map(({ fund, min }) => (
            <FundLine key={fund.scheme_code} fund={fund} period="3y" note={'Min ' + inr(String(min))} />
          ))}
        </View>
      ) : (
        <Muted>Open a fund to check its SIP minimum and available frequencies.</Muted>
      )}
      <Btn label="Explore funds" onPress={() => nav.navigate('MFSchemes', { view: 'return_3y' })} />
      <Btn label="SIP calculator" variant="outline" onPress={() => nav.navigate('SIPCalculator')} />
    </MFScreen>
  );
}
