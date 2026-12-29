import React, { memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import CalculatorCard from './CalculatorCard';
import type { CalculatorItem } from './CalculatorCard';
import type { HomeStackParamList } from '../../navigation/type';
import FAQSection from './FAQSection';
import MFBeginners from './MFBeginners';
import MFInformedInvestors from './MFInformedInvestors';
import { useServicesTheme } from '../../utils/useServicesTheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../bottombar/BottomTabsInsetContext';
import OrderHeading from '../../../ecommerce/constants/heading/OrderHeading';

import SIP_Calculator from '../../assete/mutualfund/SIPCalculator.png';
import Goal_SIP_Calculator from '../../assete/mutualfund/Goal_SIP_Calculator.png';
import Smart_Goal_Calculator from '../../assete/mutualfund/Smart_Goal_Calculator.png';
import Inflation_Calculator from '../../assete/mutualfund/Inflation_Calculator.png';
import Cost_Delay_Calculator from '../../assete/mutualfund/Cost_Delay_Calculator.png';
import Lumpsum_Calculator from '../../assete/mutualfund/Lumpsum_Calculator.png';
import Retirement_Calculator from '../../assete/mutualfund/Retirement_Calculator.png';
import Up_Calculator from '../../assete/mutualfund/Step-Up_Calculator.png';
import SWP_Calculator from '../../assete/mutualfund/(SWP)_Calculator.png';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const SCREEN_PADDING = 16;

export const CALCULATORS: CalculatorItem[] = [
  {
    id: 'sip',
    title: 'SIP Calculator',
    subtitle: 'Estimate the future value of your monthly SIP investment.',
    image: SIP_Calculator,
    screen: 'SIPCalculator',
  },
  {
    id: 'goal_sip',
    title: 'Goal SIP Calculator',
    subtitle: 'Find out the monthly SIP needed to reach your goal.',
    image: Goal_SIP_Calculator,
    screen: 'GoalSIPCalculator',
  },
  {
    id: 'smart_goal',
    title: 'Smart Goal Calculator',
    subtitle: 'Plan goals by calculating SIP or lumpsum needed with existing investments.',
    image: Smart_Goal_Calculator,
    screen: 'SmartGoalCalculator',
  },
  {
    id: 'inflation',
    title: 'Inflation Calculator',
    subtitle: 'Calculate the impact of inflation on your expenses and goals.',
    image: Inflation_Calculator,
    screen: 'InflationCalculator',
  },
  {
    id: 'cost_delay',
    title: 'Cost of Delay Calculator',
    subtitle: 'Check the real cost of delaying your investment start date.',
    image: Cost_Delay_Calculator,
    screen: 'CostOfDelayCalculator',
  },
  {
    id: 'lumpsum',
    title: 'Lumpsum Calculator',
    subtitle: 'Calculate your potential returns on a one-time investment.',
    image: Lumpsum_Calculator,
    screen: 'LumpsumCalculator',
  },
  {
    id: 'retirement',
    title: 'Retirement Calculator',
    subtitle: 'Estimate your corpus and the monthly SIP needed to retire comfortably.',
    image: Retirement_Calculator,
    screen: 'RetirementCalculator',
  },
  {
    id: 'stepup_sip',
    title: 'Step-Up SIP Calculator',
    subtitle: 'Calculate returns when you increase your SIP periodically.',
    image: Up_Calculator,
    screen: 'StepUpSIPCalculator',
  },
  {
    id: 'swp',
    title: 'SWP Calculator',
    subtitle: 'Calculate remaining value after regular withdrawals with interest.',
    image: SWP_Calculator,
    screen: 'SWPCalculator',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  navigation: NativeStackNavigationProp<HomeStackParamList, 'MutualFundCalculators'>;
}

// ─────────────────────────────────────────────────────────────────────────────
// LIST HEADER
// ─────────────────────────────────────────────────────────────────────────────

const ListHeader = memo<Props>(({ navigation }) => {
  const t = useServicesTheme();
  const c = t.colors;

  return (
    <>
      {/* Intro card */}
      <LinearGradient
        colors={['#080B26', '#171F59', '#3545A3']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Text style={styles.heroTitle}>Smart Investment{'\n'}Planner</Text>
        <Text style={styles.heroSubtitle}>
          Calculate returns, learn the basics, and track your financial future.
        </Text>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{CALCULATORS.length}</Text>
            <Text style={styles.heroStatLabel}>Calculators</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>FAQ</Text>
            <Text style={styles.heroStatLabel}>Guides</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>MF</Text>
            <Text style={styles.heroStatLabel}>Learning</Text>
          </View>
        </View>
      </LinearGradient>

      <FAQSection navigation={navigation} />

      <View style={styles.sectionHeadingRow}>
        <Text style={[styles.sectionHeading, { color: c.textStrong }]}>MF Calculators</Text>
      </View>
    </>
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────────────────

const MFScreen: React.FC<Props> = ({ navigation }) => {
  const servicesTheme = useServicesTheme();
  const c = servicesTheme.colors;
  const tabInset = useBottomTabsInset();
  const safeBottom = useSafeAreaInsets().bottom;
  const bottomInset = tabInset > 0 ? tabInset : safeBottom;

  return (
    <View style={[styles.safe, { backgroundColor: c.background }]}>
      <StatusBar barStyle={servicesTheme.isDark ? 'light-content' : 'dark-content'} backgroundColor={servicesTheme.appTheme.card} />
      <OrderHeading title="MF Planner" fallbackRouteNames={['ServiceHome', 'Home', 'Dashboard']} />
      <ScrollView contentContainerStyle={[styles.listContent, { paddingBottom: 24 + bottomInset }]} showsVerticalScrollIndicator={false}>
        <ListHeader navigation={navigation} />
        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.borderSoft }]}>
          {CALCULATORS.map((item, i) => (
            <CalculatorCard
              key={item.id}
              item={item}
              last={i === CALCULATORS.length - 1}
              onPress={() => navigation.navigate(item.screen as any)}
            />
          ))}
        </View>
        <View style={styles.learnSection}>
          <MFBeginners navigation={navigation} />
          <MFInformedInvestors navigation={navigation} />
        </View>
      </ScrollView>
    </View>
  );
};

export default MFScreen;

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },

  // Intro card
  hero: { marginHorizontal: -SCREEN_PADDING, borderRadius: 0, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 20, marginBottom: 16, overflow: 'hidden' },
  heroTitle: { fontSize: 28, lineHeight: 34, fontFamily: 'Manrope', fontWeight: '800', color: '#FFFFFF', marginBottom: 8 },
  heroSubtitle: { fontSize: 14, lineHeight: 20, fontFamily: 'Manrope', fontWeight: '500', color: 'rgba(255,255,255,0.82)' },
  heroStats: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingVertical: 12, marginTop: 18 },
  heroStat: { flex: 1, alignItems: 'center' },
  heroStatValue: { fontSize: 17, fontFamily: 'Manrope', fontWeight: '800', color: '#FFFFFF' },
  heroStatLabel: { fontSize: 12, fontFamily: 'Manrope', fontWeight: '600', color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  heroStatDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.18)' },

  // Section heading
  sectionHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionHeading: { fontSize: 20, fontFamily: 'Manrope', fontWeight: '800' },

  // List
  listContent: { paddingHorizontal: SCREEN_PADDING, paddingBottom: 40 },
  group: {
    borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', marginBottom: 28,
    shadowColor: '#000000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 2,
  },
  learnSection: { paddingTop: 4 },
});
