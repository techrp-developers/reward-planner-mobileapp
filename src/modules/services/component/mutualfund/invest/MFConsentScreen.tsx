import React, { useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  getAuthLink,
  getJourney,
  reconcileAccount,
  refreshAccount,
  submitConsent,
  toMFError,
  type MFJourney,
} from '../../../api/MutualFundInvestAPI';
import { Btn, Card, ErrorBox, H, Loading, MFScreen, Muted, Pill, useLoad } from './ui';

/** Consent → authorise on NSE's link → refresh until ACTIVE. */
export default function MFConsentScreen() {
  const navigation = useNavigation();
  const { data, error, loading, refreshing, reload, pull, setData } = useLoad<MFJourney>(getJourney);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [fail, setFail] = useState<string | null>(null);

  const state = (key: string) => data?.steps.find(s => s.key === key)?.state;
  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setFail(null);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setFail(toMFError(e, 'Something went wrong.').message);
    } finally {
      setBusy(null);
    }
  };

  const consent = () =>
    run('consent', async () => {
      await submitConsent();
      setData(await getJourney());
    });
  const reconcile = () =>
    run('reconcile', async () => {
      await reconcileAccount();
      setData(await getJourney());
    });
  const awaiting = React.useRef(false);
  const authorise = () =>
    run('link', async () => {
      const r = await getAuthLink({ target: 'ACCOUNT' });
      if (r.first_holder_link) {
        awaiting.current = true;
        await Linking.openURL(r.first_holder_link);
      }
    });
  const resend = () =>
    run('resend', async () => {
      await getAuthLink({ target: 'ACCOUNT', resend: true });
      setMessage('Authorisation link sent to your email / SMS.');
    });
  const refresh = () =>
    run('refresh', async () => {
      const r = await refreshAccount();
      if (r.status === 'ACTIVE') {
        navigation.goBack();
      } else {
        setMessage(
          r.nse?.remediation || 'Not active yet. Finish the authorisation and check again in a moment.',
        );
        setData(await getJourney());
      }
    });

  React.useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && awaiting.current && navigation.isFocused()) {
        awaiting.current = false;
        refresh();
      }
    });
    return () => sub.remove();
  }, [navigation, refresh]);
  const needsAof =
    !!data?.account && (data.account.paperless_flag === 'P' || data.account.holding_nature !== 'SI');

  return (
    <MFScreen title="Consent & activation" onRefresh={pull} refreshing={refreshing}>
      {loading && !data ? <Loading /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : null}
      {fail ? <ErrorBox message={fail} /> : null}
      {message ? <Muted>{message}</Muted> : null}

      {data && state('UCC_REGISTRATION') === 'VERIFYING' ? (
        <Card>
          <H>Verifying your account</H>
          <Muted>NSE has not confirmed your registration yet. Check its status.</Muted>
          <Btn label="Check status" onPress={reconcile} loading={busy === 'reconcile'} />
        </Card>
      ) : null}

      {data && state('CONSENT') !== 'INCLUDED' && state('CONSENT') !== 'LOCKED' ? (
        <Card>
          <H>1. Consent</H>
          <Pill status={state('CONSENT') ?? 'PENDING'} />
          {state('CONSENT') === 'DONE' ? (
            <Muted>Your consent is recorded.</Muted>
          ) : needsAof ? (
            <Muted>
              Your account needs a signed paper form. Please contact support to complete this step.
            </Muted>
          ) : (
            <>
              <Muted>
                I confirm the details provided are correct and authorise Reward Planners to open my mutual
                fund investment account.
              </Muted>
              <Btn label="I agree" onPress={consent} loading={busy === 'consent'} />
            </>
          )}
        </Card>
      ) : null}

      {data && state('AUTHORIZATION') !== 'LOCKED' ? (
        <Card>
          <H>2. Authorise on NSE</H>
          <Pill status={state('AUTHORIZATION') ?? 'PENDING'} />
          {state('AUTHORIZATION') === 'DONE' ? (
            <Muted>
              {data.ready_to_invest
                ? 'Your account is active.'
                : 'Authorisation complete. Activation is pending.'}
            </Muted>
          ) : (
            <>
              <Muted>Approve your account on NSE's secure page, then come back and check your status.</Muted>
              <Btn
                label="Open authorisation link"
                onPress={authorise}
                loading={busy === 'link'}
                disabled={!['DONE', 'INCLUDED'].includes(state('CONSENT') ?? '')}
              />
              <Btn
                label="Send link by email / SMS"
                variant="outline"
                onPress={resend}
                loading={busy === 'resend'}
                disabled={!['DONE', 'INCLUDED'].includes(state('CONSENT') ?? '')}
              />
              <Btn
                label="I have authorised — check status"
                variant="outline"
                onPress={refresh}
                loading={busy === 'refresh'}
              />
            </>
          )}
        </Card>
      ) : null}
    </MFScreen>
  );
}
