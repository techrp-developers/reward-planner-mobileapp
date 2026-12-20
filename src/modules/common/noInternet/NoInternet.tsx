import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../../theme/ThemeContext';

interface Props {
  onRetry?: () => void;
}

/** Minimal offline screen: one icon, one message, one action. Black and white like the rest of the app. */
export default function NoInternetScreen({ onRetry }: Props) {
  const { t: translateUi } = useTranslation('common');
  const { isDark } = useAppTheme();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await NetInfo.refresh();
      onRetry?.();
    } finally {
      setRetrying(false);
    }
  };

  const colors = {
    background: isDark ? '#000000' : '#FFFFFF',
    ring: isDark ? '#1C1C1E' : '#F3F4F6',
    icon: isDark ? '#FFFFFF' : '#111111',
    text: isDark ? '#FFFFFF' : '#111111',
    muted: isDark ? '#A1A1AA' : '#6B7280',
    button: isDark ? '#FFFFFF' : '#111111',
    buttonText: isDark ? '#000000' : '#FFFFFF',
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.iconRing, { backgroundColor: colors.ring }]}>
          <MaterialCommunityIcons name="wifi-off" size={44} color={colors.icon} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>{translateUi('common:noInternet')}</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>{translateUi('common:reconnect')}</Text>

        <TouchableOpacity
          onPress={handleRetry}
          disabled={retrying}
          activeOpacity={0.85}
          accessibilityRole="button"
          style={[styles.btn, { backgroundColor: colors.button, opacity: retrying ? 0.7 : 1 }]}
        >
          {retrying ? (
            <>
              <ActivityIndicator color={colors.buttonText} size="small" />
              <Text style={[styles.btnText, { color: colors.buttonText }]}>{translateUi('common:checking')}</Text>
            </>
          ) : (
            <>
              <MaterialCommunityIcons name="refresh" size={19} color={colors.buttonText} />
              <Text style={[styles.btnText, { color: colors.buttonText }]}>{translateUi('common:tryAgain')}</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={[styles.helperText, { color: colors.muted }]}>{translateUi('common:noWifi')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Manrope',
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  subtitle: {
    maxWidth: 300,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 28,
  },
  btn: {
    minWidth: 180,
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 28,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  helperText: {
    marginTop: 16,
    fontSize: 12,
    textAlign: 'center',
  },
});
