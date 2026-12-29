import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../../../theme/ThemeContext';

export default function AddressHeader({ title, onBack, disabled = false, rightContent }: {
  title: string; onBack: () => void; disabled?: boolean; rightContent?: React.ReactNode;
}) {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation('common');
  const backgroundColor = isDark ? '#202020' : '#F1F1F1';
  const color = isDark ? '#FFFFFF' : '#292929';
  return (
    <View style={{ paddingTop: insets.top, backgroundColor }}>
      <View style={styles.row}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('back')} disabled={disabled} onPress={onBack} style={styles.button}>
          <MaterialCommunityIcons name="chevron-left" size={28} color={color} />
        </TouchableOpacity>
        <Text style={[styles.title, { color }]}>{title}</Text>
        {rightContent ?? <View style={styles.button} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 58, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
});
