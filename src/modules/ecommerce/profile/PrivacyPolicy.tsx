import React, {
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AddressHeader from '../components/ItemCardAddress/AddressHeader';

import { useBottomTabsInset } from "../../../bottombar/BottomTabsInsetContext";
import { useAppTheme } from "../../../theme/ThemeContext";

import {
  fetchPrivacyPolicy,
  PrivacyPolicyItem,
} from "../api/TermsConditionAPI";

import { useAlert } from "../components/alerts";

// ─────────────────────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// POLICY CARD
// ─────────────────────────────────────────────────────────────

type PolicyCardProps = {
  title: string;
  content: string;
  number: string;
  isDark: boolean;
};

const PolicyCard = ({
  title,
  content,
  number,
  isDark,
}: PolicyCardProps) => (
  <View style={[styles.card, isDark && darkStyles.card]}>
    <View style={styles.cardHeader}>
      <View style={styles.numberBadge}>
        <Text style={styles.numberText}>
          {number}
        </Text>
      </View>

      <Text style={[styles.sectionTitle, isDark && darkStyles.primaryText]}>
        {title}
      </Text>
    </View>

    <Text style={[styles.sectionContent, isDark && darkStyles.bodyText]}>
      {content}
    </Text>
  </View>
);

// ─────────────────────────────────────────────────────────────
// SCREEN
// ─────────────────────────────────────────────────────────────

const PrivacyPolicyScreen = () => {
  const alert = useAlert();
  const navigation = useNavigation();
  const { t } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const bottomTabsInset = useBottomTabsInset();
  const { isDark, theme } = useAppTheme();

  const [loading, setLoading] =
    useState(true);

  const [policyList, setPolicyList] =
    useState<PrivacyPolicyItem[]>(
      [],
    );

  // ───────────────────────────────────────────────────────────
  // FETCH POLICY
  // ───────────────────────────────────────────────────────────

  useEffect(() => {
    let mounted = true;

    const loadPolicy = async () => {
      try {
        setLoading(true);

        const response =
          await fetchPrivacyPolicy();

        if (!mounted) {
          return;
        }

        setPolicyList(
          response?.data || [],
        );
      } catch (error) {
        console.warn(
          "[Privacy] fetch failed",
          error,
        );

        if (mounted) {
          alert.error(
            "Error",
            "Failed to load Privacy Policy.",
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadPolicy();

    return () => {
      mounted = false;
    };
  }, [alert]);

  // ───────────────────────────────────────────────────────────
  // RENDER
  // ───────────────────────────────────────────────────────────

  return (
    <View style={[styles.root, isDark && darkStyles.root]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={isDark ? "#202020" : "#F1F1F1"}
      />

      <View style={styles.container}>
          <AddressHeader title={t('privacyPolicy')} onBack={() => navigation.goBack()} />
          <ScrollView
            showsVerticalScrollIndicator={
              false
            }
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingBottom:
                  Math.max(insets.bottom, bottomTabsInset) + 24,
              },
            ]}
          >
            {/* INTRO */}

            <View
              style={styles.introBox}
            >
              <Text
                style={[styles.introText, isDark && darkStyles.mutedText]}
              >
                Your privacy is our
                priority. This policy
                explains how we
                collect, use, and
                protect your personal
                information.
              </Text>
            </View>

            {/* LOADING */}

            {loading ? (
              <View
                style={
                  styles.loadingWrap
                }
              >
                <ActivityIndicator
                  size="large"
                  color={theme.text}
                />
              </View>
            ) : (
              <>
                {/* DYNAMIC POLICY CARDS */}

                {policyList.map(item => (
                  <PolicyCard
                    key={item.id}
                    number={
                      item.policy_no
                    }
                    title={item.title}
                    content={
                      item.content
                    }
                    isDark={isDark}
                  />
                ))}
              </>
            )}

          </ScrollView>
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F5F5' },
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20 },
  introBox: { marginBottom: 24, paddingHorizontal: 4 },
  introText: { fontSize: 13, color: '#707070', lineHeight: 20, fontWeight: '500' },
  loadingWrap: { marginTop: 50, alignItems: 'center' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: '#E5E5E5' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  numberBadge: { backgroundColor: '#292929', width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  numberText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  sectionTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: '#292929' },
  sectionContent: { fontSize: 13, color: '#555555', lineHeight: 22 },
});
const darkStyles = StyleSheet.create({
  root: { backgroundColor: '#09090B' },
  card: { backgroundColor: '#18181B', borderColor: 'rgba(255,255,255,0.20)' },
  primaryText: { color: '#FFFFFF' },
  bodyText: { color: '#E4E4E7' },
  mutedText: { color: '#A1A1AA' },
});
export default PrivacyPolicyScreen;
