import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { HomeStackParamList } from '../../navigation/type';
import Successfully, { useConfirmationColors } from '../constant/Successfully';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';
import { returnToModuleHome } from '../../../common/order/returnToModuleHome';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';

type SubmittedSuccessfulRoute = RouteProp<HomeStackParamList, 'SubmittedSuccessful'>;

const DEFAULT_REDIRECT_DELAY_MS = 3000;

function SubmittedSuccessful({ navigation }: any) {
  const route = useRoute<SubmittedSuccessfulRoute>();
  const colors = useConfirmationColors();
  const bottom = Math.max(useBottomTabsInset(), useSafeAreaInsets().bottom);

  const statusText = route.params?.statusText ?? 'Enquiry Confirmed';
  const title = route.params?.title ?? 'Enquiry Submitted Successfully';
  const description =
    route.params?.description ?? 'Our team will review the details and get back to you shortly.';
  // Only a real server reference is shown; never a placeholder.
  const enquiryId = route.params?.enquiryId || undefined;
  const referenceLabel = route.params?.referenceLabel;
  const redirectToHome = route.params?.redirectToHome ?? false;
  const redirectDelayMs = route.params?.redirectDelayMs ?? DEFAULT_REDIRECT_DELAY_MS;

  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(redirectDelayMs / 1000));

  useEffect(() => {
    if (!redirectToHome) return;

    const tick = setInterval(() => {
      setSecondsLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    const redirect = setTimeout(() => {
      returnToModuleHome(navigation);
    }, redirectDelayMs);

    return () => {
      clearInterval(tick);
      clearTimeout(redirect);
    };
  }, [redirectToHome, redirectDelayMs, navigation]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <OrderHeading
        title={statusText}
        showHelp={false}
        showHomeButton
        interceptSystemBack
        fallbackRouteNames={['Home']}
      />

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 20 }]}>
        <View style={styles.message}>
          <Successfully
            title={title}
            description={description}
            enquiryId={enquiryId}
            referenceLabel={referenceLabel}
          />

          {redirectToHome && (
            <Text style={[styles.redirectText, { color: colors.muted }]}>
              Redirecting to home in {secondsLeft}s…
            </Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: 16 },
  message: { flexGrow: 1, justifyContent: 'center' },
  redirectText: { textAlign: 'center', fontSize: 13, fontWeight: '500' },
});

export default SubmittedSuccessful;
