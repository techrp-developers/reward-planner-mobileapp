import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useServicesTheme } from '../../../utils/useServicesTheme';

interface Props {
  value: 'bundle' | 'individual';
  onChange: (v: 'bundle' | 'individual') => void;
}

const PriceTypeToggle: React.FC<Props> = ({ value, onChange }) => {
  const { colors } = useServicesTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
      {(['bundle', 'individual'] as const).map(mode => (
        <TouchableOpacity
          key={mode}
          accessibilityRole="radio"
          accessibilityState={{ checked: mode === value }}
          style={[styles.option, mode === value && { backgroundColor: colors.button }]}
          onPress={() => onChange(mode)}
        >
          <Text style={[styles.label, { color: mode === value ? '#FFFFFF' : colors.text }]}>
            {mode === 'bundle' ? 'Bundle Price' : 'Individual Price'}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

export default PriceTypeToggle;

const styles = StyleSheet.create({
  container: { flexDirection: 'row', marginHorizontal: 16, marginTop: 16, padding: 4, borderWidth: 1, borderRadius: 28 },
  option: { flex: 1, minHeight: 44, padding: 6, justifyContent: 'center', borderRadius: 23 },
  label: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
