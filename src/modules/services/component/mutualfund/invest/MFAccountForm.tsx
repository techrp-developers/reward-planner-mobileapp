import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
import { getMasters, modifyAccount, registerAccount, toMFError } from '../../../api/MutualFundInvestAPI';
import { Btn, Card, Chips, ErrorBox, Field, H, MFScreen, Muted, useLoad, Loading, useMF } from './ui';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Single resident individual, paperless, physical (non-demat) account — the journey the server supports in the app. */
export default function MFAccountForm() {
  const t = useMF();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { params } = useRoute<RouteProp<HomeStackParamList, 'MFAccountForm'>>();
  const correcting = params?.mode === 'modify';
  const title = correcting ? 'Correct account details' : 'Create account';
  const [f, setF] = useState<Record<string, string>>({
    pan: params?.pan ?? '', first: '', last: '', dob: '', gender: 'M', occupation: '',
    address: '', city: '', state: '', pincode: '', email: '', mobile: '',
    acctType: 'SB', acctNo: '', ifsc: '', nominate: 'Y', nomName: '', nomRel: '', nomPct: '100',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string) => (v: string) => setF(p => ({ ...p, [k]: v }));


  const masters = useLoad(getMasters);
  const [open, setOpen] = useState('');
  const select = (field: string, group: string) => {
    const list = masters.data?.groups[group];
    if (!list) return null;
    const options = list.options.filter(o => o.label).map(o => ({value:o.code, label:o.label}));
    return <View style={{gap: 6}}>
      <Muted>{list.label}</Muted>
      <Btn variant="outline" label={options.find(o => o.value === f[field])?.label || 'Select'} onPress={() => setOpen(open === field ? '' : field)}/>
      {open === field && <Chips value={f[field]} options={options} onChange={(value: string) => {set(field)(value); setOpen('');}}/>}
    </View>;
  };
  if (!masters.data?.ready_for_launch) return <MFScreen title={title}>
    {masters.loading ? <Loading/> : <ErrorBox message={masters.error || 'Account opening is coming soon.'} onRetry={masters.reload}/>}
  </MFScreen>;

  const submit = () => {
    if (busy) return;
    const missing = ['occupation', 'pan', 'first', 'dob', 'address', 'city', 'state', 'pincode', 'email', 'mobile', 'acctNo', 'ifsc'].find(k => !f[k].trim());
    if (missing) return setError('Please fill in all the required fields.');
    if (!DATE_RE.test(f.dob)) return setError('Date of birth must be YYYY-MM-DD.');
    if (f.nominate === 'Y' && (!f.nomName.trim() || !f.nomRel.trim())) return setError('Enter the nominee name and relationship, or choose to opt out.');
    if (!correcting) return save();
    Alert.alert('Submit corrections?',
      'This replaces all saved bank accounts with the single bank account entered here and updates your nomination. You must authorise the changes again with NSE.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Submit corrections', onPress: save }]);
  };

  const save = async () => {
    setBusy(true); setError(null);
    try {
      const saveAccount = correcting ? modifyAccount : registerAccount;
      await saveAccount({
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
      if (correcting) {
        navigation.goBack();
        Alert.alert('Corrections sent', 'Please authorise your updated details again with NSE.');
      } else {
        navigation.replace('MFInvestHome');
      }
    } catch (e) {
      setError(toMFError(e, correcting ? 'Unable to update your account.' : 'Unable to register your account.').message);
    } finally { setBusy(false); }
  };

  return (
    <MFScreen title={title} footer={<Btn label={correcting ? 'Review corrections' : 'Create investment account'} onPress={submit} loading={busy} />}>
      {correcting && <Muted>Re-enter all details using your original PAN. The bank account below will replace all saved bank accounts.</Muted>}
      <Muted>Details must match your PAN and bank records. This is for a single resident individual.</Muted>
      <Card>
        <H>Personal</H>
        <Field label="PAN *" value={f.pan} onChangeText={v => set('pan')(v.toUpperCase())} autoCapitalize="characters" maxLength={10} />
        <Field label="First name *" value={f.first} onChangeText={set('first')} autoCapitalize="characters" />
        <Field label="Last name" value={f.last} onChangeText={set('last')} autoCapitalize="characters" />
        <Field label="Date of birth * (YYYY-MM-DD)" value={f.dob} onChangeText={set('dob')} placeholder="1990-06-15" keyboardType="numbers-and-punctuation" maxLength={10} />
        <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Gender</Text>
        {select('gender','gender')}
        {select('occupation','occupation')}
      </Card>
      <Card>
        <H>Contact</H>
        <Field label="Email *" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Mobile *" value={f.mobile} onChangeText={set('mobile')} keyboardType="number-pad" maxLength={10} />
        <Field label="Address *" value={f.address} onChangeText={set('address')} maxLength={40} />
        <Field label="City *" value={f.city} onChangeText={set('city')} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>{select('state','state')}</View>
          <View style={{ flex: 1 }}><Field label="Pincode *" value={f.pincode} onChangeText={set('pincode')} keyboardType="number-pad" maxLength={6} /></View>
        </View>
      </Card>
      <Card>
        <H>Bank account</H>
        {select('acctType','bank_account_type')}
        <Field label="Account number *" value={f.acctNo} onChangeText={set('acctNo')} keyboardType="number-pad" />
        <Field label="IFSC *" value={f.ifsc} onChangeText={v => set('ifsc')(v.toUpperCase())} autoCapitalize="characters" maxLength={11} />
      </Card>
      <Card>
        <H>Nominee</H>
        {select('nominate','nomination_opt')}
        {f.nominate === 'Y' ? (
          <>
            <Field label="Nominee name *" value={f.nomName} onChangeText={set('nomName')} />
            {select('nomRel','nominee_relationship')}
            <Field label="Share (%)" value={f.nomPct} onChangeText={set('nomPct')} keyboardType="number-pad" />
          </>
        ) : <Muted>Opting out of nomination is recorded with your consent.</Muted>}
      </Card>
      {error ? <ErrorBox message={error} /> : null}
    </MFScreen>
  );
}
