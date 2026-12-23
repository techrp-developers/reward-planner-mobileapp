import { createCareStyles } from '../theme/cleaningRestorationTokens';
import React from 'react';
import {
  AccessibilityInfo,
  Animated,
  Clipboard,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
<<<<<<< HEAD
import type { HomeStackParamList } from '../../../services/navigation/type';
=======
import type { CleaningRestorationParamList } from '../navigation';
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
import CleaningRestorationArtwork from '../components/CleaningRestorationArtwork';
import { Page, PrimaryButton, useCommonStyles } from '../components/CleaningRestorationShared';
import { lightPalette } from '../theme/cleaningRestorationTokens';
import { PricingBreakdown } from '../components/CleaningRestorationPricing';
import { estimateHeadline, summaryRows } from '../utils/cleaningRestorationPricing';

<<<<<<< HEAD
type Props = NativeStackScreenProps<HomeStackParamList, 'CleaningRestorationConfirmation'>;
=======
type Props = NativeStackScreenProps<CleaningRestorationParamList, 'CleaningRestorationConfirmation'>;
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e

const TIMELINE = [
  { title: 'Enquiry received', detail: 'Your request is safely with us.' },
  { title: 'Our team contacts you', detail: 'We’ll confirm the next steps.' },
  { title: 'You receive a quotation', detail: 'Review it before deciding.' },
];

export default function CleaningRestorationConfirmationScreen({ navigation, route }: Props) {
  const { styles, CARE } = useStyles();
  const { styles: common } = useCommonStyles();
  const { enquiryNo, serviceType, categories, category, enquiryId, status, pricing } = route.params;
  const headline = pricing ? estimateHeadline(pricing) : undefined;
  const selectedCategories = categories?.length ? categories : category ? [category] : [];
  const [copied, setCopied] = React.useState(false);
  const [reduceMotion, setReduceMotion] = React.useState<boolean | null>(null);
  const scale = React.useRef(new Animated.Value(0.94)).current;
  const ringScale = React.useRef(new Animated.Value(1)).current;
  const home = () => navigation.popToTop();

  React.useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduceMotion(value); });
    const subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
    if (reduceMotion === null) return () => { active = false; subscription?.remove(); };
    if (!reduceMotion) {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, damping: 16, stiffness: 150 }).start();
      Animated.sequence([Animated.timing(ringScale, { toValue: 1.08, duration: 200, useNativeDriver: true }), Animated.timing(ringScale, { toValue: 1, duration: 200, useNativeDriver: true })]).start();
    } else {
      scale.setValue(1);
      ringScale.setValue(1);
    }
    return () => { active = false; subscription?.remove(); };
  }, [reduceMotion, scale, ringScale]);

  const copyReference = () => {
    Clipboard.setString(enquiryNo);
    setCopied(true);
  };

  return (
    <Page title="Enquiry received" back={home} close>
      <ScrollView contentContainerStyle={[common.body, styles.content]}>
        <Animated.View style={[styles.successMark, { transform: [{ scale: ringScale }] }]}><Animated.View style={{ transform: [{ scale }] }}>
          <MaterialCommunityIcons name="check" size={40} color={lightPalette.ink} />
        </Animated.View></Animated.View>
        <Text accessibilityRole="header" style={styles.heading}>We’ve got it.</Text>
        <Text style={styles.subheading}>Your care request has been received. Our team will be in touch with you.</Text>
        <View style={styles.summary}>
          {selectedCategories[0]
            ? <CleaningRestorationArtwork item={selectedCategories[0]} size={56} />
            : <MaterialCommunityIcons name="shimmer" size={40} color={CARE.text} />}
          <View style={styles.summaryText}>
            <Text style={styles.category}>{serviceType.name}</Text>
            <Text style={styles.summaryMeta}>{selectedCategories.map(item => item.name).join(', ')}</Text>
          </View>
        </View>
        <View style={styles.referenceCard}>
          <View style={styles.referenceCopy}>
            <Text style={styles.referenceLabel}>YOUR ENQUIRY NUMBER</Text>
            <Text selectable style={styles.reference}>{enquiryNo}</Text>
            {!!enquiryId && <Text selectable style={styles.summaryMeta}>ID: {enquiryId}</Text>}
            {!!status && <Text style={styles.summaryMeta}>Status: {status.replace(/_/g, ' ')}</Text>}
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={copied ? 'Enquiry number copied' : 'Copy enquiry number'} onPress={copyReference} style={styles.copy}>
            <MaterialCommunityIcons name={copied ? 'check' : 'content-copy'} size={19} color={CARE.text} />
            <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
          </TouchableOpacity>
        </View>
        {!!pricing && (
          <View style={styles.estimateCard}>
            <Text style={styles.referenceLabel}>ESTIMATED PRICING</Text>
            {headline?.amount ? (
              <View style={styles.estimateRow}>
                <Text style={styles.estimateLabel}>{headline.amountNote ? `Estimated price (${headline.amountNote})` : 'Estimated you pay'}</Text>
                <Text style={styles.estimateAmount}>{headline.amount}</Text>
              </View>
            ) : (
              <Text style={styles.estimateLabel}>Price on enquiry</Text>
            )}
            <PricingBreakdown
              rows={summaryRows(pricing).filter(row => row.tone !== 'total')}
              notes={pricing.completenessNotes}
              disclaimer="Estimated pricing only. No reward coins have been deducted."
            />
          </View>
        )}
        <Text style={styles.nextTitle}>What happens next</Text>
        <View style={styles.timeline}>
          {TIMELINE.map((entry, index) => (
            <View key={entry.title} style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View style={[styles.timelineDot, index === 0 && styles.timelineDotActive]}>
                  {index === 0 && <MaterialCommunityIcons name="check" size={12} color={CARE.text} />}
                </View>
                {index < TIMELINE.length - 1 && <View style={styles.timelineLine} />}
              </View>
              <View style={styles.timelineCopy}>
                <Text style={styles.timelineTitle}>{entry.title}</Text>
                <Text style={common.muted}>{entry.detail}</Text>
              </View>
            </View>
          ))}
        </View>
        <PrimaryButton
          label="View enquiry"
          onPress={() => enquiryId
            ? navigation.navigate('CleaningRestorationEnquiryDetail', { enquiryId })
            : navigation.navigate('CleaningRestorationEnquiries')}
        />
<<<<<<< HEAD
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Done, return to Services" onPress={home} style={styles.done}>
          <Text style={styles.doneText}>Back to Services</Text>
=======
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Done, return to Cleaning & Restoration" onPress={home} style={styles.done}>
          <Text style={styles.doneText}>Back to Cleaning & Restoration</Text>
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
        </TouchableOpacity>
      </ScrollView>
    </Page>
  );
}

