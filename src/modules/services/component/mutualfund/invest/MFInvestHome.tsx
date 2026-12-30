import React, { useState } from 'react';
import { Text, View, TouchableOpacity } from 'react-native';
import { Due, Shelves } from './Insights';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../../../navigation/type';
import {
  getJourney,
  refreshAccount,
  reconcileAccount,
  toMFError,
  type MFJourney,
  type StepKey,
} from '../../../api/MutualFundInvestAPI';
import { TermsCard } from './Planner';
import { Btn, Card, ErrorBox, H, Loading, MFScreen, Muted, Pill, useLoad, useMF, useOnFocus } from './ui';

type Nav = NativeStackNavigationProp<HomeStackParamList>;

const STEPS: Record<StepKey, { title: string; desc: string; route: keyof HomeStackParamList }> = {
  UCC_REGISTRATION: {
    title: 'Create investment account',
    desc: 'Personal, bank and nominee details',
    route: 'MFKyc',
  },
  FATCA: { title: 'FATCA declaration', desc: 'Tax residency and income details', route: 'MFFatca' },
  CONSENT: { title: 'Consent', desc: 'Confirm your account opening form', route: 'MFConsent' },
  ACTIVATION: { title: 'Account activation', desc: 'Waiting for NSE verification', route: 'MFConsent' },
  AUTHORIZATION: {
    title: 'Authorise & activate',
    desc: 'Approve on the NSE link to go live',
    route: 'MFConsent',
  },
};

const MENU: { icon: string; label: string; route: keyof HomeStackParamList }[] = [
  { icon: 'chart-pie', label: 'Portfolio', route: 'MFPortfolio' },
  { icon: 'history', label: 'Activity', route: 'MFActivity' },
  { icon: 'receipt-text-outline', label: 'My orders', route: 'MFOrders' },
  { icon: 'calendar-sync-outline', label: 'SIPs & mandates', route: 'MFPlans' },
  { icon: 'bank-outline', label: 'Bank accounts', route: 'MFBanks' },
];

