import { FundLine } from './Discover';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import React, { useEffect, useState } from 'react';
import { TouchableOpacity, Alert, Linking, View } from 'react-native';
import { Text } from '../MFText';
import Svg, { Polyline, Line, Circle } from 'react-native-svg';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import {
  switchFund,
  newIdempotencyKey,
  getCategories,
  compareFunds,
  marketStatus,
  acceptTerms,
  getActivity,
  getFund,
  getFunds,
  getJourney,
  getNav,
  getPortfolio,
  getWatchlist,
  saveFund,
  searchSchemes,
  toMFError,
  type Fund,
  type MFJourney,
} from '../../../api/MutualFundInvestAPI';
import {
  FundMark,
  Performance,
  Btn,
  Card,
  Chips,
  ErrorBox,
  Field,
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

import { Shelves, ValueChart } from './Insights';
type Nav = NativeStackNavigationProp<HomeStackParamList>;
const money = (v: number | null) => (v == null ? '—' : inr(String(v)));
const pct = (v: number | null) => (v == null ? '—' : Number(v.toFixed(2)) + '%');
const spread = {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 8,
} as const;

function Returns({ fund, full }: { fund: Fund; full?: boolean }) {
  return (
    <View style={spread}>
      {(full ? ['1m', '3m', '6m'] : ['1y', '3y', '5y']).map(key => {
        const value = fund.returns[key];
        return (
          <View key={key}>
            <Muted>
              {key.toUpperCase()}
              {['3y', '5y'].includes(key) ? ' CAGR' : ''}
            </Muted>
            <Performance value={value} />
          </View>
        );
      })}
    </View>
  );
}

export function MFSchemesScreen() {
  const nav = useNavigation<Nav>();
  const { params } = useRoute<RouteProp<HomeStackParamList, 'MFSchemes'>>();
  const t = useMF();
  const [text, setText] = useState(params?.search || '');
  const [query, setQuery] = useState(params?.search || '');
  const [sort, setSort] = useState<string>(params?.view || 'name');
  const [filters, setFilters] = useState(false);
  useEffect(() => {
    setSort(params?.view || 'name');
    setText(params?.search || '');
    setQuery(params?.search || '');
    setAsset('');
    setCategory('');
    setOffset(0);
    setFilters(false);
    setPeriod(params?.view?.startsWith('return_') ? params.view.slice(7) : '3y');
    setCodes(params?.compare ? [params.compare] : []);
    setEditing(false);
  }, [params]);
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(text.trim());
      setOffset(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [text]);
  const groups = useLoad(getCategories);
  const [asset, setAsset] = useState('');
  const [category, setCategory] = useState('');
  const [codes, setCodes] = useState<string[]>(params?.compare ? [params.compare] : []);
  const [period, setPeriod] = useState('3y');
  const [editing, setEditing] = useState(false);
  const [removeError, setRemoveError] = useState('');
  const [removing, setRemoving] = useState(false);
  const remove = async (code: string) => {
    setRemoving(true);
    setRemoveError('');
    try {
      await saveFund(code, true);
      await reload();
    } catch (e) {
      setRemoveError(toMFError(e, 'Unable to remove fund.').message);
    } finally {
      setRemoving(false);
    }
  };

  const comparison = useLoad(() => (codes.length < 2 ? Promise.resolve([]) : compareFunds(codes)), [codes]);
  const saved = sort === 'saved';
  const { data, error, loading, reload, pull, refreshing } = useLoad(async () => {
    if (!saved) return getFunds(query, sort, offset, category || undefined, asset || undefined);
    const funds = (await getWatchlist()).filter(f => f.name.toLowerCase().includes(query.toLowerCase()));
    return { funds: funds.slice(offset, offset + 15), total: funds.length };
  }, [query, sort, offset, category, asset]);
  useOnFocus(reload);
  return (
    <MFScreen
      title="Mutual Funds"
      section={saved ? 'Watchlist' : 'Explore'}
      onRefresh={pull}
      refreshing={refreshing}
    >
      {!saved && (
        <Field
          label="Search funds"
          placeholder="Enter a fund name"
          maxLength={80}
          value={text}
          onChangeText={setText}
        />
      )}
      {!saved && (
        <Chips<string>
          value={sort}
          onChange={v => {
            setOffset(0);
            setSort(v);
            if (v.startsWith('return_')) setPeriod(v.slice(7));
          }}
          options={[
            { label: 'A–Z', value: 'name' },
            { label: '6M return', value: 'return_6m' },
            { label: '1Y return', value: 'return_1y' },
            { label: '3Y CAGR', value: 'return_3y' },
          ]}
        />
      )}
      {!saved && !!groups.data?.length && (
        <Text
          accessibilityRole="button"
          onPress={() => setFilters(!filters)}
          style={{ color: t.colors.primary, fontWeight: '700', paddingVertical: 6 }}
        >
          {filters ? 'Hide filters' : category || asset || 'Filter by category'}
        </Text>
      )}
      {!saved && filters && !!groups.data?.length && (
        <>
          <Chips
            value={asset}
            onChange={(v: string) => {
              setAsset(v);
              setCategory('');
              setOffset(0);
            }}
            options={[
              { label: 'All classes', value: '' },
              ...groups.data.map(g => ({ value: g.scheme_class, label: g.scheme_class })),
            ]}
          />
          {!!asset && (
            <Chips
              value={category}
              onChange={(v: string) => {
                setCategory(v);
                setOffset(0);
              }}
              options={[
                { label: 'All categories', value: '' },
                ...(groups.data.find(g => g.scheme_class === asset)?.categories ?? []).map(c => ({
                  value: c.category,
                  label: c.category,
                })),
              ]}
            />
          )}
        </>
      )}
      {!saved && params?.compare !== undefined && !codes.length && (
        <Muted>Select two to four funds to compare returns.</Muted>
      )}
      {!saved && !!codes.length && (
        <Card>
          <H>Compare funds ({codes.length}/4)</H>
          {codes.length === 1 ? (
            <Muted>Select another fund to compare returns.</Muted>
          ) : comparison.loading ? (
            <Loading />
          ) : comparison.error ? (
            <ErrorBox message={comparison.error} onRetry={comparison.reload} />
          ) : (
            comparison.data?.map(f => (
              <View key={f.scheme_code} style={{ gap: 6 }}>
                <Muted>{f.name}</Muted>
                <Returns fund={f} />
              </View>
            ))
          )}
          <Btn label="Clear comparison" variant="outline" onPress={() => setCodes([])} />
        </Card>
      )}
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        data && (
          <>
            <View style={spread}>
              <Muted>{saved ? 'Mutual Funds' : data.total + ' regular funds'}</Muted>
              <TouchableOpacity
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setPeriod(period === '3y' ? '1y' : period === '1y' ? '5y' : '3y')}
              >
                <Text style={{ fontWeight: '600', color: t.colors.muted }}>
                  &lt; &gt; {period.toUpperCase()} Returns
                </Text>
              </TouchableOpacity>
            </View>
            {!data.funds.length && (
              <View style={{ paddingVertical: 26, alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    backgroundColor: t.colors.primarySoft,
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialCommunityIcons
                    name={saved ? 'bookmark-outline' : 'magnify'}
                    size={30}
                    color={t.colors.primary}
                  />
                </View>
                <H>
                  {query || asset || offset
                    ? 'No matching funds'
                    : saved
                    ? 'Your watchlist is empty'
                    : 'No regular funds available'}
                </H>
                <Muted style={{ textAlign: 'center' }}>
                  {query || asset || offset
                    ? 'Try another fund name or clear the filters.'
                    : saved
                    ? 'Save a fund to track its returns here.'
                    : 'Pull down to check for new listings.'}
                </Muted>
                <View style={{ minWidth: 160 }}>
                  {query || asset || offset ? (
                    <Btn
                      variant="outline"
                      label="Clear filters"
                      onPress={() => {
                        setText('');
                        setQuery('');
                        setAsset('');
                        setCategory('');
                        setOffset(0);
                      }}
                    />
                  ) : saved ? (
                    <Btn label="Explore funds" onPress={() => nav.navigate('MFInvestHome')} />
                  ) : (
                    <Btn label="Refresh" variant="outline" onPress={reload} />
                  )}
                </View>
              </View>
            )}
            {offset > 0 && (
              <Btn label="Previous page" variant="outline" onPress={() => setOffset(offset - 15)} />
            )}
            <View>
              {data.funds.map(f => (
                <FundLine
                  key={f.scheme_code}
                  fund={f}
                  period={period}
                  action={
                    saved ? (
                      editing ? (
                        <TouchableOpacity
                          disabled={removing}
                          accessibilityLabel={'Remove ' + f.name}
                          onPress={() => remove(f.scheme_code)}
                          hitSlop={9}
                        >
                          <MaterialCommunityIcons
                            name="minus-circle-outline"
                            color={t.colors.loss}
                            size={23}
                          />
                        </TouchableOpacity>
                      ) : null
                    ) : (
                      <TouchableOpacity
                        hitSlop={8}
                        accessibilityLabel={'Compare ' + f.name}
                        disabled={codes.length >= 4 && !codes.includes(f.scheme_code)}
                        onPress={() =>
                          setCodes(prev =>
                            prev.includes(f.scheme_code)
                              ? prev.filter(c => c !== f.scheme_code)
                              : [...prev, f.scheme_code],
                          )
                        }
                      >
                        <MaterialCommunityIcons
                          name={
                            codes.includes(f.scheme_code) ? 'checkbox-marked-circle' : 'plus-circle-outline'
                          }
                          size={21}
                          color={t.colors.primary}
                        />
                      </TouchableOpacity>
                    )
                  }
                />
              ))}
            </View>
            {removeError && <ErrorBox message={removeError} />}
            {saved && (
              <View style={spread}>
                <TouchableOpacity onPress={() => nav.push('MFSchemes', { view: 'name' })}>
                  <Text style={{ color: t.colors.primary, fontWeight: '700' }}>Add funds</Text>
                </TouchableOpacity>
                {!!data.total && (
                  <TouchableOpacity onPress={() => setEditing(!editing)}>
                    <Text style={{ color: t.colors.primary, fontWeight: '700' }}>
                      {editing ? 'Done' : 'Edit watchlist'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            {offset + 15 < data.total && (
              <Btn label="Next page" variant="outline" onPress={() => setOffset(offset + 15)} />
            )}
            {!saved && !query && !asset && !offset && <Shelves collections />}
            <Muted>Past performance does not guarantee future returns.</Muted>
          </>
        )
      )}
    </MFScreen>
  );
}

export function TermsCard({ terms, reload }: { terms: MFJourney['terms']; reload: () => void }) {
  const [viewed, setViewed] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!terms?.required || terms.accepted) return null;
  const { url, version } = terms;
  const accept = async () => {
    setBusy(true);
    try {
      await acceptTerms(version);
      await reload();
    } catch (e) {
      setError(toMFError(e, 'Unable to accept terms.').message);
      setViewed('');
      reload();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <H>Terms and risk disclosure</H>
      <Muted>Review version {version} before investing.</Muted>
      {url && /^https:\/\//i.test(url) ? (
        <Btn
          label="Read terms"
          variant="outline"
          onPress={() =>
            Linking.openURL(url)
              .then(() => setViewed(version))
              .catch(() => setError('Unable to open terms.'))
          }
        />
      ) : (
        <Muted>Terms are currently unavailable.</Muted>
      )}
      {error ? <ErrorBox message={error} /> : null}
      {viewed === version && <Btn label="I accept these terms" loading={busy} onPress={accept} />}
    </Card>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false),
    { colors: c } = useMF();
  return (
    <View style={{ borderBottomWidth: 1, borderColor: c.border, paddingBottom: open ? 18 : 0 }}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ ...spread, minHeight: 72 }}
      >
        <View style={{ flex: 1 }}>
          <H>{title}</H>
        </View>
        <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} color={c.text} size={25} />
      </TouchableOpacity>
      {open && <View style={{ gap: 14 }}>{children}</View>}
    </View>
  );
}
function History({ fund, range, setRange }: { fund: Fund; range: string; setRange: (v: string) => void }) {
  const { colors: c } = useMF();
  const { data, error, loading, reload } = useLoad(
    () => getNav(fund.scheme_code, range),
    [fund.scheme_code, range],
  );
  const [width, setWidth] = useState(1),
    [index, setIndex] = useState<number | null>(null);
  const points = data?.points || [];
  const values = points.map(p => p.nav),
    min = Math.min(...values),
    max = Math.max(...values);
  const x = (i: number) => (300 * i) / (points.length - 1),
    y = (v: number) => (min === max ? 75 : 144 - (138 * (v - min)) / (max - min));
  const value =
    range === 'ALL'
      ? points.length > 1 && min > 0
        ? (values[values.length - 1] / values[0] - 1) * 100
        : null
      : fund.returns[range.toLowerCase()];
  const color = value != null && value < 0 ? c.loss : c.primary;
  const point = index == null ? null : points[index];
  const select = (px: number) =>
    setIndex(Math.max(0, Math.min(points.length - 1, Math.round((px / width) * (points.length - 1)))));
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Text style={{ fontSize: 27, fontWeight: '700', color: value == null ? c.muted : color }}>
          {pct(value)}
        </Text>
        <Muted>
          {range} {['3Y', '5Y'].includes(range) ? 'annualised' : 'return'}
        </Muted>
      </View>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : points.length < 2 ? (
        <Muted>History is being built.</Muted>
      ) : (
        <>
          <Text style={{ color: c.text, textAlign: 'right', fontSize: 12 }}>
            NAV: {(point || points[points.length - 1]).nav} | {(point || points[points.length - 1]).date}
          </Text>
          <View
            style={{ height: 218 }}
            onLayout={e => setWidth(e.nativeEvent.layout.width)}
            onStartShouldSetResponder={() => true}
            onResponderGrant={e => select(e.nativeEvent.locationX)}
            onResponderMove={e => select(e.nativeEvent.locationX)}
            onResponderRelease={() => setIndex(null)}
            onResponderTerminate={() => setIndex(null)}
          >
            <View pointerEvents="none">
              <Svg width="100%" height={218} viewBox="0 0 300 150" preserveAspectRatio="none">
                <Polyline
                  fill="none"
                  stroke={color}
                  strokeWidth={1.6}
                  points={points.map((p, i) => x(i) + ',' + y(p.nav)).join(' ')}
                />
                {point && index != null && (
                  <>
                    <Line x1={x(index)} x2={x(index)} y1={0} y2={150} stroke={c.muted} strokeWidth={0.7} />
                    <Circle cx={x(index)} cy={y(point.nav)} r={7} fill={color} opacity={0.24} />
                    <Circle
                      cx={x(index)}
                      cy={y(point.nav)}
                      r={3.5}
                      fill={color}
                      stroke={c.text}
                      strokeWidth={0.8}
                    />
                  </>
                )}
              </Svg>
            </View>
          </View>
        </>
      )}
      <View style={{ ...spread, gap: 2 }}>
        {['1M', '6M', '1Y', '3Y', '5Y', 'ALL'].map(p => (
          <TouchableOpacity
            key={p}
            accessibilityRole="button"
            accessibilityState={{ selected: p === range }}
            onPress={() => {
              setIndex(null);
              setRange(p);
            }}
            style={{
              paddingVertical: 10,
              flex: 1,
              alignItems: 'center',
              borderRadius: 25,
              borderWidth: 1,
              borderColor: range === p ? c.primary : 'transparent',
              backgroundColor: range === p ? c.primarySoft : 'transparent',
            }}
          >
            <Text style={{ fontSize: 13, color: range === p ? c.primary : c.muted }}>{p}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
export function MFFund() {
  const { code } = useRoute<RouteProp<HomeStackParamList, 'MFFund'>>().params;
  const nav = useNavigation<Nav>();
  const { data: f, error, loading, reload, pull, refreshing } = useLoad(() => getFund(code), [code]);
  const market = useLoad(() => marketStatus(code), [code]);
  const journey = useLoad(getJourney);
  const watch = useLoad(getWatchlist);
  useOnFocus(journey.reload);
  const [issue, setIssue] = useState('');
  const [busy, setBusy] = useState(false);
  const saved = watch.data?.some(item => item.scheme_code === code) ?? false;
  const [range, setRange] = useState('3Y');
  const act = async (buy: boolean, initialMode: 'LUMPSUM' | 'SIP' = 'LUMPSUM') => {
    setBusy(true);
    setIssue('');
    try {
      if (!buy) {
        await saveFund(code, saved);
        await watch.reload();
        return;
      }
      const scheme = (await searchSchemes({ search: code, limit: 50 })).find(
        item => item.scheme_code === code,
      );
      if (!scheme || scheme.purchase_allowed === 'N')
        return setIssue('This scheme is unavailable for purchase.');
      nav.navigate('MFBuy', {
        initialMode,
        scheme,
        rules: f?.rules?.purchase,
        frequencies: f?.sip.map(item => item.frequency),
      });
    } catch (e) {
      setIssue(toMFError(e, 'Please try again.').message);
    } finally {
      setBusy(false);
    }
  };
  const terms = journey.data?.terms;
  const t = useMF();
  return (
    <MFScreen
      title={f?.name || 'Fund details'}
      subtitle={
        f ? (
          <Text style={{ fontSize: 12, color: t.colors.muted }}>
            {range === 'ALL' ? 'NAV history' : pct(f.returns[range.toLowerCase()]) + ' / ' + range}
          </Text>
        ) : undefined
      }
      headerAction={
        f ? (
          <TouchableOpacity
            accessibilityLabel={saved ? 'Remove from watchlist' : 'Save to watchlist'}
            hitSlop={8}
            disabled={busy || watch.loading || !!watch.error}
            onPress={() => act(false)}
          >
            <MaterialCommunityIcons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              color={saved ? t.colors.primary : t.colors.text}
              size={26}
            />
          </TouchableOpacity>
        ) : undefined
      }
      footer={
        !loading && !error && f && !journey.loading && journey.data && !journey.error ? (
          !journey.data.ready_to_invest ? (
            <Btn
              label="Complete your account"
              onPress={() => nav.navigate('MFInvestHome', { returnCode: code, startSetup: true })}
            />
          ) : terms?.required && !terms.accepted ? undefined : (
            <View style={spread}>
              <View style={{ flex: 1 }}>
                <Btn
                  label="One-time"
                  variant="outline"
                  disabled={!f.purchase_allowed || busy}
                  onPress={() => act(true)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Btn
                  label="Start SIP"
                  disabled={!f.purchase_allowed || busy || !f.sip.length}
                  onPress={() => act(true, 'SIP')}
                />
              </View>
            </View>
          )
        ) : undefined
      }
      onRefresh={() => {
        pull();
        journey.reload();
        watch.reload();
      }}
      refreshing={refreshing}
    >
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        f && (
          <>
            <H>{f.name}</H>
            <Muted>{[f.scheme_class, f.category, f.plan, f.option].filter(Boolean).join('  \u00b7  ')}</Muted>
            <History fund={f} range={range} setRange={setRange} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 24, marginVertical: 10 }}>
              {[
                ['NAV ' + (f.nav_date || ''), f.nav == null ? 'NA' : '\u20b9' + f.nav],
                ['Min. one-time', money(f.min_purchase_amount)],
                ['Min. monthly SIP', money(f.sip.find(r => r.frequency === 'MONTHLY')?.min_amount ?? null)],
                ['Plan', f.plan],
              ].map(([label, v]) => (
                <View key={label} style={{ width: '50%', gap: 6 }}>
                  <Muted>{label}</Muted>
                  <Text style={{ color: t.colors.text, fontSize: 15, fontWeight: '600' }}>{v}</Text>
                </View>
              ))}
            </View>
            {!f.purchase_allowed && <Muted>Purchases are unavailable for this scheme.</Muted>}
            {watch.error && <ErrorBox message={watch.error} onRetry={watch.reload} />}
            <View style={{ borderTopWidth: 1, borderColor: t.colors.border }}>
              <Fold title="Return calculator">
                <Muted>Use your own assumptions to estimate future value. Returns are not guaranteed.</Muted>
                <Btn variant="outline" label="SIP calculator" onPress={() => nav.navigate('SIPCalculator')} />
                <Btn
                  variant="outline"
                  label="One-time calculator"
                  onPress={() => nav.navigate('LumpsumCalculator')}
                />
              </Fold>
              <Fold title="Historical returns">
                <Returns fund={f} full />
                <Returns fund={f} />
                <Muted>Past performance does not guarantee future returns.</Muted>
              </Fold>
              <Fold title="Peer comparison">
                <Btn
                  label="Compare with another fund"
                  variant="outline"
                  onPress={() => nav.push('MFSchemes', { compare: code })}
                />
              </Fold>
              <Fold title="Investment details">
                <Row k="Fund house" v={f.fund_house} />
                <Row k="Option" v={f.option} />
                <Row k="Purchase cutoff" v={f.rules?.purchase?.cutoff} />
                {f.sip.map(item => (
                  <Row key={item.frequency} k={item.frequency + ' SIP minimum'} v={money(item.min_amount)} />
                ))}
                {market.data?.available && market.data.purchase && (
                  <>
                    <Row k="Purchase processed on" v={market.data.purchase.processed_on} />
                    <Row k="Expected redemption payout" v={market.data.redemption?.expected_payout_date} />
                  </>
                )}
              </Fold>
            </View>
            {issue ? <ErrorBox message={issue} /> : null}
            {journey.loading ? (
              <Loading />
            ) : journey.error ? (
              <ErrorBox message={journey.error} onRetry={journey.reload} />
            ) : journey.data?.ready_to_invest && terms?.required && !terms.accepted ? (
              <TermsCard terms={terms} reload={journey.reload} />
            ) : null}
          </>
        )
      )}
    </MFScreen>
  );
}

export function MFPortfolio() {
  const nav = useNavigation<Nav>(),
    { colors: c } = useMF();
  const { data, loading, error, pull, refreshing, reload } = useLoad(getPortfolio);
  useOnFocus(reload);
  const [hidden, hide] = useState(false);
  const [chart, showChart] = useState(false);
  const [gains, setGains] = useState(false);
  const [ascending, setAscending] = useState(false);
  const [expanded, setExpanded] = useState('');
  const mask = (n: number | null) => (hidden ? '\u2022\u2022\u2022\u2022' : money(n));
  const holdings = [...(data?.holdings || [])].sort(
    (a, b) => (ascending ? 1 : -1) * (a.current_value - b.current_value),
  );
  const tools = [
    {
      icon: hidden ? 'eye-off-outline' : 'eye-outline',
      label: 'Toggle balance privacy',
      run: () => hide(!hidden),
    },
    { icon: 'chart-line', label: 'Toggle value chart', run: () => showChart(!chart) },
  ];
  return (
    <MFScreen title="Mutual Funds" section="Dashboard" refreshing={refreshing} onRefresh={pull}>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        data && (
          <>
            <Card style={{ gap: 17 }}>
              <View style={spread}>
                <View style={{ flex: 1, gap: 7 }}>
                  <Muted style={{ fontSize: 11, fontWeight: '700', letterSpacing: 1.6 }}>
                    HOLDINGS ({holdings.length})
                  </Muted>
                  <Text style={{ color: c.text, fontSize: 23, fontWeight: '700' }}>
                    {mask(data.totals.current_value)}
                  </Text>
                </View>
                {tools.map(x => (
                  <TouchableOpacity
                    key={x.label}
                    accessibilityLabel={x.label}
                    onPress={x.run}
                    hitSlop={5}
                    style={{ padding: 8, borderRadius: 22, borderWidth: 1, borderColor: c.border }}
                  >
                    <MaterialCommunityIcons name={x.icon} size={19} color={c.text} />
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.border }} />
              <View style={spread}>
                <Muted>Total returns</Muted>
                <Text
                  style={{
                    fontSize: 15,
                    color: hidden ? c.text : data.totals.gain < 0 ? c.loss : c.primary,
                    fontWeight: '600',
                  }}
                >
                  {mask(data.totals.gain)}
                  {!hidden && data.totals.gain_percent != null
                    ? ' (' + pct(data.totals.gain_percent) + ')'
                    : ''}
                </Text>
              </View>
              <Row k="Invested" v={mask(data.totals.invested)} />
            </Card>
            {chart && !hidden && <ValueChart />}
            {data.notes.length > 0 && <Muted>Some holdings need review.</Muted>}
            {!holdings.length ? (
              <>
                <H>No holdings yet</H>
                <Btn label="Explore funds" onPress={() => nav.navigate('MFSchemes')} />
              </>
            ) : (
              <>
                <View style={spread}>
                  <TouchableOpacity
                    accessibilityLabel="Reverse value sort"
                    onPress={() => setAscending(!ascending)}
                    style={{ borderWidth: 1, borderColor: c.border, borderRadius: 22, padding: 9 }}
                  >
                    <MaterialCommunityIcons
                      name={ascending ? 'sort-ascending' : 'sort-descending'}
                      color={c.text}
                      size={19}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity hitSlop={8} onPress={() => setGains(!gains)}>
                    <Text style={{ color: c.text, fontWeight: '600' }}>
                      &lt; &gt; {gains ? 'Returns (%)' : 'Current (Invested)'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View>
                  {holdings.map(h => {
                    const id = h.scheme_code + '-' + h.folio_no;
                    return (
                      <View
                        key={id}
                        style={{ gap: 10, paddingVertical: 15, borderBottomWidth: 1, borderColor: c.border }}
                      >
                        <TouchableOpacity
                          style={spread}
                          onPress={() => setExpanded(expanded === id ? '' : id)}
                        >
                          <Text style={{ flex: 1, fontSize: 14, lineHeight: 21, color: c.text }}>
                            {h.scheme_name}
                          </Text>
                          <View style={{ alignItems: 'flex-end', gap: 4 }}>
                            <Text
                              style={{
                                color: hidden ? c.text : h.gain < 0 ? c.loss : c.primary,
                                fontWeight: '600',
                                fontSize: 15,
                              }}
                            >
                              {mask(gains ? h.gain : h.current_value)}
                            </Text>
                            {!hidden && <Muted>({gains ? pct(h.gain_percent) : money(h.invested)})</Muted>}
                          </View>
                        </TouchableOpacity>
                        {h.needs_review && <Muted>Check this holding</Muted>}
                        {h.nav_source === 'ORDER' && <Muted>Price as of last purchase</Muted>}
                        {expanded === id && !hidden && (
                          <>
                            <Muted>
                              {h.units} units {h.folio_no ? ' / Folio ' + h.folio_no : ''}
                            </Muted>
                            <Btn
                              label="View fund"
                              variant="outline"
                              onPress={() => nav.navigate('MFFund', { code: h.scheme_code })}
                            />
                            {h.folio_no && !h.needs_review && h.units > 0 && (
                              <SwitchUnits
                                code={h.scheme_code}
                                name={h.scheme_name}
                                folio={h.folio_no}
                                available={h.units}
                              />
                            )}
                          </>
                        )}
                      </View>
                    );
                  })}
                </View>
              </>
            )}
            <Btn
              label="Statements and realised gains"
              variant="outline"
              onPress={() => nav.navigate('MFStatements')}
            />
            <Btn label="Activity" variant="outline" onPress={() => nav.navigate('MFActivity')} />
          </>
        )
      )}
    </MFScreen>
  );
}
export function MFActivity() {
  const nav = useNavigation<Nav>();
  const [pages, setPages] = useState<string[]>([]);
  const before = pages[pages.length - 1];
  const { data, error, loading, reload, refreshing, pull } = useLoad(() => getActivity(before), [before]);
  useOnFocus(reload);
  return (
    <MFScreen activity title="Activity" onRefresh={pull} refreshing={refreshing}>
      {pages.length > 0 && (
        <Btn label="Newer activity" variant="outline" onPress={() => setPages(pages.slice(0, -1))} />
      )}
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        data && (
          <>
            {!data.events.length && <Muted>No activity yet.</Muted>}
            {data.events.map(e => (
              <Card
                key={e.type + e.id}
                onPress={() => {
                  if (e.type === 'ORDER') nav.navigate('MFOrderDetail', { orderId: e.id });
                  else if (e.type === 'PAYMENT') nav.navigate('MFPaymentStatus', { paymentId: e.id });
                  else nav.navigate('MFPlans');
                }}
              >
                <Muted>{e.at}</Muted>
                <H>{e.title}</H>
                {e.subtitle && <Muted>{e.subtitle}</Muted>}
                <View style={spread}>
                  <Text
                    style={{
                      flex: 1,
                      fontWeight: '700',
                      color:
                        e.status_group === 'DONE'
                          ? '#16A34A'
                          : e.status_group === 'FAILED'
                          ? '#DC2626'
                          : '#D97706',
                    }}
                  >
                    {e.detail || e.status_group}
                  </Text>
                  {e.amount != null && <H>{money(e.amount)}</H>}
                </View>
              </Card>
            ))}
            {data.next_before && (
              <Btn
                label="Older activity"
                variant="outline"
                onPress={() => setPages([...pages, data.next_before!])}
              />
            )}
          </>
        )
      )}
    </MFScreen>
  );
}

