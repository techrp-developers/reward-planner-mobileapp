import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { formatInr } from '../../../utils/formatInr';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useServicesTheme } from '../../../utils/useServicesTheme';
interface PackItemCardProps {
  title: string;
  desc: string;
  oldPrice: number;
  price: number;
  saveText?: string;
  showOldPrice?: boolean;

  disableSelection: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
}

const PackItemCard: React.FC<PackItemCardProps> = ({
  title,
  desc,
  oldPrice,
  price,
  saveText,
  disableSelection,
  showOldPrice = true,
  selected = true,
  onToggleSelect,
}) => {
  const { colors } = useServicesTheme();
  return (
    <TouchableOpacity
      disabled={disableSelection}
      onPress={onToggleSelect}
      accessibilityRole={disableSelection ? 'text' : 'checkbox'}
      accessibilityState={disableSelection ? undefined : { checked: selected }}
      style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.divider }]}
    >
      <MaterialIcons
        name={disableSelection ? 'check' : selected ? 'check-box' : 'check-box-outline-blank'}
        size={20}
        color={selected ? colors.primary : colors.muted}
      />
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {desc && desc !== title ? <Text style={[styles.detail, { color: colors.muted }]}>{desc}</Text> : null}
        {saveText ? <Text style={[styles.detail, { color: colors.success }]}>{saveText}</Text> : null}
      </View>
      <View style={styles.amount}>
        <Text style={[styles.title, { color: colors.text }]}>{formatInr(String(price))}</Text>
        {showOldPrice && (
          <Text style={[styles.detail, styles.strike, { color: colors.muted }]}>{formatInr(String(oldPrice))}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default PackItemCard;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  content: { flex: 1 },
  amount: { alignItems: 'flex-end', maxWidth: '40%' },
  title: { fontSize: 14, lineHeight: 20, fontWeight: '700' },
  detail: { marginTop: 3, fontSize: 13, lineHeight: 18 },
  strike: { textDecorationLine: 'line-through' },
});
