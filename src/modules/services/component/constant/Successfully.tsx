import React from 'react';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface Props {
  title: string;
  description: string;
  /** Server reference; the row is hidden when there is none. */
  enquiryId?: string;
  /** e.g. "Enquiry ID" (default) or "Booking ID". */
  referenceLabel?: string;
}

export function useConfirmationColors() {
  const { isDark } = useAppTheme();
  return {
    background: isDark ? '#000000' : '#F7F7F7',
    surface: isDark ? '#191919' : '#FFFFFF',
    text: isDark ? '#F5F5F5' : '#171717',
    muted: isDark ? '#BDBDBD' : '#595959',
    border: isDark ? '#333333' : '#E5E5E5',
    inset: isDark ? '#282828' : '#EEEEEE',
    button: isDark ? '#FFFFFF' : '#161616',
    onButton: isDark ? '#111111' : '#FFFFFF',
  };
}

const Successfully: React.FC<Props> = ({
  title,
  description,
  enquiryId,
  referenceLabel = 'Enquiry ID',
}) => {
  const colors = useConfirmationColors();
  return (
    <View style={styles.root}>
      <View style={[styles.icon, { backgroundColor: colors.button }]}>
        <MaterialIcons name="check" size={36} color={colors.onButton} />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.muted }]}>{description}</Text>
      {enquiryId ? (
        <View style={[styles.reference, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.muted }]}>{referenceLabel}</Text>
          <Text selectable style={[styles.value, { color: colors.text }]}>{enquiryId}</Text>
        </View>
      ) : null}
    </View>
  );
};

export default Successfully;

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 16 },
  icon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: { fontSize: 19, lineHeight: 25, fontWeight: '700', textAlign: 'center' },
  description: { marginTop: 8, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  reference: { alignSelf: 'stretch', borderRadius: 16, borderWidth: 1, padding: 16, marginTop: 24 },
  label: { fontSize: 13, fontWeight: '500' },
  value: { marginTop: 6, fontSize: 16, fontWeight: '700' },
});
