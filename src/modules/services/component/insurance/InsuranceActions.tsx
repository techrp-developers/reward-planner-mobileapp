import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useServicesTheme } from '../../utils/useServicesTheme';

type Props = {
  title: string;
  onPress: () => void;
  onBack?: () => void;
  disabled: boolean;
  loading?: boolean;
  icon?: 'arrow-forward' | 'search';
};

export default function InsuranceActions({
  title, onPress, onBack, disabled, loading = false, icon = 'arrow-forward',
}: Props) {
  const { colors, isDark } = useServicesTheme();
  const inactive = disabled && !loading;
  const tint = inactive ? colors.muted : '#FFFFFF';
  const fill = inactive ? colors.surfaceAlt : isDark ? '#7040CA' : '#6026B5';
  return (
    <View style={styles.row}>
      {onBack && (
        <TouchableOpacity
          accessibilityLabel="Back"
          accessibilityRole="button"
          disabled={loading}
          onPress={onBack}
          style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <MaterialIcons name="arrow-back" size={21} color={colors.textStrong} />
        </TouchableOpacity>
      )}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        disabled={disabled || loading}
        onPress={onPress}
        activeOpacity={0.82}
        style={[styles.primary, { backgroundColor: fill }]}
      >
        <Text style={[styles.label, { color: tint }]}>{title}</Text>
        {loading ? <ActivityIndicator color={tint} /> : <MaterialIcons name={icon} size={21} color={tint} />}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primary: {
    flex: 1, minHeight: 50, borderRadius: 25, flexDirection: 'row', gap: 10,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12,
  },
  label: { fontSize: 15, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
});
