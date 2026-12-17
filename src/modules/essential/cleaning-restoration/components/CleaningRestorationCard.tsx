import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../services/navigation/type';
import { useServicesTheme } from '../../../services/utils/useServicesTheme';
import { getCleaningRestorationProvider, getCleaningRestorationError, getProviders } from '../api/cleaningRestorationAPI';
import CleaningRestorationArtwork from './CleaningRestorationArtwork';

export default function CleaningRestorationCard({ width }: { width: number }) {
  const { colors, isDark } = useServicesTheme();
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const [checkingAvailability, setCheckingAvailability] = React.useState(false);

  const openCleaningRestoration = async () => {
    if (checkingAvailability) return;
    setCheckingAvailability(true);
    try {
      const providers = await getProviders();
      const provider = getCleaningRestorationProvider(providers);
      if (!provider || provider.isAcceptingEnquiries === false) {
        navigation.navigate('CleaningRestorationComingSoon', { providerName: provider?.name || 'United Shine', availability: 'unavailable' });
        return;
      }
      navigation.navigate('CleaningRestorationCategories', { providerId: String(provider.id), providerName: provider.name || 'United Shine' });
    } catch (error) {
      const serviceError = getCleaningRestorationError(error);
      navigation.navigate('CleaningRestorationComingSoon', {
        providerName: 'United Shine',
        availability: serviceError.status === 503 && serviceError.code === 'EXTERNAL_SERVICES_NOT_CONFIGURED' ? 'unavailable' : 'could-not-check',
      });
    } finally {
      setCheckingAvailability(false);
    }
  };

  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cleaning and Restoration, provided by United Shine" accessibilityState={{ busy: checkingAvailability, disabled: checkingAvailability }} activeOpacity={0.85} disabled={checkingAvailability} onPress={openCleaningRestoration} style={[styles.card, { width }, isDark && { borderColor: colors.border }]}>
      <LinearGradient colors={isDark ? [colors.surfaceAlt, colors.surface] : ['#FFF5D8', '#FFF9EA']} style={StyleSheet.absoluteFill} />
      <Text style={[styles.title, isDark && { color: colors.text }]}>{checkingAvailability ? 'Checking availability…' : 'Cleaning & Restoration'}</Text>
      {checkingAvailability
        ? <ActivityIndicator style={styles.artwork} color="#A27612" />
        : <View style={styles.artwork}><CleaningRestorationArtwork item={{ code: 'SPORTS_SHOE' }} size={58} /></View>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    height: 120,
    marginBottom: 8,
    padding: 12,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(101, 73, 195, 0.18)',
  },

  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    lineHeight: 18,
  },

  artwork: { position: 'absolute', right: 1, bottom: 0 },
});
