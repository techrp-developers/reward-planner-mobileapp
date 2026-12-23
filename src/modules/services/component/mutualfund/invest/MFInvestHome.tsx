import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HomeStackParamList } from '../../../navigation/type';
import { getJourney, refreshAccount, reconcileAccount, toMFError, type MFJourney, type StepKey } from '../../../api/MutualFundInvestAPI';
import { TermsCard } from './Planner';
import { Btn, Card, ErrorBox, H, Loading, MFScreen, Muted, Pill, useLoad, useMF, useOnFocus } from './ui';

type Nav = NativeStackNavigationProp<HomeStackParamList>;

const STEPS: Record<StepKey, { title: string; desc: string; route: keyof HomeStackParamList }> = {
  UCC_REGISTRATION: { title: 'Create investment account', desc: 'Personal, bank and nominee details', route: 'MFKyc' },
  FATCA: { title: 'FATCA declaration', desc: 'Tax residency and income details', route: 'MFFatca' },
  CONSENT: { title: 'Consent', desc: 'Confirm your account opening form', route: 'MFConsent' },
  ACTIVATION: { title: 'Account activation', desc: 'Waiting for NSE verification', route: 'MFConsent' },
  AUTHORIZATION: { title: 'Authorise & activate', desc: 'Approve on the NSE link to go live', route: 'MFConsent' },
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


  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState('');
  const verifying = data?.steps.some(step => step.state === 'VERIFYING');
  const waiting = verifying || data?.next_step?.key === 'ACTIVATION' || data?.steps.some(step => step.state === 'IN_PROGRESS');
  const check = async () => {
    setChecking(true);
    setNotice('');
    try {
      if (verifying) await reconcileAccount();
      else setNotice((await refreshAccount()).nse?.remediation || '');
      await reload();
    } catch (e) { setNotice(toMFError(e, 'Unable to check status.').message); }
    finally { setChecking(false); }
  };
  const go = (route: keyof HomeStackParamList) => (navigation.navigate as (r: string) => void)(route as string);

  return (
    <MFScreen title="Mutual Funds" onRefresh={pull} refreshing={refreshing}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}

      {data ? (
        <>
          <Card onPress={() => navigation.navigate('MFSchemes')} style={{backgroundColor: t.colors.primarySoft}}>
            <View style={{flexDirection:'row', alignItems:'center', gap:12}}>
              <MaterialCommunityIcons name="magnify" size={30} color={t.colors.primary}/>
              <View style={{flex:1}}><H>Explore funds</H><Muted>Search, view returns and save favourites</Muted></View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={t.colors.primary}/>
            </View>
          </Card>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <H>{data.account?.holder_name || 'Your investment account'}</H>
              <Pill status={data.account?.status ?? 'PENDING'} label={data.account?.status === 'ACTIVE' ? 'Active' : data.account ? 'Setup in progress' : 'Not started'} />
            </View>
            {data.account ? <Muted>PAN {data.account.pan} · Client {data.account.client_code}</Muted> : (
              <Muted>Open a paperless investment account to start investing.</Muted>
            )}
            {data.account?.status_remark ? <Text style={{ color: '#D97706', fontSize: 12 }}>{data.account.status_remark}</Text> : null}
            {data.account?.status === 'REGISTERED' && (
              <Btn label="Correct account details" variant="outline"
                onPress={() => navigation.navigate('MFAccountForm', { mode: 'modify' })} />
            )}
          </Card>

          {!data.ready_to_invest ? (
            <>
              <H>Complete your setup</H>
              {data.steps.filter(step => step.state !== "INCLUDED").map((step, i) => {
                const meta = STEPS[step.key];
                const current = !waiting && data.next_step?.key === step.key;
                return (
                  <Card key={step.key} onPress={current ? () => go(meta.route) : undefined} style={current ? { borderColor: t.colors.primary } : undefined}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <MaterialCommunityIcons
                        name={step.state === 'DONE' ? 'check-circle' : step.state === 'FAILED' ? 'alert-circle' : 'numeric-' + (i + 1) + '-circle-outline'}
                        size={26}
                        color={step.state === 'DONE' ? '#16A34A' : step.state === 'FAILED' ? '#DC2626' : current ? t.colors.primary : t.colors.subtle}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: t.colors.text, fontWeight: '700', fontSize: 14 }}>{meta.title}</Text>
                        <Muted>{step.state === 'VERIFYING' ? 'Verifying with NSE…' : meta.desc}</Muted>
                      </View>
                      {current ? <MaterialCommunityIcons name="chevron-right" size={22} color={t.colors.primary} /> : null}
                    </View>
                  </Card>
                );
              })}
              {waiting ? <>
                {notice ? <Muted>{notice}</Muted> : null}
                <Btn label="Check status" loading={checking} onPress={check}/>
              </> : data.next_step ? (
                <Btn
                  label={data.account ? 'Continue setup' : 'Start now'}
                  onPress={() => go(STEPS[data.next_step!.key].route)}
                />
              ) : null}
            </>
          ) : (
            <>
              <TermsCard terms={data.terms} reload={reload}/>
              {MENU.map(m => (
                <Card key={m.label} onPress={() => go(m.route)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <MaterialCommunityIcons name={m.icon} size={24} color={t.colors.primary} />
                    <Text style={{ flex: 1, color: t.colors.text, fontWeight: '600', fontSize: 15 }}>{m.label}</Text>
                    <MaterialCommunityIcons name="chevron-right" size={22} color={t.colors.subtle} />
                  </View>
                </Card>
              ))}
            </>
          )}
          <Muted>Mutual fund investments are subject to market risks. Read all scheme related documents carefully.</Muted>
        </>
      ) : null}
    </MFScreen>
  );
}
