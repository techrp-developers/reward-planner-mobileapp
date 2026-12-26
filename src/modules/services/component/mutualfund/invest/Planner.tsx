import React, { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import {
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
  const t = useMF();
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
            <Text
              style={{
                fontWeight: '700',
                color:
                  value == null
                    ? t.colors.muted
                    : value < 0
                    ? '#DC2626'
                    : t.colors.text,
              }}
            >
              {pct(value)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function MFSchemesScreen() {
  const nav = useNavigation<Nav>();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('name');
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(text.trim());
      setOffset(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [text]);
  const saved = sort === 'saved';
  const { data, error, loading, reload, pull, refreshing } =
    useLoad(async () => {
      if (!saved) return getFunds(query, sort, offset);
      const funds = (await getWatchlist()).filter(f =>
        f.name.toLowerCase().includes(query.toLowerCase()),
      );
      return { funds: funds.slice(offset, offset + 15), total: funds.length };
    }, [query, sort, offset]);
  useOnFocus(reload);
  return (
    <MFScreen title="Explore funds" onRefresh={pull} refreshing={refreshing}>
      <Field
        label="Search funds"
        placeholder="Enter a fund name"
        maxLength={80}
        value={text}
        onChangeText={setText}
      />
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
          { label: 'Watchlist', value: 'saved' },
        ]}
      />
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
              <Card>
                <H>
                  {saved && !query ? 'No saved funds yet' : 'No matching funds'}
                </H>
                <Muted>
                  {saved
                    ? 'Open a fund to save it here.'
                    : 'Try another fund name.'}
                </Muted>
              </Card>
            )}
            {offset > 0 && (
              <Btn
                label="Previous page"
                variant="outline"
                onPress={() => setOffset(offset - 15)}
              />
            )}
            {data.funds.map(f => (
              <Card
                key={f.scheme_code}
                onPress={() => nav.navigate('MFFund', { code: f.scheme_code })}
              >
                <H>{f.name}</H>
                <Muted>
                  {[f.category, f.plan, f.option].filter(Boolean).join(' · ')}
                </Muted>
                <Returns fund={f} />
              </Card>
            ))}
            {offset + 15 < data.total && (
              <Btn
                label="Next page"
                variant="outline"
                onPress={() => setOffset(offset + 15)}
              />
            )}
            <Muted>Past performance does not guarantee future returns.</Muted>
          </>
        )
      )}
    </MFScreen>
  );
}

export function TermsCard({
  terms,
  reload,
}: {
  terms: MFJourney['terms'];
  reload: () => void;
}) {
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
      {viewed === version && (
        <Btn label="I accept these terms" loading={busy} onPress={accept} />
      )}
    </Card>
  );
}

function History({ code }: { code: string }) {
  const t = useMF();
  const [range, setRange] = useState('1Y');
  const { data, loading, error, reload } = useLoad(
    () => getNav(code, range),
    [code, range],
  );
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
          <Svg
            width="100%"
            height={108}
            viewBox="0 0 300 108"
            preserveAspectRatio="none"
          >
            <Polyline
              fill="none"
              stroke={t.colors.primary}
              strokeWidth={2.5}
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
  const {
    data: f,
    error,
    loading,
    reload,
    pull,
    refreshing,
  } = useLoad(() => getFund(code), [code]);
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
        frequencies: f?.sip.map(item => item.frequency),
      });
    } catch (e) {
      setIssue(toMFError(e, 'Please try again.').message);
    } finally {
      setBusy(false);
    }
  };
  const terms = journey.data?.terms;
  return (
    <MFScreen
      title="Fund details"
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
            <Card>
              <H>{f.name}</H>
              <Muted>
                {[f.category, f.plan, f.option].filter(Boolean).join(' · ')}
              </Muted>
              <Row
                k={'NAV ' + (f.nav_date || '')}
                v={f.nav == null ? '—' : '₹' + f.nav}
              />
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
            </Card>
            <History code={code} />
            <Card>
              <H>Historical returns</H>
              <Returns fund={f} full />
              <Returns fund={f} />
              <Muted>Past performance does not guarantee future returns.</Muted>
            </Card>
            {f.rules?.purchase?.cutoff && (
              <Muted>Purchase cutoff · {f.rules.purchase.cutoff}</Muted>
            )}
            {f.sip.map(item => (
              <Row
                key={item.frequency}
                k={item.frequency + ' SIP minimum'}
                v={money(item.min_amount)}
              />
            ))}
            {issue ? <ErrorBox message={issue} /> : null}
            {journey.loading ? (
              <Loading />
            ) : journey.error ? (
              <ErrorBox message={journey.error} onRetry={journey.reload} />
            ) : !journey.data?.ready_to_invest ? (
              <Btn
                label="Complete your account"
                onPress={() => nav.navigate('MFInvestHome')}
              />
            ) : terms?.required && !terms.accepted ? (
              <TermsCard terms={terms} reload={journey.reload} />
            ) : (
              <Btn
                label={f.purchase_allowed ? 'Invest' : 'Purchases unavailable'}
                disabled={!f.purchase_allowed || busy}
                onPress={() => act(true)}
              />
            )}
          </>
        )
      )}
    </MFScreen>
  );
}

export function MFPortfolio() {
  const nav = useNavigation<Nav>();
  const t = useMF();
  const { data, loading, error, reload, pull, refreshing } =
    useLoad(getPortfolio);
  useOnFocus(reload);
  return (
    <MFScreen title="Portfolio" refreshing={refreshing} onRefresh={pull}>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        data && (
          <>
            {!data.holdings.length ? (
              <H>You have no investments yet</H>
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
                  <Row
                    k="Gain / loss"
                    v={
                      money(data.totals.gain) +
                      ' · ' +
                      pct(data.totals.gain_percent)
                    }
                  />
                </Card>
                <H>Holdings · {data.holdings.length}</H>
                {data.notes.length > 0 && (
                  <Muted>Some holdings need review.</Muted>
                )}
                {data.holdings.map((h, i) => (
                  <Card
                    key={h.scheme_code + i}
                    onPress={() =>
                      nav.navigate('MFFund', { code: h.scheme_code })
                    }
                  >
                    <H>{h.scheme_name}</H>
                    <Muted>
                      {h.units} units{' '}
                      {h.folio_no ? ' · Folio ' + h.folio_no : ''}
                    </Muted>
                    <Row k="Current value" v={money(h.current_value)} />
                    <Row
                      k="Gain / loss"
                      v={money(h.gain) + ' · ' + pct(h.gain_percent)}
                    />
                    {h.needs_review && <Muted>Check this holding</Muted>}
                    {h.nav_source === 'ORDER' && (
                      <Muted>Price as of last purchase</Muted>
                    )}
                  </Card>
                ))}
              </>
            )}
            <Btn
              label="Explore funds"
              onPress={() => nav.navigate('MFSchemes')}
            />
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
  const { data, error, loading, reload, refreshing, pull } = useLoad(
    () => getActivity(before),
    [before],
  );
  useOnFocus(reload);
  return (
    <MFScreen title="Activity" onRefresh={pull} refreshing={refreshing}>
      {pages.length > 0 && (
        <Btn
          label="Newer activity"
          variant="outline"
          onPress={() => setPages(pages.slice(0, -1))}
        />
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
                  if (e.type === 'ORDER')
                    nav.navigate('MFOrderDetail', { orderId: e.id });
                  else if (e.type === 'PAYMENT')
                    nav.navigate('MFPaymentStatus', { paymentId: e.id });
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
