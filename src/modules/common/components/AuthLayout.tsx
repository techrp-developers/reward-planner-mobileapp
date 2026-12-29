import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator, Image, Keyboard, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Text, TouchableOpacity, useWindowDimensions, View,
} from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import LinearGradient from "react-native-linear-gradient";
import Logo from "../../../assets/menu/logo.png";
import { useAppTheme } from "../../../theme/ThemeContext";
import { AuthEntrance, AuthPressable, useAuthReducedMotion } from "./AuthMotion";

export function AuthLayout({ children, onBack, welcome = false }: {
  children: React.ReactNode;
  onBack?: () => void;
  welcome?: boolean;
}) {
  const { isDark, theme } = useAppTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useAuthReducedMotion();
  const animateWelcome = welcome && fontScale <= 1.3;
  const logoSize = welcome ? (height < 740 ? 84 : 104) : Math.min(width * 0.26, 96);
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    if (welcome) return;
    // Keep the input and its button visible above the keyboard.
    const listener = Keyboard.addListener("keyboardDidShow", () => scroll.current?.scrollToEnd({ animated: true }));
    return () => listener.remove();
  }, [welcome]);
  const sheetColor = isDark ? theme.background : "#F0F0F0";
  return (
    <View style={[styles.screen, { backgroundColor: "#000000", paddingTop: insets.top }]}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView ref={scroll} key={welcome ? `welcome-${fontScale}` : "auth"}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
          <View style={[styles.header, welcome && styles.welcomeHeader]}>
            {!welcome && <View style={styles.backRow}>
              {onBack && <TouchableOpacity onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
                <Text style={styles.backText}>‹ Back</Text>
              </TouchableOpacity>}
            </View>}
            <AuthEntrance enabled={animateWelcome} reducedMotion={reducedMotion} delay={0}>
              <View style={styles.brandRow}>
                <View style={styles.brandText}>
                  <Text style={styles.brandTitle}>Reward</Text>
                  <Text style={styles.brandSub}>Planners</Text>
                  <Text style={styles.tagline}>{welcome ? "Because You Matter" : "Employee Benefits Platform"}</Text>
                </View>
                <View style={[styles.logoBadge, { width: logoSize + 22, height: logoSize + 22, borderRadius: (logoSize + 22) / 2 }]}>
                  <Image source={Logo} style={{ width: logoSize, height: logoSize }} resizeMode="contain" accessibilityLabel="Reward Planners" />
                </View>
              </View>
            </AuthEntrance>
          </View>
          <AuthEntrance enabled={animateWelcome} reducedMotion={reducedMotion} delay={140} style={styles.sheetEntrance}>
            <View style={[styles.sheet, { backgroundColor: sheetColor, paddingBottom: insets.bottom + 24 }]}>
              {children}
              {!welcome && <Text style={[styles.footer, { color: theme.secondaryText }]}>Your benefits. One simple sign-in.</Text>}
            </View>
          </AuthEntrance>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

export function AuthButton({ title, onPress, busy = false, disabled = false, animatePress = false, icon }: {
  title: string;
  icon?: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  animatePress?: boolean;
}) {
  const { isDark } = useAppTheme();
  const isDisabled = disabled || busy;
  const Button = animatePress ? AuthPressable : TouchableOpacity;
  const fg = isDark ? "#000000" : "#FFFFFF";
  return (
    <Button onPress={onPress} disabled={isDisabled} activeOpacity={0.85}
      accessibilityRole="button" accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy }} style={{ opacity: disabled ? 0.5 : 1 }}>
      <View style={[styles.button, { backgroundColor: isDark ? "#FFFFFF" : "#000000" }]}>
        {busy ? <ActivityIndicator color={fg} /> : icon ? <MaterialCommunityIcons name={icon} size={21} color={fg} /> : null}
        <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
      </View>
    </Button>
  );
}

export const authStyles = StyleSheet.create({
  title: { fontSize: 25, fontWeight: "700", lineHeight: 33, marginBottom: 10 },
  description: { fontSize: 15, lineHeight: 23, marginBottom: 24 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 10 },
  error: { color: "#C62842", fontSize: 14, lineHeight: 21, marginBottom: 16 },
  link: { fontSize: 15, fontWeight: "600", textAlign: "center", paddingVertical: 14 },
});

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center" },
  header: { paddingHorizontal: 24, paddingBottom: 44 },
  welcomeHeader: { paddingTop: 28, paddingBottom: 52 },
  backRow: { height: 48, justifyContent: "center" },
  back: { alignSelf: "flex-start", minHeight: 48, minWidth: 48, justifyContent: "center", paddingHorizontal: 4 },
  backText: { color: "#FFFFFF", fontSize: 16 },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandText: { flex: 1, paddingRight: 12 },
  brandTitle: { color: "#FFFFFF", fontSize: 34, fontWeight: "700", letterSpacing: 0.3 },
  brandSub: { color: "#FFFFFF", fontSize: 22, fontWeight: "500", marginTop: 2 },
  tagline: { color: "#A8A8A8", fontSize: 12.5, letterSpacing: 1, marginTop: 10 },
  logoBadge: { backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", elevation: 8, shadowColor: "#FFFFFF", shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  sheetEntrance: { flexGrow: 1 },
  sheet: { flexGrow: 1, borderTopLeftRadius: 44, borderTopRightRadius: 0, borderTopWidth: 0, paddingHorizontal: 24, paddingTop: 36 },
  footer: { fontSize: 12, textAlign: "center", marginTop: 28 },
  button: { minHeight: 54, borderRadius: 27, flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  buttonText: { flexShrink: 1, fontSize: 16, fontWeight: "600", textAlign: "center", paddingHorizontal: 16, paddingVertical: 14, letterSpacing: 0.3 },
});
