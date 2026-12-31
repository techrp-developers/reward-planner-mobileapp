import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Text } from '../MFText';
import { addBank, listBanks, removeBank, toMFError, type MFBank } from '../../../api/MutualFundInvestAPI';
import { Btn, Card, Chips, ErrorBox, Field, H, Loading, MFScreen, Muted, Pill, useLoad, useMF } from './ui';

export default function MFBanksScreen() {
  const t = useMF();
  const { data, error, loading, refreshing, reload, pull } = useLoad<MFBank[]>(listBanks);
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState('SB');
  const [acct, setAcct] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);

  const add = async () => {
    setBusy(true); setFail(null);
    try {
      await addBank({ account_type: type, account_no: acct.trim(), ifsc: ifsc.trim().toUpperCase() });
      setAdding(false); setAcct(''); setIfsc(''); reload();
    } catch (e) { setFail(toMFError(e, 'Unable to add the bank account.').message); } finally { setBusy(false); }
  };
  const remove = (b: MFBank) => Alert.alert('Remove bank account?', `${b.account_no} will be removed.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => {
      try { await removeBank(b.id); reload(); } catch (e) { setFail(toMFError(e, 'Unable to remove it.').message); }
    } },
  ]);

  return (
    <MFScreen title="Bank accounts" onRefresh={pull} refreshing={refreshing}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {fail ? <ErrorBox message={fail} /> : null}
      {data?.map(b => (
        <Card key={b.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: t.colors.text, fontWeight: '700' }}>{b.account_no}</Text>
            {b.is_default ? <Pill status="ACTIVE" label="Default" /> : null}
          </View>
          <Muted>{b.ifsc} · {b.account_type}</Muted>
          {!b.is_default ? <Btn label="Remove" variant="outline" onPress={() => remove(b)} /> : null}
        </Card>
      ))}
      {adding ? (
        <Card>
          <H>Add bank account</H>
          <Chips<string> value={type} onChange={setType} options={[{ value: 'SB', label: 'Savings' }, { value: 'CB', label: 'Current' }, { value: 'NE', label: 'NRE' }, { value: 'NO', label: 'NRO' }]} />
          <Field label="Account number" value={acct} onChangeText={setAcct} keyboardType="number-pad" />
          <Field label="IFSC" value={ifsc} onChangeText={v => setIfsc(v.toUpperCase())} autoCapitalize="characters" maxLength={11} />
          <Btn label="Add" onPress={add} loading={busy} disabled={!acct.trim() || ifsc.length !== 11} />
        </Card>
      ) : <Btn label="Add bank account" variant="outline" onPress={() => setAdding(true)} />}
      <Muted>The default bank cannot be changed after registration. Up to 5 accounts are allowed.</Muted>
    </MFScreen>
  );
}
