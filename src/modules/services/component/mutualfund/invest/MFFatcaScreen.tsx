import React, { useState } from 'react';
import { Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { submitFatca, toMFError } from '../../../api/MutualFundInvestAPI';
import { Btn, Card, Chips, ErrorBox, Field, MFScreen, Muted, useMF } from './ui';

export default function MFFatcaScreen() {
  const t = useMF();
  const navigation = useNavigation();
  const [f, setF] = useState<Record<string, string>>({
    place: '', cob: 'IND', taxRes: 'IND', tpin: '', idType: 'C', wealth: '02', slab: '31', pep: 'N',
    occupation: '01', occType: 'S', addrType: '1',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string) => (v: string) => setF(p => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!f.place.trim() || !f.tpin.trim()) return setError('Place of birth and tax ID (PAN) are required.');
    setBusy(true); setError(null);
    try {
      await submitFatca({
        place_of_birth: f.place.trim().toUpperCase(), country_of_birth: f.cob.trim().toUpperCase(), address_type: f.addrType,
        tax_res1: f.taxRes.trim().toUpperCase(), tpin1: f.tpin.trim().toUpperCase(), id1_type: f.idType.trim().toUpperCase(),
        source_of_wealth: f.wealth.trim(), income_slab: f.slab.trim(), pep_flag: f.pep,
        occupation_code: f.occupation.trim(), occupation_type: f.occType,
      });
      navigation.goBack();
    } catch (e) { setError(toMFError(e, 'Unable to submit FATCA.').message); } finally { setBusy(false); }
  };

  return (
    <MFScreen title="FATCA declaration" footer={<Btn label="Submit declaration" onPress={submit} loading={busy} />}>
      <Muted>Regulators require a tax-residency declaration. Codes follow NSE's masters; defaults suit a resident Indian salaried individual.</Muted>
      <Card>
        <Field label="Place of birth *" value={f.place} onChangeText={set('place')} autoCapitalize="characters" />
        <Field label="Country of birth (3-letter)" value={f.cob} onChangeText={set('cob')} autoCapitalize="characters" maxLength={3} />
        <Field label="Country of tax residency" value={f.taxRes} onChangeText={set('taxRes')} autoCapitalize="characters" maxLength={3} />
        <Field label="Tax ID number * (PAN for India)" value={f.tpin} onChangeText={set('tpin')} autoCapitalize="characters" />
        <Field label="Tax ID type" value={f.idType} onChangeText={set('idType')} autoCapitalize="characters" maxLength={2} />
        <Field label="Source of wealth code" value={f.wealth} onChangeText={set('wealth')} maxLength={2} />
        <Field label="Income slab code" value={f.slab} onChangeText={set('slab')} maxLength={2} />
        <Field label="Occupation code" value={f.occupation} onChangeText={set('occupation')} maxLength={2} />
        <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Occupation type</Text>
        <Chips value={f.occType} onChange={set('occType')} options={[{ value: 'S', label: 'Service' }, { value: 'B', label: 'Business' }, { value: 'O', label: 'Other' }, { value: 'X', label: 'Not categorised' }]} />
        <Text style={{ color: t.colors.muted, fontSize: 12, fontWeight: '600' }}>Politically exposed person?</Text>
        <Chips value={f.pep} onChange={set('pep')} options={[{ value: 'N', label: 'No' }, { value: 'Y', label: 'Yes' }, { value: 'R', label: 'Related to one' }]} />
      </Card>
      {error ? <ErrorBox message={error} /> : null}
    </MFScreen>
  );
}
