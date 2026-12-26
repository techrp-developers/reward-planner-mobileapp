import React, { useCallback, useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../../theme/ThemeContext';
import { fs, rs } from '../../../utils/responsive';

if (
  Platform.OS === 'android' &&
  typeof UIManager.setLayoutAnimationEnabledExperimental === 'function'
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export const APP_FAQS: readonly FAQItem[] = [
  {
    id: 'explore-services',
    question: 'How do I explore app services?',
    answer:
      'Slide the Slide to Explore bar at the bottom of the Dashboard to the right to browse Products, Services, Essentials, Wellness, Health, Bills, Bus Booking, and Travel.',
  },
  {
    id: 'steps-and-points',
    question:
      'How are my daily steps synced and where can I track my Reward Points?',
    answer:
      'Steps, calories, and active minutes sync from your device tracker (such as Health Connect on Android) to the Home dial and activity cards—pull down to refresh or tap the dial to open Step Tracker. Tap the Points pill at the top of Home anytime to view Wallet History.',
  },
  {
    id: 'services-booking-cancel',
    question:
      'How do I book a service or package bundle, and how can I cancel a booking?',
    answer:
      'Open Explore → Services, choose a service or package bundle (such as Tax Filing, Govt Doc, Insurance, or a service bundle pack), add it to your cart or submit a bundle enquiry, select your address, and complete checkout. To track progress or request a cancellation, open the booking under My Orders.',
  },
  {
    id: 'services-documents',
    question:
      'When do I need to upload documents for a service, and where do I submit them?',
    answer:
      'Verification-based services—like Government Documents, Tax Filing, or certain service requests—show the required document slots in Document Upload during or right after checkout so your request can be processed smoothly.',
  },
  {
    id: 'services-financial',
    question:
      'What financial tools are inside Services, and is KYC needed for Mutual Funds?',
    answer:
      'Inside Services, you can use Mutual Fund Calculators (SIP, Lumpsum, Retirement, Step-Up, and Goal SIP), explore Insurance plans (Health, Super Top-Up, Personal Accident), and browse Mutual Fund schemes. Before placing an investment order, complete the quick KYC, account details, and bank/FATCA setup inside the Mutual Fund Invest section.',
  },
  {
    id: 'health-labs',
    question: 'Where do I access Health, Labs, Consultancy, and Gym?',
    answer:
      'Tap the Heart Beat card on the Dashboard or open Explore → Health to access Labs, Consultancy, Gym, and Wellness services.',
  },
  {
    id: 'orders-address-payment',
    question:
      'How do I track orders and bookings, update addresses, or get payment help?',
    answer:
      'View active and past bookings in My Orders (or order/booking history inside Services, Bills, and Bus), manage delivery locations under Profile → My Address, and report payment or order issues through Profile → Help & Support.',
  },
  {
    id: 'status-chat-games',
    question: 'How do Workplace Status, Team Chat, and Games work?',
    answer:
      'Tap My status to share photo, video, or text updates with audience controls (My company, All except selected companies, or Selected people only), tap the bottom-left Chat icon for messages, and tap or swipe the right-edge tab for Games.',
  },
  {
    id: 'profile-preferences-account',
    question:
      'How do I update profile details, change Language or Dark Mode, or recover my account?',
    answer:
      'Edit your phone number and profile photo inside Profile Details (organization details like name and email are company-managed), toggle Dark Mode or switch Language directly in Profile, and log back in within the 30-day recovery period to restore an account scheduled for deletion.',
  },
];

function FAQScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { isDark, theme } = useAppTheme();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleToggle = useCallback((id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const handleOpenSupport = useCallback(() => {
    navigation.navigate('HelpForm', { context: 'dashboard' });
  }, [navigation]);

  const topPadding = Math.max(insets.top, 12);
  const footerBottomPadding = Math.max(insets.bottom, 12) + rs(14);

  const palette = isDark
    ? {
        bg: theme.background,
        cardBg: '#1C1C20',
        cardBorder: 'rgba(255,255,255,0.08)',
        cardActiveBorder: 'rgba(167,139,250,0.48)',
        badgeBg: '#27272F',
        badgeActiveBg: '#312E81',
        divider: 'rgba(255,255,255,0.10)',
        titleRed: '#F87171',
        busColor: '#F87171',
        productsColor: '#FACC15',
        servicesColor: '#60A5FA',
        wellnessColor: '#4ADE80',
        healthColor: '#38BDF8',
        question: '#FAFAFA',
        answer: '#B4B4BE',
        muted: '#A1A1AA',
        icon: '#E4E4E7',
        activeIcon: '#A78BFA',
        supportBtnBg: '#6D28D9',
      }
    : {
        bg: theme.background,
        cardBg: '#FFFFFF',
        cardBorder: 'rgba(15,23,42,0.06)',
        cardActiveBorder: 'rgba(109,40,217,0.32)',
        badgeBg: '#F4F4F5',
        badgeActiveBg: '#EDE9FE',
        divider: 'rgba(15,23,42,0.09)',
        titleRed: '#DC2626',
        busColor: '#DC2626',
        productsColor: '#CA8A04',
        servicesColor: '#2563EB',
        wellnessColor: '#16A34A',
        healthColor: '#0284C7',
        question: '#111111',
        answer: '#52525B',
        muted: '#666666',
        icon: '#18181B',
        activeIcon: '#6D28D9',
        supportBtnBg: '#171717',
      };

  const renderModuleColoredText = useCallback(
    (text: string, isAnswer = false) => {
      const baseStyle = isAnswer
        ? [styles.answerText, { color: palette.answer }]
        : [styles.questionText, { color: palette.question }];

      const colorByModule: Record<string, string> = {
        'Bus Booking': palette.busColor,
        Bus: palette.busColor,
        Products: palette.productsColor,
        Services: palette.servicesColor,
        Wellness: palette.wellnessColor,
        Health: palette.healthColor,
        Labs: palette.healthColor,
        Lab: palette.healthColor,
        Consultancy: palette.healthColor,
        Gym: palette.healthColor,
      };

      const parts = text.split(
        /(Bus Booking|Bus|Products|Services|Wellness|Health(?! Connect)|Labs|Lab|Consultancy|Gym)/g,
      );
      return (
        <Text style={baseStyle}>
          {parts.map((part, idx) => {
            const moduleColor = colorByModule[part];
            if (!moduleColor) {
              return part;
            }
            return (
              <Text
                key={`${idx}-${part}`}
                style={[styles.moduleHighlight, { color: moduleColor }]}
              >
                {part}
              </Text>
            );
          })}
        </Text>
      );
    },
    [
      palette.answer,
      palette.busColor,
      palette.healthColor,
      palette.productsColor,
      palette.question,
      palette.servicesColor,
      palette.wellnessColor,
    ],
  );

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={palette.bg}
      />

      {/* Header matching ProfileScreen typography & layout */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color={theme.text}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: palette.titleRed }]}>FAQs</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.listWrap}>
          {APP_FAQS.map((item, idx) => {
            const expanded = expandedId === item.id;
            const isLast = idx === APP_FAQS.length - 1;

            return (
              <View
                key={item.id}
                style={[
                  styles.faqRowWrap,
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: palette.divider,
                  },
                ]}
              >
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => handleToggle(item.id)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={item.question}
                  style={styles.questionRow}
                >
                  <View
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor: expanded
                          ? palette.badgeActiveBg
                          : palette.badgeBg,
                        borderColor: expanded
                          ? palette.cardActiveBorder
                          : palette.divider,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={expanded ? 'minus' : 'plus'}
                      size={rs(15)}
                      color={expanded ? palette.activeIcon : palette.icon}
                    />
                  </View>

                  {renderModuleColoredText(item.question)}
                </TouchableOpacity>

                {expanded && (
                  <View style={styles.answerWrap}>
                    {renderModuleColoredText(item.answer, true)}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View
        style={[
          styles.stickyFooterWrap,
          {
            backgroundColor: palette.bg,
            borderTopColor: palette.divider,
            paddingBottom: footerBottomPadding,
          },
        ]}
      >
        <View
          style={[
            styles.supportCard,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.cardBorder,
            },
          ]}
        >
          <View style={styles.supportTextCol}>
            <Text style={[styles.supportTitle, { color: palette.question }]}>
              Still have a question?
            </Text>
            <Text style={[styles.supportSub, { color: palette.muted }]}>
              Reach out to our support team anytime.
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.86}
            onPress={handleOpenSupport}
            accessibilityRole="button"
            accessibilityLabel="Contact support"
            style={[
              styles.supportBtn,
              { backgroundColor: palette.supportBtnBg },
            ]}
          >
            <Text style={styles.supportBtnText}>Support</Text>
            <MaterialCommunityIcons
              name="arrow-right"
              size={rs(13)}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default FAQScreen;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: rs(14),
  },
  listWrap: {
    marginTop: rs(2),
  },
  faqRowWrap: {
    paddingVertical: rs(13),
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rs(10),
  },
  toggleBtn: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(7),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  questionText: {
    flex: 1,
    minWidth: 0,
    fontSize: fs(12.6),
    lineHeight: fs(18),
    fontWeight: '600',
    letterSpacing: 0,
  },
  answerWrap: {
    paddingTop: rs(7),
    paddingLeft: rs(34),
  },
  answerText: {
    fontSize: fs(11.8),
    lineHeight: fs(17),
    fontWeight: '400',
    letterSpacing: 0,
  },
  moduleHighlight: {
    fontWeight: '700',
  },
  stickyFooterWrap: {
    paddingHorizontal: 16,
    paddingTop: rs(10),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  supportCard: {
    borderRadius: rs(16),
    borderWidth: 1,
    paddingHorizontal: rs(14),
    paddingVertical: rs(12),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: rs(12),
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  supportTextCol: {
    flex: 1,
    minWidth: 0,
  },
  supportTitle: {
    fontSize: fs(12.8),
    fontWeight: '700',
    letterSpacing: 0,
  },
  supportSub: {
    fontSize: fs(11.2),
    fontWeight: '500',
    marginTop: 1,
    letterSpacing: 0,
  },
  supportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
    paddingHorizontal: rs(12),
    paddingVertical: rs(7),
    borderRadius: 999,
  },
  supportBtnText: {
    color: '#FFFFFF',
    fontSize: fs(11.5),
    fontWeight: '700',
    letterSpacing: 0,
  },
});