export default function MFInvestHome() {
  const t = useMF();
  const navigation = useNavigation<Nav>();
  const { data, error, loading, refreshing, reload, pull } = useLoad<MFJourney>(getJourney);
  useOnFocus(reload);

  const route = useRoute<RouteProp<HomeStackParamList, 'MFInvestHome'>>();
  const [version, setVersion] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState('');
  const verifying = data?.steps.some(step => step.state === 'VERIFYING');
  const waiting =
    verifying ||
    data?.next_step?.key === 'ACTIVATION' ||
    data?.steps.some(step => step.state === 'IN_PROGRESS');
  const check = async () => {
    setChecking(true);
    setNotice('');
    try {
      if (verifying) await reconcileAccount();
      else setNotice((await refreshAccount()).nse?.remediation || '');
      await reload();
    } catch (e) {
      setNotice(toMFError(e, 'Unable to check status.').message);
    } finally {
      setChecking(false);
    }
  };
  const go = (route: keyof HomeStackParamList) =>
    (navigation.navigate as (r: string) => void)(route as string);

  React.useEffect(() => {
    if (!data || loading || error || !navigation.isFocused()) return;
    if (data.ready_to_invest && route.params?.returnCode) {
      const code = route.params.returnCode;
      navigation.setParams({ returnCode: undefined, startSetup: false });
      navigation.navigate('MFFund', { code });
    } else if (route.params?.startSetup) {
      navigation.setParams({ startSetup: false });
      setExpanded(true);
      if (!waiting && data.next_step) go(STEPS[data.next_step.key].route);
    }
  }, [data, loading, error, route.params, navigation, waiting]);
  return (
    <MFScreen
      title="Mutual Funds"
      section="Explore"
      onRefresh={() => {
        setVersion(v => v + 1);
        pull();
      }}
      refreshing={refreshing}
    >
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}

      {data ? (
        <>
          <Due
            version={version}
            terms={
              <TermsCard
                terms={data.terms}
                reload={() => {
                  setVersion(v => v + 1);
                  reload();
                }}
              />
            }
          />

          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigation.navigate('MFSchemes', { view: 'name' })}
            style={{
              backgroundColor: t.colors.surfaceAlt,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 14,
              minHeight: 48,
            }}
          >
            <MaterialCommunityIcons name="magnify" size={22} color={t.colors.muted} />
            <Text style={{ flex: 1, fontSize: 15, color: t.colors.muted }}>Search mutual funds</Text>
            <MaterialCommunityIcons name="tune-variant" size={20} color={t.colors.muted} />
          </TouchableOpacity>
          {!data.ready_to_invest && (
            <View style={{ backgroundColor: t.colors.primarySoft, padding: 15, borderRadius: 14, gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <MaterialCommunityIcons name="shield-account-outline" size={28} color={t.colors.primary} />
                <View style={{ flex: 1, gap: 3 }}>
                  <H>
                    {waiting
                      ? 'Activation pending'
                      : data.account
                      ? 'Finish account setup'
                      : 'Start investing'}
                  </H>
                  <Muted>
                    {notice ||
                      data.account?.status_remark ||
                      (data.account
                        ? 'Complete the remaining steps to invest.'
                        : 'Set up your account when you are ready.')}
                  </Muted>
                </View>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => setExpanded(!expanded)}
                  style={{ paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}
                >
                  <Text style={{ color: t.colors.primary, fontWeight: '700' }}>
                    {expanded ? 'Hide steps' : 'View steps'}
                  </Text>
                  <MaterialCommunityIcons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={t.colors.primary}
                  />
                </TouchableOpacity>
                <View style={{ minWidth: 132 }}>
                  {waiting ? (
                    <Btn label="Check status" loading={checking} onPress={check} />
                  ) : data.next_step ? (
                    <Btn
                      label={data.account ? 'Continue' : 'Get started'}
                      onPress={() => go(STEPS[data.next_step!.key].route)}
                    />
                  ) : null}
                </View>
              </View>
              {data.account?.status === 'REGISTERED' && (
                <Btn
                  label="Correct account details"
                  variant="outline"
                  onPress={() => navigation.navigate('MFAccountForm', { mode: 'modify' })}
                />
              )}
            </View>
          )}
          {expanded &&
            data.steps
              .filter(step => step.state !== 'INCLUDED')
              .map((step, i) => {
                const meta = STEPS[step.key];
                const current = !waiting && data.next_step?.key === step.key;
                return (
                  <Card
                    key={step.key}
                    onPress={current ? () => go(meta.route) : undefined}
                    style={current ? { borderColor: t.colors.primary } : undefined}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <MaterialCommunityIcons
                        name={
                          step.state === 'DONE'
                            ? 'check-circle'
                            : step.state === 'FAILED'
                            ? 'alert-circle'
                            : 'numeric-' + (i + 1) + '-circle-outline'
                        }
                        size={26}
                        color={
                          step.state === 'DONE'
                            ? '#16A34A'
                            : step.state === 'FAILED'
                            ? '#DC2626'
                            : current
                            ? t.colors.primary
                            : t.colors.subtle
                        }
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 14 }}>
                          {meta.title}
                        </Text>
                        <Muted>{step.state === 'VERIFYING' ? 'Verifying with NSE…' : meta.desc}</Muted>
                      </View>
                      {current ? (
                        <MaterialCommunityIcons name="chevron-right" size={22} color={t.colors.primary} />
                      ) : null}
                    </View>
                  </Card>
                );
              })}

          <View style={{ gap: 14, marginTop: 4 }}>
            <H>Explore funds</H>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {[
                {
                  label: 'All funds',
                  icon: 'view-grid-outline',
                  color: '#007B68',
                  open: () => navigation.navigate('MFSchemes', { view: 'name' }),
                },
                {
                  label: '3Y returns',
                  icon: 'chart-line',
                  color: '#6154BF',
                  open: () => navigation.navigate('MFSchemes', { view: 'return_3y' }),
                },
                {
                  label: 'Index funds',
                  icon: 'chart-box-outline',
                  color: '#B16418',
                  open: () => navigation.navigate('MFSchemes', { view: 'name', search: 'Index' }),
                },
                {
                  label: 'Calculators',
                  icon: 'calculator-variant-outline',
                  color: '#3266B5',
                  open: () => navigation.navigate('MutualFundCalculators'),
                },
              ].map(item => (
                <TouchableOpacity
                  accessibilityRole="button"
                  key={item.label}
                  onPress={item.open}
                  style={{ flex: 1, alignItems: 'center', gap: 8 }}
                >
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: item.color + (t.isDark ? '55' : '14'),
                    }}
                  >
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={25}
                      color={t.isDark ? 'white' : item.color}
                    />
                  </View>
                  <Text
                    style={{ fontSize: 12, fontWeight: '600', color: t.colors.text, textAlign: 'center' }}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          {data.ready_to_invest && (
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <H>{data.account?.holder_name || 'Investment account'}</H>
                <Pill status="ACTIVE" label="Active" />
              </View>
              <Muted>
                PAN {data.account?.pan} / Client {data.account?.client_code}
              </Muted>
              {MENU.slice(2).map(m => (
                <TouchableOpacity
                  accessibilityRole="button"
                  key={m.label}
                  onPress={() => go(m.route)}
                  style={{
                    borderTopWidth: 1,
                    borderColor: t.colors.border,
                    paddingTop: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <MaterialCommunityIcons name={m.icon} size={21} color={t.colors.primary} />
                  <Text style={{ flex: 1, color: t.colors.text, fontWeight: '600' }}>{m.label}</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={t.colors.muted} />
                </TouchableOpacity>
              ))}
            </Card>
          )}
          <Shelves version={version} />
          <H>Plan and learn</H>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigation.navigate('SIPCalculator')}
            style={{
              borderRadius: 16,
              backgroundColor: t.isDark ? '#222744' : '#EFF1FF',
              overflow: 'hidden',
              minHeight: 132,
              padding: 16,
              justifyContent: 'center',
            }}
          >
            <View
              accessible={false}
              pointerEvents="none"
              style={{ position: 'absolute', right: 12, bottom: 0, width: 92, height: 122 }}
            >
              <View
                style={{
                  position: 'absolute',
                  right: -19,
                  bottom: -34,
                  width: 124,
                  height: 124,
                  borderRadius: 62,
                  backgroundColor: '#7779FA1F',
                }}
              />
              {[26, 46, 71].map((height, i) => (
                <View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: i * 31,
                    bottom: 0,
                    width: 24,
                    height,
                    borderTopLeftRadius: 6,
                    borderTopRightRadius: 6,
                    backgroundColor: ['#AAAEE9', '#8787DF', '#585ABE'][i],
                  }}
                />
              ))}
              <View
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 7,
                  width: 37,
                  height: 37,
                  borderRadius: 20,
                  borderWidth: 3,
                  borderColor: '#F4AC36',
                  backgroundColor: '#FFDA78',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <MaterialCommunityIcons name="currency-inr" color="#91601F" size={22} />
              </View>
            </View>
            <View style={{ marginRight: 92, gap: 5 }}>
              <H>Plan a monthly SIP</H>
              <Muted style={{ color: t.isDark ? '#CFD4F9' : '#51567D' }}>
                Estimate how your contributions could grow.
              </Muted>
              <Text style={{ color: t.isDark ? '#B9C1FF' : '#494BA8', fontWeight: '700', marginTop: 4 }}>
                Calculate SIP {'\u2192'}
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => navigation.navigate('MFInvestorsDetail', { categoryId: 5 })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}
          >
            <MaterialCommunityIcons
              name="book-open-page-variant-outline"
              size={24}
              color={t.colors.primary}
            />
            <View style={{ flex: 1 }}>
              <H>Mutual fund basics</H>
              <Muted>Read the beginner guides</Muted>
            </View>
            <MaterialCommunityIcons name="chevron-right" color={t.colors.muted} size={20} />
          </TouchableOpacity>

          <Muted>
            Mutual fund investments are subject to market risks. Read all scheme related documents carefully.
          </Muted>
        </>
      ) : null}
    </MFScreen>
  );
}
