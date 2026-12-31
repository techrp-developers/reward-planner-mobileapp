import React from 'react';
import { View, ScrollView, StyleSheet, StatusBar } from 'react-native';
import { Text } from './MFText';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useMFTheme } from './useMFTheme';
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
  const t = useMFTheme();
  const tabInset = useBottomTabsInset();
  const safeBottomInset = useSafeAreaInsets().bottom;
  const bottomInset = tabInset > 0 ? tabInset : safeBottomInset;


  return (
    <View style={[styles.safe, { backgroundColor: t.colors.background }]}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} backgroundColor={t.appTheme.card} />
      <OrderHeading titleFontFamily="Roboto" title={title} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: 40 + bottomInset }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.intro}>
          <View style={[styles.introIcon, { backgroundColor: '#171F59' }]}>
            <MaterialCommunityIcons name={icon} size={22} color="#FFFFFF" />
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
  introText: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '500' },
});
