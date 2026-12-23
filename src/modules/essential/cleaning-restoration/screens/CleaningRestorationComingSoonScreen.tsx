import { createCareStyles } from '../theme/cleaningRestorationTokens';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
<<<<<<< HEAD
import type { HomeStackParamList } from '../../../services/navigation/type';
import { Page, PrimaryButton } from '../components/CleaningRestorationShared';

type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationComingSoon'>;
=======
import type { CleaningRestorationParamList } from '../navigation';
import { Page, PrimaryButton } from '../components/CleaningRestorationShared';

type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationComingSoon'>;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

export default function CleaningRestorationComingSoonScreen({ navigation, route }: Props) {
  const { styles, visualColors } = useStyles();
  const availability = route.params?.availability || 'unavailable';
  const retry = () => navigation.replace('CleaningRestorationCategories');

  return (
    <Page title="Cleaning & Restoration" back={() => navigation.popToTop()}>
      <View style={styles.content}>
        <View style={styles.art}><MaterialCommunityIcons name="shimmer" size={48} color={visualColors.c7B5B12} /></View>
        <Text accessibilityRole="header" style={styles.title}>
          {availability === 'unavailable' ? 'A little more care, coming soon' : 'We couldn’t check availability'}
        </Text>
        <Text style={styles.body}>
          {availability === 'unavailable'
            ? 'We aren’t taking new enquiries right now. Please check back soon.'
            : 'Please check your connection and try again.'}
        </Text>
        <View style={styles.action}>
          <PrimaryButton label="Try again" onPress={retry} />
        </View>
      </View>
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE }) => StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, paddingBottom: 40 },
  art: { width: 96, height: 96, borderRadius: 28, backgroundColor: CARE.accentSoft, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 24 },
<<<<<<< HEAD
  title: { color: CARE.text, fontSize: 24, lineHeight: 31, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
=======
  title: { color: CARE.text, fontSize: 16, lineHeight: 31, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  body: { color: CARE.muted, fontSize: 16, lineHeight: 24, textAlign: 'center', marginBottom: 20 },
  action: { marginTop: 24 },
}));
