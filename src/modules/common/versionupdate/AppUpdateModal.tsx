import React from "react";
import {
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useAppTheme } from "../../../theme/ThemeContext";

type Props = {
  visible: boolean;
  forceUpdate: boolean;
  maintenance: boolean;
  updateUrl: string;
  onLater: () => void;
};

type State = "maintenance" | "force" | "optional";

const COPY: Record<State, { icon: string; title: string; body: string; cta: string }> = {
  maintenance: {
    icon: "wrench-outline",
    title: "We'll be right back",
    body: "We're making a few improvements. Please check again in a few minutes.",
    cta: "Check again",
  },
  force: {
    icon: "shield-alert-outline",
    title: "Update required",
    body: "This version is no longer supported. Please update to keep using the app.",
    cta: "Update now",
  },
  optional: {
    icon: "arrow-up-circle-outline",
    title: "Update available",
    body: `A new version is ready on ${Platform.OS === "android" ? "Google Play" : "the App Store"} with improvements and fixes.`,
    cta: "Update now",
  },
};

/** Minimal update / maintenance screen: icon, one message, one action. Follows the app's black and white theme. */
export function AppUpdateModal({ visible, forceUpdate, maintenance, updateUrl, onLater }: Props) {
  const { isDark } = useAppTheme();
  if (!visible) return null;

  const state: State = maintenance ? "maintenance" : forceUpdate ? "force" : "optional";
  const copy = COPY[state];
  const colors = {
    background: isDark ? "#000000" : "#FFFFFF",
    ring: isDark ? "#1C1C1E" : "#F3F4F6",
    text: isDark ? "#FFFFFF" : "#111111",
    muted: isDark ? "#A1A1AA" : "#6B7280",
    button: isDark ? "#FFFFFF" : "#111111",
    buttonText: isDark ? "#000000" : "#FFFFFF",
  };

  const primaryAction = maintenance ? onLater : () => Linking.openURL(updateUrl);

  return (
    <Modal
      visible
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => { if (!maintenance && !forceUpdate) onLater(); }}
    >
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={styles.content}>
          <View style={[styles.iconRing, { backgroundColor: colors.ring }]}>
            <MaterialCommunityIcons name={copy.icon} size={30} color={colors.text} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{copy.title}</Text>
          <Text style={[styles.body, { color: colors.muted }]}>{copy.body}</Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={primaryAction}
            accessibilityRole="button"
            style={[styles.button, { backgroundColor: colors.button }]}
          >
            <Text style={[styles.buttonText, { color: colors.buttonText }]}>{copy.cta}</Text>
          </TouchableOpacity>

          {state === "optional" ? (
            <TouchableOpacity onPress={onLater} accessibilityRole="button" hitSlop={10} style={styles.later}>
              <Text style={[styles.laterText, { color: colors.muted }]}>Maybe later</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  iconRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  title: { fontSize: 22, fontFamily: "Manrope", fontWeight: "800", textAlign: "center", letterSpacing: -0.3 },
  body: { maxWidth: 300, fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 8, marginBottom: 28 },
  button: {
    minWidth: 200,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  buttonText: { fontSize: 15, fontWeight: "700" },
  later: { marginTop: 16, paddingVertical: 6 },
  laterText: { fontSize: 14, fontWeight: "600" },
});
