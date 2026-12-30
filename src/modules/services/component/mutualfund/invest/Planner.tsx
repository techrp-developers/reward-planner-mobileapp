import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import React, { useEffect, useState } from 'react';
import { TouchableOpacity, Alert, Linking, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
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
const pct = (v: number | null) => (v == null ? '—' : v + '%');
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
  const [codes, setCodes] = useState<string[]>([]);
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
      <Field
        label="Search funds"
        placeholder="Enter a fund name"
        maxLength={80}
        value={text}
        onChangeText={setText}
      />
      {!saved && (
        <Chips<string>
          value={sort}
          onChange={v => {
            setOffset(0);
            setSort(v);
          }}
          options={[
            { label: 'A–Z', value: 'name' },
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
      {!!codes.length && (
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
            <Muted>
              {saved ? 'Watchlist' : 'Regular plans'} · {data.total} funds
            </Muted>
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
            {data.funds.map(f => (
              <View
                key={f.scheme_code}
                style={{
                  gap: 10,
                  paddingBottom: 16,
                  borderBottomWidth: 1,
                  borderBottomColor: t.colors.border,
                }}
              >
                <TouchableOpacity
                  onPress={() => nav.navigate('MFFund', { code: f.scheme_code })}
                  style={{ gap: 12 }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <FundMark name={f.name} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <H>{f.name}</H>
                      <Muted>{[f.category, f.plan, f.option].filter(Boolean).join(' / ')}</Muted>
                    </View>
                  </View>
                  <Returns fund={f} />
                </TouchableOpacity>
                <View style={spread}>
                  <Muted>Min. {money(f.min_purchase_amount)}</Muted>
                  <TouchableOpacity
                    accessibilityRole="button"
                    hitSlop={8}
                    disabled={codes.length >= 4 && !codes.includes(f.scheme_code)}
                    onPress={() =>
                      setCodes(prev =>
                        prev.includes(f.scheme_code)
                          ? prev.filter(c => c !== f.scheme_code)
                          : [...prev, f.scheme_code],
                      )
                    }
                  >
                    <Text style={{ color: t.colors.primary, fontWeight: '700', paddingVertical: 5 }}>
                      {codes.includes(f.scheme_code) ? 'Remove' : ' + Compare'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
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

function History({ code }: { code: string }) {
  const t = useMF();
  const [range, setRange] = useState('1Y');
  const { data, loading, error, reload } = useLoad(() => getNav(code, range), [code, range]);
  const points = data?.points || [];
  const values = points.map(p => p.nav);
  const min = Math.min(...values),
    max = Math.max(...values);
  return (
    <Card>
      <H>NAV history</H>
      <Chips<string>
        value={range}
        onChange={setRange}
        options={['1M', '6M', '1Y', '3Y', '5Y'].map(value => ({
          value,
          label: value,
        }))}
      />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : points.length < 2 ? (
        <Muted>History is being built.</Muted>
      ) : (
        <>
          <Svg width="100%" height={155} viewBox="0 0 300 108" preserveAspectRatio="none">
            <Polyline
              fill="none"
              stroke={values[values.length - 1] < values[0] ? t.colors.loss : t.colors.primary}
              strokeWidth={1.8}
              points={values
                .map((v, i) =>
                  [
                    (300 * i) / (values.length - 1),
                    max === min ? 54 : 104 - (100 * (v - min)) / (max - min),
                  ].join(','),
                )
                .join(' ')}
            />
          </Svg>
          <View style={spread}>
            <Muted>{points[0].date}</Muted>
            <Muted>{points[points.length - 1].date}</Muted>
          </View>
          <Row k="Low / high" v={min + ' / ' + max} />
        </>
      )}
    </Card>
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
  const act = async (buy: boolean) => {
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
      title="Fund details"
      footer={
        !loading && !error && f && !journey.loading && journey.data && !journey.error ? (
          !journey.data.ready_to_invest ? (
            <Btn
              label="Complete your account"
              onPress={() => nav.navigate('MFInvestHome', { returnCode: code, startSetup: true })}
            />
          ) : terms?.required && !terms.accepted ? undefined : (
            <Btn
              label={f.purchase_allowed ? 'Invest' : 'Purchases unavailable'}
              disabled={!f.purchase_allowed || busy}
              onPress={() => act(true)}
            />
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
            <View style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <FundMark name={f.name} />
                <View style={{ flex: 1, gap: 4 }}>
                  <H>{f.name}</H>
                  <Muted>{[f.category, f.plan, f.option].filter(Boolean).join(' / ')}</Muted>
                </View>
              </View>
              <View style={spread}>
                <View>
                  <Muted>NAV {f.nav_date}</Muted>
                  <Text style={{ fontWeight: '800', fontSize: 26, color: t.colors.textStrong }}>
                    {f.nav == null ? 'NA' : '\u20b9' + f.nav}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Muted>1Y return</Muted>
                  <Performance value={f.returns['1y']} />
                </View>
              </View>
              <Row k="Minimum purchase" v={money(f.min_purchase_amount)} />
              {watch.error ? (
                <ErrorBox message={watch.error} onRetry={watch.reload} />
              ) : (
                <Btn
                  label={saved ? 'Remove from watchlist' : 'Save to watchlist'}
                  disabled={busy || watch.loading}
                  variant="outline"
                  onPress={() => act(false)}
                />
              )}
            </View>
            <History code={code} />
            <Card>
              <H>Historical returns</H>
              <Returns fund={f} full />
              <Returns fund={f} />
              <Muted>Past performance does not guarantee future returns.</Muted>
            </Card>
            {f.rules?.purchase?.cutoff && <Muted>Purchase cutoff · {f.rules.purchase.cutoff}</Muted>}
            {f.sip.map(item => (
              <Row key={item.frequency} k={item.frequency + ' SIP minimum'} v={money(item.min_amount)} />
            ))}
            {market.data?.available && market.data.purchase && (
              <Card>
                <H>Processing dates</H>
                <Row k="Purchase cutoff" v={market.data.purchase.cutoff} />
                <Row k="Purchase processed on" v={market.data.purchase.processed_on} />
                <Row k="Expected redemption payout" v={market.data.redemption?.expected_payout_date} />
              </Card>
            )}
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
  const nav = useNavigation<Nav>();
  const t = useMF();
  const { data, loading, error, reload, pull, refreshing } = useLoad(getPortfolio);
  useOnFocus(reload);
  return (
    <MFScreen title="Mutual Funds" section="Portfolio" refreshing={refreshing} onRefresh={pull}>
      <Btn
        label="Statements and realised gains"
        variant="outline"
        onPress={() => nav.navigate('MFStatements')}
      />
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        data && (
          <>
            {!data.holdings.length ? (
              <View style={{ alignItems: 'center', padding: 22, gap: 12 }}>
                <MaterialCommunityIcons name="chart-pie" color={t.colors.primary} size={44} />
                <H>No holdings yet</H>
                <Muted style={{ textAlign: 'center' }}>
                  Your funds, invested amount and returns will appear here after allotment.
                </Muted>
              </View>
            ) : (
              <>
                <Card style={{ backgroundColor: t.colors.primarySoft }}>
                  <Muted>Current value</Muted>
                  <Text
                    style={{
                      fontSize: 28,
                      fontWeight: '800',
                      color: t.colors.text,
                    }}
                  >
                    {money(data.totals.current_value)}
                  </Text>
                  <Row k="Invested" v={money(data.totals.invested)} />
                  <Row k="Gain / loss" v={money(data.totals.gain) + ' · ' + pct(data.totals.gain_percent)} />
                </Card>
                <ValueChart />
                <H>Holdings · {data.holdings.length}</H>
                {data.notes.length > 0 && <Muted>Some holdings need review.</Muted>}
                {data.holdings.map((h, i) => (
                  <Card key={h.scheme_code + i}>
                    <H>{h.scheme_name}</H>
                    <Btn
                      label="View fund"
                      variant="outline"
                      onPress={() => nav.navigate('MFFund', { code: h.scheme_code })}
                    />
                    <Muted>
                      {h.units} units {h.folio_no ? ' · Folio ' + h.folio_no : ''}
                    </Muted>
                    <Row k="Current value" v={money(h.current_value)} />
                    <Row k="Gain / loss" v={money(h.gain) + ' · ' + pct(h.gain_percent)} />
                    {h.folio_no && !h.needs_review && h.units > 0 && (
                      <SwitchUnits
                        code={h.scheme_code}
                        name={h.scheme_name}
                        folio={h.folio_no}
                        available={h.units}
                      />
                    )}
                    {h.needs_review && <Muted>Check this holding</Muted>}
                    {h.nav_source === 'ORDER' && <Muted>Price as of last purchase</Muted>}
                  </Card>
                ))}
              </>
            )}
            <Btn label="Explore funds" onPress={() => nav.navigate('MFSchemes')} />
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
    <MFScreen title="Mutual Funds" section="Activity" onRefresh={pull} refreshing={refreshing}>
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
