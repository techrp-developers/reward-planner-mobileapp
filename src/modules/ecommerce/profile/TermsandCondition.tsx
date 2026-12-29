import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AddressHeader from '../components/ItemCardAddress/AddressHeader';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useBottomTabsInset } from "../../../bottombar/BottomTabsInsetContext";
import { useAppTheme } from "../../../theme/ThemeContext";

import {
  fetchTermsStatus,
  fetchTermsList,
  updateTermsAcceptance,
  type TermItem,
} from "../api/TermsConditionAPI";
import { useAlert } from "../components/alerts";

// ─────────────────────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────────────────────

const T = {
  primary: '#292929', accent: '#292929', surface: '#FFFFFF',
  surfaceBd: '#E5E5E5', textMuted: '#707070',
};

// ─────────────────────────────────────────────────────────────
// TERM CARD
// ─────────────────────────────────────────────────────────────

type TermCardProps = {
  title: string;
  content: string;
  iconText: string;
  isDark: boolean;
};

const TermCard = ({ title, content, iconText, isDark }: TermCardProps) => (
  <View style={[styles.card, isDark && darkStyles.card]}>
    <View style={styles.cardHeader}>
      <View style={styles.iconCircle}>
        <Text style={styles.iconText}>{iconText}</Text>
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

const TermsAndConditionsScreen = () => {
  const { t: translateUi } = useTranslation('common');
  const alert = useAlert();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const bottomTabsInset = useBottomTabsInset();
  const { isDark, theme } = useAppTheme();

  // Whether the user has already accepted (from API)
  const [alreadyAccepted, setAlreadyAccepted] = useState(false);

  // Checkbox state — only relevant before acceptance
  const [checked, setChecked] = useState(false);

  // Loading = initial page load; saving = acceptance POST in-flight
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Dynamic terms from API
  const [termsList, setTermsList] = useState<TermItem[]>([]);

  // Guard against setState after unmount
  const mountedRef = useRef(true);

  // ─────────────────────────────────────────────────────────
  // SINGLE EFFECT — fetch status + terms list in parallel
  // ─────────────────────────────────────────────────────────

  useEffect(() => {
    mountedRef.current = true;

    const loadData = async () => {
      try {
        const [statusRes, termsRes] = await Promise.all([
          fetchTermsStatus(),
          fetchTermsList(),
        ]);

        if (!mountedRef.current) return;

        setAlreadyAccepted(!!statusRes.terms_accepted);
        setTermsList(termsRes?.data ?? []);
      } catch (error) {
        console.warn("[Terms] initial load failed", error);

        if (mountedRef.current) {
          alert.error("Error", "Failed to load Terms & Conditions.");
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mountedRef.current = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─────────────────────────────────────────────────────────
  // ACCEPT HANDLER
  // ─────────────────────────────────────────────────────────

  const handleAccept = async () => {
    if (!checked || saving) return;

    setSaving(true);
    try {
      await updateTermsAcceptance({ accepted: true });

      // Immediately hide the agreement section — no refresh needed
      setAlreadyAccepted(true);

      alert.success(
        "Accepted",
        "Terms & Conditions accepted successfully.",
      );
    } catch {
      alert.error(
        "Update Failed",
        "Could not save your preference. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────

  return (
    <View style={[styles.root, isDark && darkStyles.root]}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={isDark ? "#202020" : "#F1F1F1"}
      />

      <View style={styles.container}>
          <AddressHeader title={translateUi('common:terms')} onBack={() => navigation.goBack()} />
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.text} />
              <Text style={[styles.loadingText, isDark && darkStyles.mutedText]}>Loading…</Text>
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.scrollContent,
                { paddingBottom: Math.max(insets.bottom, bottomTabsInset) + 24 },
              ]}
            >
              {/* INTRO */}
              <View style={styles.introBox}>
                <Text style={[styles.introText, isDark && darkStyles.mutedText]}>
                  By accessing our services, you agree to be bound by these
                  terms. Please read them carefully to understand your rights
                  and obligations.
                </Text>
              </View>

              {/* DYNAMIC TERM CARDS */}
              {termsList.map(item => (
                <TermCard
                  key={item.id}
                  iconText={item.term_no}
                  title={item.title}
                  content={item.content}
                  isDark={isDark}
                />
              ))}

              {/* ── ALREADY ACCEPTED ─────────────────────── */}
              {alreadyAccepted ? (
                <View style={[styles.acceptedPill, isDark && darkStyles.acceptedPill]}>
                  <View style={styles.acceptedPillIcon}>
                    <MaterialCommunityIcons name="check" size={17} color="#FFFFFF" />
                  </View>

                  <Text style={[styles.acceptedPillText, isDark && darkStyles.acceptedPillText]}>
                    Terms & Conditions Accepted
                  </Text>
                </View>
              ) : (
                /* ── AGREEMENT (shown only when NOT yet accepted) ── */
                <View style={styles.agreementSection}>

                  {/* CHECKBOX ROW */}
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked, disabled: saving }}
                    style={styles.checkboxRow}
                    activeOpacity={0.8}
                    disabled={saving}
                    onPress={() => setChecked(v => !v)}
                  >
                    <View style={[
                      styles.checkbox,
                      isDark && darkStyles.checkbox,
                      checked && styles.checkboxChecked,
                    ]}>
                      {checked && (
                        <MaterialCommunityIcons name="check" size={17} color="#FFFFFF" />
                      )}
                    </View>
                    <Text style={[styles.checkboxText, isDark && darkStyles.bodyText]}>
                      I have read and agree to the{" "}
                      <Text style={[styles.checkboxBold, isDark && darkStyles.primaryText]}>{translateUi('common:terms')}</Text>
                    </Text>
                  </TouchableOpacity>

                  {/* FOOTER NOTE */}
                  <Text style={[styles.footerNote, isDark && darkStyles.mutedText]}>
                    By continuing, you confirm that you understand and accept
                    our policies, terms of use, and privacy guidelines.
                  </Text>

                  {/* PRIMARY CTA — disabled until checkbox ticked */}
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !checked || saving, busy: saving }}
                    disabled={!checked || saving}
                    activeOpacity={0.85}
                    onPress={handleAccept}
                    style={!checked || saving ? styles.buttonDisabled : undefined}
                  >
                    <View style={[styles.acceptButton, { backgroundColor: isDark ? '#FFFFFF' : '#292929' }]}>
                      {saving ? (
                        <ActivityIndicator color={isDark ? "#292929" : "#FFFFFF"} size="small" />
                      ) : (
                        <Text style={[styles.acceptButtonText, { color: isDark ? "#292929" : "#FFFFFF" }]}>
                          I Understand & Agree
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              )}

            </ScrollView>
          )}
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F5F5F5" },
  container: { flex: 1 },

  // ── Loading placeholder ───────────────────────────────────

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: T.textMuted,
    fontWeight: "600",
  },

  // ── Scroll content ────────────────────────────────────────

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },

  introBox: {
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  introText: {
    fontSize: 13,
    color: "#707070",
    lineHeight: 20,
    fontWeight: "500",
  },

  // ── Term card ─────────────────────────────────────────────

  card: {
    backgroundColor: T.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: T.surfaceBd,
    shadowColor: T.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0,
    shadowRadius: 14,
    elevation: 0,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  iconCircle: {
    backgroundColor: T.accent,
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  iconText: {
    color: "#FFF",
    fontSize: 12,
    fontWeight: "900",
  },
  sectionTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: T.primary,
  },
  sectionContent: {
    fontSize: 13,
    color: "#555",
    lineHeight: 22,
  },

  // ── Already-accepted card ─────────────────────────────────

  acceptedPill: {
    marginTop: 22,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    alignSelf: "center",

    backgroundColor: "#FFFFFF",

    borderWidth: 1,
    borderColor: "#DDDDDD",

    borderRadius: 999,

    paddingVertical: 12,
    paddingHorizontal: 18,

    shadowColor: "#292929",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0,
    shadowRadius: 10,

    elevation: 2,
  },

  acceptedPillIcon: {
    width: 28,
    height: 28,

    borderRadius: 14,

    backgroundColor: "#292929",

    justifyContent: "center",
    alignItems: "center",

    marginRight: 10,
  },

  acceptedPillText: {
    color: "#292929",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  // ── Agreement section ─────────────────────────────────────

  agreementSection: {
    marginTop: 20,
    gap: 16,
  },

  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: T.accent,
    backgroundColor: "#FFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: T.accent,
  },
  checkboxText: {
    flex: 1,
    fontSize: 14,
    color: "#555",
    lineHeight: 22,
  },
  checkboxBold: {
    color: T.primary,
    fontWeight: "700",
  },

  footerNote: {
    fontSize: 12,
    color: "#666",
    lineHeight: 18,
  },

  // ── Accept button ─────────────────────────────────────────

  acceptButton: {
    width: "100%",
    minHeight: 50,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  acceptButtonText: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 0.3,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
});

const darkStyles = StyleSheet.create({
  root: { backgroundColor: "#09090B" },
  card: {
    backgroundColor: "#18181B",
    borderColor: "rgba(255,255,255,0.20)",
    shadowColor: "#000000",
  },
  primaryText: { color: "#FFFFFF" },
  bodyText: { color: "#E4E4E7" },
  mutedText: { color: "#A1A1AA" },
  acceptedPill: {
    backgroundColor: "#242424",
    borderColor: "#444444",
  },
  acceptedPillText: { color: "#FFFFFF" },
  checkbox: { backgroundColor: "#18181B", borderColor: "#B0B0B0" },
});

export default TermsAndConditionsScreen;
