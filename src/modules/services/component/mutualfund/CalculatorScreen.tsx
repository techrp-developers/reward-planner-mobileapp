import React from 'react';
import { View, Text, ScrollView, StyleSheet, StatusBar } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';

interface Props {
  title: string;
  subtitle: string;
  icon: string;
  navigation: any;
  children: React.ReactNode;
}

export const CalculatorScreen: React.FC<Props> = ({ title, subtitle, icon, children }) => {
  const t = useServicesTheme();
  const tabInset = useBottomTabsInset();
  const safeBottomInset = useSafeAreaInsets().bottom;
  const bottomInset = tabInset > 0 ? tabInset : safeBottomInset;


  return (
    <View style={[styles.safe, { backgroundColor: t.colors.background }]}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} backgroundColor={t.appTheme.card} />
      <OrderHeading title={title} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: 40 + bottomInset }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.intro}>
          <View style={[styles.introIcon, { backgroundColor: t.isDark ? '#111831' : '#EEF1FF' }]}>
            <MaterialCommunityIcons name={icon} size={22} color="#3545A3" />
          </View>
          <Text style={[styles.introText, { color: t.colors.muted }]}>{subtitle}</Text>
        </View>
        {children}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 60, gap: 14 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 2 },
  introIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  introText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: 'Manrope', fontWeight: '500' },
});