function SwitchUnits({
  code,
  name,
  folio,
  available,
}: {
  code: string;
  name: string;
  folio: string;
  available: number;
}) {
  const nav = useNavigation<Nav>();
  const [open, setOpen] = useState(false);
  const [units, setUnits] = useState('');
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [dest, setDest] = useState<Fund | null>(null);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const key = React.useRef(newIdempotencyKey());
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);
  const results = useLoad(
    async () =>
      query.length < 2
        ? []
        : (await getFunds(query, 'name', 0)).funds.filter(f => f.scheme_code !== code && f.purchase_allowed),
    [query],
  );
  async function submit() {
    if (!dest || busy) return;
    setBusy(true);
    setIssue('');
    try {
      const result = await switchFund(
        { from_scheme_code: code, to_scheme_code: dest.scheme_code, folio_no: folio, units },
        key.current,
      );
      key.current = newIdempotencyKey();
      setOpen(false);
      setUnits('');
      setDest(null);
      setText('');
      nav.navigate('MFOrderDetail', { orderId: result.data.id });
    } catch (e) {
      const err = toMFError(e, 'Unable to switch funds.');
      setIssue(err.message);
      if ([400, 422].includes(err.status)) key.current = newIdempotencyKey();
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Btn
        variant="outline"
        label={open ? 'Close switch form' : 'Switch funds'}
        disabled={busy}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <>
          <Field label="Units to switch" keyboardType="decimal-pad" value={units} onChangeText={setUnits} />
          <Field
            label="Find a destination fund"
            value={text}
            onChangeText={v => {
              setText(v);
              setDest(null);
            }}
          />
          {results.loading ? (
            <Loading />
          ) : results.error ? (
            <ErrorBox message={results.error} onRetry={results.reload} />
          ) : (
            <Chips<string>
              value={dest?.scheme_code}
              options={(results.data ?? []).map(f => ({ value: f.scheme_code, label: f.name }))}
              onChange={v => setDest(results.data?.find(f => f.scheme_code === v) ?? null)}
            />
          )}
          {issue && <ErrorBox message={issue} />}
          <Btn
            label="Review switch"
            loading={busy}
            disabled={!dest || !(Number(units) > 0 && Number(units) <= available)}
            onPress={() =>
              Alert.alert(
                'Switch ' + units + ' units?',
                name +
                  ' (folio ' +
                  folio +
                  ') to ' +
                  dest?.name +
                  '. Authorise the order on NSE after submission.',
                [{ text: 'Cancel' }, { text: 'Submit switch', onPress: submit }],
              )
            }
          />
        </>
      )}
    </>
  );
}
