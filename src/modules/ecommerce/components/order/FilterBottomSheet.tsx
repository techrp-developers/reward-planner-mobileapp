import { useTranslation } from 'react-i18next';
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../../../theme/ThemeContext';

const getDynamicTimeOptions = () => {
  const currentYear = new Date().getFullYear();
  const options = [
    { label: 'Last 30 Days', value: '30days' },
    { label: 'Last 3 Months', value: '3months' },
    { label: 'Last 6 Months', value: '6months' },
  ];
  for (let i = 0; i < 5; i++) {
    const year = (currentYear - i).toString();
    options.push({ label: year, value: year });
  }
  return options;
};

const STATUS_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Returned', value: 'returned' },
];

type Props = {
  timeOptions?: typeof STATUS_OPTIONS;
  statusOptions?: typeof STATUS_OPTIONS;
  resetTime?: string;
  visible: boolean;
  onClose: () => void;
  currentTime: string;
  currentStatus: string;
  onApply: (time: string, status: string) => void;
};

export default function FilterBottomSheet({ visible, onClose, currentTime, currentStatus, onApply, timeOptions, statusOptions = STATUS_OPTIONS, resetTime = '30days' }: Props) {
  const { t: translateUi } = useTranslation('common');
  const { isDark, theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const TIME_OPTIONS = useMemo(() => getDynamicTimeOptions(), []);
  const [activeTab, setActiveTab] = useState<'time' | 'status'>('time');
  const [selectedTime, setSelectedTime] = useState(currentTime);
  const [selectedStatus, setSelectedStatus] = useState(currentStatus);

  // Re-sync with the applied filters each time the sheet opens.
  useEffect(() => {
    if (visible) {
      setSelectedTime(currentTime);
      setSelectedStatus(currentStatus);
    }
  }, [visible, currentTime, currentStatus]);

  const asideBg = isDark ? '#1C1C1F' : '#F7F7F7';
  const options = activeTab === 'time' ? (timeOptions ?? TIME_OPTIONS) : statusOptions;
  const selectedValue = activeTab === 'time' ? selectedTime : selectedStatus;
  const choose = (value: string) => (activeTab === 'time' ? setSelectedTime(value) : setSelectedStatus(value));

  const tabs: Array<{ key: 'time' | 'status'; title: string }> = [
    { key: 'time', title: translateUi('common:orderTime') },
    { key: 'status', title: translateUi('common:orderStatus') },
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Filters</Text>
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <MaterialCommunityIcons name="close-circle-outline" size={30} color={theme.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <View style={[styles.left, { borderRightColor: theme.border }]}>
            {tabs.map((tab) => {
              const active = tab.key === activeTab;
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.tab, !active && { backgroundColor: asideBg }]}
                >
                  {active && <View style={[styles.tabBar, { backgroundColor: theme.text }]} />}
                  <Text style={[styles.tabText, { color: theme.text }]}>{tab.title}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView style={[styles.right, { backgroundColor: asideBg }]} contentContainerStyle={styles.rightContent}>
            {options.map((o) => {
              const checked = selectedValue === o.value;
              return (
                <TouchableOpacity key={o.value || 'all'} activeOpacity={0.8} style={styles.optionRow} onPress={() => choose(o.value)}>
                  <View
                    style={[
                      styles.checkbox,
                      { borderColor: checked ? theme.text : theme.secondaryText },
                      checked && { backgroundColor: theme.text },
                    ]}
                  >
                    {checked && <MaterialCommunityIcons name="check" size={16} color={theme.background} />}
                  </View>
                  <Text
                    style={[
                      styles.optionText,
                      { color: checked ? theme.text : theme.secondaryText, fontWeight: checked ? '800' : '700' },
                    ]}
                  >
                    {o.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: theme.background }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.footerBtn, styles.clearBtn, { borderColor: theme.secondaryText }]}
            onPress={() => {
              setSelectedTime(resetTime);
              setSelectedStatus('');
              onApply(resetTime, '');
            }}
          >
            <Text style={[styles.footerText, { color: theme.text }]}>CLEAR ALL</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.footerBtn, { backgroundColor: isDark ? '#FFFFFF' : '#111111' }]}
            onPress={() => onApply(selectedTime, selectedStatus)}
          >
            <Text style={[styles.footerText, { color: isDark ? '#111111' : '#FFFFFF' }]}>APPLY</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { fontSize: 19, fontWeight: '800' },
  body: { flex: 1, flexDirection: 'row' },
  left: { width: '40%', borderRightWidth: StyleSheet.hairlineWidth },
  tab: { minHeight: 64, justifyContent: 'center', paddingHorizontal: 16, marginBottom: 6 },
  tabBar: { position: 'absolute', left: 0, top: 6, bottom: 6, width: 5, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  tabText: { fontSize: 16, fontWeight: '800' },
  right: { flex: 1 },
  rightContent: { paddingVertical: 8 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 16 },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.8, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, fontSize: 15 },
  footer: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12 },
  footerBtn: { flex: 1, height: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  clearBtn: { borderWidth: 1.5 },
  footerText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
});
