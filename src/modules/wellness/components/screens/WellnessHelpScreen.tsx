import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useWellnessTheme } from '../../constants/wellnessTheme';
import {
  EMERGENCY_CALL_NUMBER,
  SUPPORT_HELPLINES,
  TELE_MANAS_NUMBER,
} from '../../constants/wellnessData';
import { useWellness } from '../../context/WellnessContext';
import type { WellnessStackParamList, WellnessTabKey } from '../../navigation/types';
import {
  WELLNESS_TAB_BAR_HEIGHT,
  WellnessBottomTabs,
} from '../WellnessBottomTabs';
import { WellnessScreenBackground } from '../WellnessScreenBackground';
import { ComplaintModal } from '../WellnessModals';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

type Props = NativeStackScreenProps<WellnessStackParamList, 'WellnessHelp'>;

export default function WellnessHelpScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const w = useWellnessTheme();
  const { bookings, complaints, helplines, submitComplaint } = useWellness();
  const [complaintModalVisible, setComplaintModalVisible] = useState(false);

  const emergencyLine = helplines.find(h => h.kind === 'emergency');
  const primaryLine = helplines.find(h => h.kind === 'primary');
  const partnerLines = helplines.filter(
    h => !h.kind || h.kind === 'partner',
  );
  const displayPartnerLines =
    partnerLines.length > 0 ? partnerLines : SUPPORT_HELPLINES;

  const dialHelpline = useCallback((label: string, phone: string) => {
    const dialable = phone.replace(/[^+\d]/g, '');
    Linking.openURL(`tel:${dialable}`).catch(() => {
      Alert.alert(label, `Please dial ${phone} directly from your phone.`);
    });
  }, []);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('WellnessHome');
  }, [navigation]);

  const handleTabPress = useCallback(
    (tab: WellnessTabKey) => {
      if (tab === 'Help') return;
      if (tab === 'Home') navigation.navigate('WellnessHome');
      if (tab === 'Explore') navigation.navigate('WellnessExplore');
      if (tab === 'Sessions') navigation.navigate('MySessions');
    },
    [navigation],
  );

  const handleGoToDashboard = useCallback(() => {
    const parent = navigation.getParent() as any;
    parent?.navigate?.('Dashboard');
  }, [navigation]);

  return (
    <View style={[styles.flex, { backgroundColor: w.surface }]}>
      <WellnessScreenBackground />
      <SafeAreaView style={styles.flex} edges={['top']}>
        <StatusBar
          barStyle={w.isDark ? 'light-content' : 'dark-content'}
          backgroundColor={w.bg}
        />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom:
                WELLNESS_TAB_BAR_HEIGHT + Math.max(insets.bottom, 8) + rs(18),
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
        <View style={styles.headerRow}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={hitSlop(10)}
            onPress={handleBack}
            style={[
              styles.backBtn,
              { backgroundColor: w.surface, borderColor: w.cardBorder },
            ]}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={rs(22)}
              color={w.text}
            />
          </TouchableOpacity>
          <Text style={[styles.screenTitle, { color: w.text }]}>Help</Text>
        </View>

        {/* Crisis / Emergency Card */}
        <View
          style={[
            styles.emergencyCard,
            { backgroundColor: w.surface, borderColor: w.navyEmergency },
          ]}
        >
          <Text style={[styles.cardHeading, { color: w.text }]}>
            Need help right now?
          </Text>
          <Text style={[styles.emergencyCopy, { color: w.textSecondary }]}>
            Counselling on this app is not an emergency or crisis service. If you or someone
            else is in danger, reach out now.
          </Text>

          <TouchableOpacity
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Emergency Call 112"
            onPress={() =>
              dialHelpline(
                emergencyLine?.label || 'Emergency',
                emergencyLine?.phoneDial || EMERGENCY_CALL_NUMBER,
              )
            }
            style={[styles.helplineBtn, { backgroundColor: w.navyEmergency }]}
          >
            <Text style={styles.helplineLeftText}>
              {emergencyLine?.label || 'Emergency'}
            </Text>
            <Text style={styles.helplineRightText}>
              {emergencyLine?.phone || 'Call 112'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Tele-MANAS mental health line 14416"
            onPress={() =>
              dialHelpline(
                primaryLine?.label || 'Tele-MANAS mental health line',
                primaryLine?.phoneDial || TELE_MANAS_NUMBER,
              )
            }
            style={[
              styles.helplineBtn,
              { backgroundColor: w.primary },
            ]}
          >
            <Text style={[styles.helplineLeftText, { color: w.primaryText }]}>
              {primaryLine?.label || 'Tele-MANAS mental health line'}
            </Text>
            <Text style={[styles.helplineRightText, { color: w.primaryText }]}>
              {primaryLine?.phone || '14416'}
            </Text>
          </TouchableOpacity>

          {displayPartnerLines.map((line, idx) => {
            const isLast = idx === displayPartnerLines.length - 1;
            return (
              <TouchableOpacity
                key={line.id}
                activeOpacity={0.86}
                accessibilityRole="button"
                accessibilityLabel={`${line.label} ${line.phone}`}
                onPress={() =>
                  dialHelpline(line.label, line.phoneDial || line.phone)
                }
                style={[
                  styles.partnerHelplineBtn,
                  isLast && styles.helplineBtnLast,
                  { backgroundColor: w.surface, borderColor: w.border },
                ]}
              >
                <View style={styles.partnerHelplineTextCol}>
                  <Text style={[styles.partnerHelplineName, { color: w.text }]}>
                    {line.label}
                  </Text>
                  <Text
                    style={[
                      styles.partnerHelplineSub,
                      { color: w.textSecondary },
                    ]}
                  >
                    {line.subtitle}
                  </Text>
                </View>
                <View style={styles.partnerPhoneWrap}>
                  <MaterialCommunityIcons
                    name="phone-outline"
                    size={rs(15)}
                    color={w.text}
                  />
                  <Text
                    style={[styles.partnerPhoneText, { color: w.text }]}
                  >
                    {line.phone}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* How it works */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: w.text }]}>
            How it works
          </Text>

          <View
            style={[
              styles.howItWorksCard,
              { backgroundColor: w.surface, borderColor: w.cardBorder },
            ]}
          >
            <Text style={[styles.howParagraph, { color: w.textSecondary }]}>
              <Text style={[styles.howBold, { color: w.text }]}>
                Confidential.
              </Text>{' '}
              Your conversations stay between you and your counsellor. Your employer never
              sees them.
            </Text>

            <Text style={[styles.howParagraph, { color: w.textSecondary }]}>
              <Text style={[styles.howBold, { color: w.text }]}>
                Guidance, not decisions.
              </Text>{' '}
              Counsellors help you think things through. The choices stay yours.
            </Text>

            <Text
              style={[
                styles.howParagraph,
                styles.howParagraphLast,
                { color: w.textSecondary },
              ]}
            >
              <Text style={[styles.howBold, { color: w.text }]}>
                Your data.
              </Text>{' '}
              Pratyaya uses your details only to run your sessions, never for marketing.
            </Text>
          </View>
        </View>

        {/* Bookings & payments */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: w.text }]}>
            Bookings & payments
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('MySessions', { initialTab: 'Upcoming' })
            }
            style={[
              styles.actionRowCard,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <Text style={[styles.actionRowText, { color: w.text }]}>
              Cancel or reschedule a session
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={rs(20)}
              color={w.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('MySessions', { initialTab: 'Refunds' })
            }
            style={[
              styles.actionRowCard,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <Text style={[styles.actionRowText, { color: w.text }]}>
              Track a refund
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={rs(20)}
              color={w.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            accessibilityRole="button"
            onPress={() => setComplaintModalVisible(true)}
            style={[
              styles.actionRowCard,
              { backgroundColor: w.surface, borderColor: w.border },
            ]}
          >
            <Text style={[styles.actionRowText, { color: w.text }]}>
              Raise a complaint about a session
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={rs(20)}
              color={w.textSecondary}
            />
          </TouchableOpacity>

          {complaints.length > 0 ? (
            <View
              style={[
                styles.complaintStatusCard,
                { backgroundColor: w.accentSand, borderColor: w.border },
              ]}
            >
              <Text style={[styles.complaintStatusText, { color: w.accentSandText }]}>
                Latest complaint logged: {complaints[0].id} ({complaints[0].category})
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <ComplaintModal
        visible={complaintModalVisible}
        bookings={bookings}
        onSubmit={submitComplaint}
        onClose={() => setComplaintModalVisible(false)}
      />

      <WellnessBottomTabs
        activeTab="Help"
        onSelectTab={handleTabPress}
        onCenterPress={handleGoToDashboard}
      />
    </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {
    paddingHorizontal: rs(18),
    paddingTop: rs(12),
    paddingBottom: rs(24),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    marginBottom: rs(16),
  },
  backBtn: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  screenTitle: {
    fontSize: fs(20),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  emergencyCard: {
    borderRadius: rs(20),
    borderWidth: 1.5,
    padding: rs(18),
    marginBottom: rs(24),
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  cardHeading: {
    fontSize: fs(16.5),
    fontWeight: '700',
    marginBottom: rs(8),
  },
  emergencyCopy: {
    fontSize: fs(13.5),
    lineHeight: rs(20),
    marginBottom: rs(14),
  },
  helplineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: rs(14),
    paddingHorizontal: rs(16),
    paddingVertical: rs(15),
    marginBottom: rs(10),
    gap: rs(8),
  },
  helplineBtnLast: {
    marginBottom: 0,
  },
  helplineLeftText: {
    color: '#FFFFFF',
    fontSize: fs(14.5),
    fontWeight: '700',
    flex: 1,
  },
  helplineRightText: {
    color: '#FFFFFF',
    fontSize: fs(14.5),
    fontWeight: '700',
  },
  partnerHelplineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: rs(14),
    borderWidth: 1,
    paddingHorizontal: rs(15),
    paddingVertical: rs(13),
    marginBottom: rs(10),
    gap: rs(10),
  },
  partnerHelplineTextCol: {
    flex: 1,
    gap: rs(2),
  },
  partnerHelplineName: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  partnerHelplineSub: {
    fontSize: fs(11.5),
  },
  partnerPhoneWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
  },
  partnerPhoneText: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  section: {
    marginBottom: rs(22),
  },
  sectionTitle: {
    fontSize: fs(17),
    fontWeight: '700',
    marginBottom: rs(12),
  },
  howItWorksCard: {
    borderRadius: rs(20),
    borderWidth: 1,
    padding: rs(18),
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  howParagraph: {
    fontSize: fs(13.5),
    lineHeight: rs(20),
    marginBottom: rs(14),
  },
  howParagraphLast: {
    marginBottom: 0,
  },
  howBold: {
    fontWeight: '700',
  },
  actionRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: rs(16),
    borderWidth: 1,
    paddingHorizontal: rs(16),
    paddingVertical: rs(16),
    marginBottom: rs(10),
    shadowColor: '#0A201A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  actionRowText: {
    fontSize: fs(14.5),
    fontWeight: '500',
    flex: 1,
  },
  complaintStatusCard: {
    borderRadius: rs(12),
    borderWidth: 1,
    padding: rs(12),
    marginTop: rs(2),
  },
  complaintStatusText: {
    fontSize: fs(12.5),
    fontWeight: '600',
  },
});