const useStyles = createCareStyles(({ CARE, visualColors }) => StyleSheet.create({
  content: { paddingTop: 28, paddingBottom: 32 },
  successMark: { width: 76, height: 76, borderRadius: 38, backgroundColor: CARE.accentSoft, borderWidth: 8, borderColor: CARE.accent, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 18 },
<<<<<<< HEAD
  heading: { color: CARE.text, fontSize: 28, fontWeight: '700', lineHeight: 36, textAlign: 'center' },
=======
  heading: { color: CARE.text, fontSize: 20, fontWeight: '700', lineHeight: 36, textAlign: 'center' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  subheading: { color: CARE.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 22 },
  summary: { flexDirection: 'row', alignItems: 'center', backgroundColor: CARE.accentSoft, borderRadius: 18, padding: 14, marginBottom: 14 },
  summaryText: { flex: 1, marginLeft: 12, gap: 4 },
  category: { color: CARE.text, fontSize: 15, fontWeight: '700' },
  summaryMeta: { color: CARE.muted, fontSize: 12, lineHeight: 18 },
  referenceCard: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: CARE.border, borderRadius: 16, padding: 14 },
  referenceCopy: { flex: 1, gap: 5 },
  referenceLabel: { color: CARE.muted, fontSize: 10, fontWeight: '700', letterSpacing: 0.9 },
  reference: { color: CARE.text, fontSize: 17, fontWeight: '700' },
  copy: { minWidth: 68, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  copyText: { color: CARE.text, fontSize: 12, fontWeight: '600', marginTop: 2 },
  estimateCard: { borderWidth: 1, borderColor: CARE.border, borderRadius: 16, padding: 14, marginTop: 12, gap: 6 },
  estimateRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  estimateLabel: { flex: 1, color: CARE.text, fontSize: 15, fontWeight: '600' },
<<<<<<< HEAD
  estimateAmount: { color: CARE.text, fontSize: 22, fontWeight: '800' },
  nextTitle: { color: CARE.text, fontSize: 18, fontWeight: '700', marginTop: 24, marginBottom: 14 },
=======
  estimateAmount: { color: CARE.text, fontSize: 17, fontWeight: '700' },
  nextTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', marginTop: 24, marginBottom: 14 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  timeline: { marginBottom: 24 },
  timelineRow: { minHeight: 62, flexDirection: 'row' },
  timelineRail: { width: 30, alignItems: 'center' },
  timelineDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: visualColors.cB9B5AA, backgroundColor: visualColors.cFFFFFF, alignItems: 'center', justifyContent: 'center' },
  timelineDotActive: { backgroundColor: CARE.accent, borderColor: CARE.accent },
  timelineLine: { width: 1, flex: 1, minHeight: 36, backgroundColor: visualColors.cD8D4CA },
  timelineCopy: { flex: 1, paddingLeft: 10, paddingBottom: 10 },
  timelineTitle: { color: CARE.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  done: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  doneText: { color: CARE.text, fontSize: 15, fontWeight: '700' },
}));
