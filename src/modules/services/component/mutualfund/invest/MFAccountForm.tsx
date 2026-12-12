import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import { registerAccount, toMFError } from '../../../api/MutualFundInvestAPI';
import { Btn, Card, Chips, ErrorBox, Field, H, MFScreen, Muted, useMF } from './ui';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Single resident individual, paperless, physical (non-demat) account — the journey the server supports in the app. */
export default function MFAccountForm() {
  const t = useMF();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { params } = useRoute<RouteProp<HomeStackParamList, 'MFAccountForm'>>();
  const [f, setF] = useState<Record<string, string>>({
    pan: params?.pan ?? '', first: '', last: '', dob: '', gender: 'M', occupation: '01',
    address: '', city: '', state: '', pincode: '', email: '', mobile: '',
    acctType: 'SB', acctNo: '', ifsc: '', nominate: 'Y', nomName: '', nomRel: '', nomPct: '100',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string) => (v: string) => setF(p => ({ ...p, [k]: v }));

  const submit = async () => {
    const missing = ['pan', 'first', 'dob', 'address', 'city', 'state', 'pincode', 'email', 'mobile', 'acctNo', 'ifsc'].find(k => !f[k].trim());
    if (missing) return setError('Please fill in all the required fields.');
    if (!DATE_RE.test(f.dob)) return setError('Date of birth must be YYYY-MM-DD.');
    if (f.nominate === 'Y' && (!f.nomName.trim() || !f.nomRel.trim())) return setError('Enter the nominee name and relationship, or choose to opt out.');
    setBusy(true); setError(null);
    try {
      await registerAccount({
        primary_holder_first_name: f.first.trim().toUpperCase(),
        primary_holder_last_name: f.last.trim().toUpperCase(),
        primary_holder_dob: f.dob,
        primary_holder_pan: f.pan.trim().toUpperCase(),
        primary_holder_kyc_type: 'K',
        tax_status: '01', gender: f.gender, occupation_code: f.occupation.trim(), holding_nature: 'SI',
        client_type: 'P', div_pay_mode: '04', paperless_flag: 'Z',
        address_1: f.address.trim().toUpperCase(), city: f.city.trim().toUpperCase(), state: f.state.trim().toUpperCase(),
        pincode: f.pincode.trim(), country: 'INDIA',
        email: f.email.trim(), indian_mobile_no: f.mobile.trim(), communication_mode: 'E',
        mobile_declaration_flag: 'SE', email_declaration_flag: 'SE',
        nomination_opt: f.nominate, nomination_authentication: 'O',
        banks: [{ account_type: f.acctType, account_no: f.acctNo.trim(), ifsc: f.ifsc.trim().toUpperCase() }],
        ...(f.nominate === 'Y' ? {
          nominees: [{ name: f.nomName.trim().toUpperCase(), relationship: f.nomRel.trim().toUpperCase(), applicable: f.nomPct.trim(), minor_flag: 'N' }],
        } : {}),
      });
      navigation.replace('MFInvestHome');
    } catch (e) {
      setError(toMFError(e, 'Unable to register your account.').message);
    } finally { setBusy(false); }
  };

  return (
    <MFScreen title="Create account" footer={<Btn label="Create investment account" onPress={submit} loading={busy} />}>
      <Muted>Details must match your PAN and bank records. This is for a single resident individual.</Muted>
      <Card>
        <H>Personal</H>
        <Field label="PAN *" value={f.pan} onChangeText={v => set('pan')(v.toUpperCase())} autoCapitalize="characters" maxLength={10} />
        <Field label="First name *" value={f.first} onChangeText={set('first')} autoCapitalize="characters" />
        <Field label="Last name" value={f.last} onChangeText={set('last')} autoCapitalize="characters" />
        <Field label="Date of birth * (YYYY-MM-DD)" value={f.dob} onChangeText={set('dob')} placeholder="1990-06-15" keyboardType="numbers-and-punctuation" maxLength={10} />
        <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Gender</Text>
        <Chips value={f.gender} onChange={set('gender')} options={[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'O', label: 'Other' }]} />
        <Field label="Occupation code" value={f.occupation} onChangeText={set('occupation')} maxLength={2} keyboardType="number-pad" />
      </Card>
      <Card>
        <H>Contact</H>
        <Field label="Email *" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Mobile *" value={f.mobile} onChangeText={set('mobile')} keyboardType="number-pad" maxLength={10} />
        <Field label="Address *" value={f.address} onChangeText={set('address')} maxLength={40} />
        <Field label="City *" value={f.city} onChangeText={set('city')} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Field label="State code * (e.g. MA)" value={f.state} onChangeText={set('state')} autoCapitalize="characters" maxLength={2} /></View>
          <View style={{ flex: 1 }}><Field label="Pincode *" value={f.pincode} onChangeText={set('pincode')} keyboardType="number-pad" maxLength={6} /></View>
        </View>
      </Card>
      <Card>
        <H>Bank account</H>
        <Chips value={f.acctType} onChange={set('acctType')} options={[{ value: 'SB', label: 'Savings' }, { value: 'CB', label: 'Current' }, { value: 'NE', label: 'NRE' }, { value: 'NO', label: 'NRO' }]} />
        <Field label="Account number *" value={f.acctNo} onChangeText={set('acctNo')} keyboardType="number-pad" />
        <Field label="IFSC *" value={f.ifsc} onChangeText={v => set('ifsc')(v.toUpperCase())} autoCapitalize="characters" maxLength={11} />
      </Card>
      <Card>
        <H>Nominee</H>
        <Chips value={f.nominate} onChange={set('nominate')} options={[{ value: 'Y', label: 'Add nominee' }, { value: 'N', label: 'Opt out' }]} />
        {f.nominate === 'Y' ? (
          <>
            <Field label="Nominee name *" value={f.nomName} onChangeText={set('nomName')} />
            <Field label="Relationship *" value={f.nomRel} onChangeText={set('nomRel')} placeholder="MOTHER" autoCapitalize="characters" />
            <Field label="Share (%)" value={f.nomPct} onChangeText={set('nomPct')} keyboardType="number-pad" />
          </>
        ) : <Muted>Opting out of nomination is recorded with your consent.</Muted>}
      </Card>
      {error ? <ErrorBox message={error} /> : null}
    </MFScreen>
  );
}
