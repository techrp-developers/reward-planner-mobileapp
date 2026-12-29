import React from "react";
import { View, StatusBar, TouchableOpacity, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { useServicesTheme } from "../../utils/useServicesTheme";

type Props = {
  title: string;
  subtitle: string;
  step: number;
  steps: string[];
  stepLoading: boolean;
  onBack: () => void;
  children: React.ReactNode;
};

export default function InsuranceLayout({ title, subtitle, step, steps, stepLoading, onBack, children }: Props) {
  const servicesTheme = useServicesTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { backgroundColor: servicesTheme.colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: servicesTheme.colors.surface, borderBottomColor: servicesTheme.colors.divider }]}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={servicesTheme.colors.text} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={[styles.headerTitle, { color: servicesTheme.colors.textStrong }]}>{title}</Text>
          <Text style={[styles.headerSubtitle, { color: servicesTheme.colors.muted }]}>
            {subtitle}
          </Text>
        </View>
      </View>

      <StatusBar barStyle={servicesTheme.isDark ? "light-content" : "dark-content"} backgroundColor={servicesTheme.colors.surface} />

      <View style={[styles.formGradient, { backgroundColor: servicesTheme.colors.background }]}>
        <View style={[styles.progress, { backgroundColor: servicesTheme.colors.surface }]}>
          {steps.map((label, index) => (
            <View key={label} style={styles.stage} accessible accessibilityState={{ selected: index === step }}>
              <Text style={[styles.stageLabel, { color: index === step ? servicesTheme.colors.accent : servicesTheme.colors.muted }]}>
                {label}
              </Text>
              <View style={[styles.track, { backgroundColor: index <= step ? servicesTheme.colors.accent : servicesTheme.colors.divider }]} />
            </View>
          ))}
        </View>

        {stepLoading && (
          <View style={[styles.loadingOverlay, { backgroundColor: servicesTheme.isDark ? "rgba(9,9,11,0.74)" : "rgba(255,255,255,0.7)" }]}>
            <ActivityIndicator size="large" color={servicesTheme.colors.primary} />
          </View>
        )}

        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  formGradient: { flex: 1 },
  progress: { flexDirection: "row", paddingHorizontal: 16, gap: 8, paddingVertical: 12 },
  stage: { flex: 1, gap: 8 },
  stageLabel: { fontWeight: "600", fontSize: 13, textAlign: "center" },
  track: { height: 3, borderRadius: 2 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 99,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  headerText: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#1A1A1A" },
  headerSubtitle: { fontSize: 13, color: "#666", marginTop: 2 },
});
