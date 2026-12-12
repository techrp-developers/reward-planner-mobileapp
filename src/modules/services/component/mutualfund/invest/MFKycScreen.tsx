import React, { useState } from 'react';
import { Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import { checkKyc, registerKyc, toMFError, type MFKycResult } from '../../../api/MutualFundInvestAPI';
import { Btn, Card, ErrorBox, Field, H, MFScreen, Muted, Pill, Row } from './ui';

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const VERIFIED = /^(KYC\s*)?(REGISTERED|VERIFIED|VALIDATED|COMPLIANT|OK|Y)/i;

export default function MFKycScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const [pan, setPan] = useState('');
  const [result, setResult] = useState<MFKycResult | null>(null);
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [amc, setAmc] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const panOk = PAN_RE.test(pan);
  const verified = !!result?.kyc_status && VERIFIED.test(result.kyc_status);

  const check = async () => {
    setBusy(true); setError(null);
    try { setResult(await checkKyc(pan)); } catch (e) { setError(toMFError(e, 'Unable to check KYC.').message); } finally { setBusy(false); }
  };

  const startKyc = async () => {
    if (!amc.trim()) return setError('Enter the AMC code for the fund house you will invest with.');
    if (!/^[6-9]\d{9}$/.test(mobile)) return setError('Enter a valid 10-digit mobile number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    setBusy(true); setError(null);
    try {
      const r = await registerKyc({ amc_code: amc.trim().toUpperCase(), pan, mobile, email });
      await Linking.openURL(r.link);
    } catch (e) { setError(toMFError(e, 'Unable to start KYC.').message); } finally { setBusy(false); }
  };

  return (
    <MFScreen
      title="KYC check"
      footer={verified ? <Btn label="Continue" onPress={() => navigation.navigate('MFAccountForm', { pan })} /> : (
        <Btn label="Check KYC status" onPress={check} loading={busy} disabled={!panOk} />
      )}
    >
      <Muted>KYC is mandatory for every mutual fund investor. Enter your PAN to see whether yours is already done.</Muted>
      <Field label="PAN" value={pan} onChangeText={v => { setPan(v.toUpperCase()); setResult(null); }} autoCapitalize="characters" maxLength={10}
        placeholder="ABCDE1234F" error={pan.length === 10 && !panOk ? 'Enter a valid PAN' : null} />
      {error ? <ErrorBox message={error} /> : null}
      {result ? (
        <Card>
          <H>KYC result</H>
          <Row k="PAN" v={result.pan} />
          <Pill status={verified ? 'DONE' : 'PENDING'} label={result.kyc_status || 'No record found'} />
          {result.remark ? <Muted>{result.remark}</Muted> : null}
        </Card>
      ) : null}
      {result && !verified ? (
        <Card>
          <H>Complete eKYC</H>
          <Muted>We will open a secure page to finish your KYC. Come back here and check again when done.</Muted>
          <Field label="AMC code (fund house)" value={amc} onChangeText={setAmc} autoCapitalize="characters" maxLength={10} />
          <Field label="Mobile" value={mobile} onChangeText={setMobile} keyboardType="number-pad" maxLength={10} />
          <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <Btn label="Start eKYC" variant="outline" onPress={startKyc} loading={busy} />
        </Card>
      ) : null}
    </MFScreen>
  );
}
