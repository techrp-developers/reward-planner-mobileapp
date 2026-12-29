import { useTranslation } from 'react-i18next';
import type { TranslationKey } from '../../../i18n/resources';
import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useAppTheme } from "../../../theme/ThemeContext";
import {
  declinePermissionPrompt,
  requestNotificationPermission,
  type NotificationPermissionState,
} from "./pushPermission";


const BENEFITS: Array<{ icon: string; text: TranslationKey<'notifications'> }> = [
  { icon: "package-variant-closed", text: "orderBenefits" },
  { icon: "gift-outline", text: "rewardBenefits" },
  { icon: "message-text-outline", text: "messageBenefits" },
];

type Props = {
  visible: boolean;
  onDone: (state: NotificationPermissionState) => void;
};

// Our own explanation, shown once before the real Android permission dialog.
// It never imitates the system dialog: "Enable Notifications" hands over to
// Android, and offers stay off until the user opts in from Notification settings.
export function NotificationPermissionPrompt({ visible, onDone }: Props) {
  const { t: translateUi } = useTranslation('common');
  const { isDark } = useAppTheme();
  const colors = isDark ? dark : light;
  const [busy, setBusy] = useState(false);

  const finish = async (action: () => Promise<NotificationPermissionState>) => {
    if (busy) return;
    setBusy(true);
    let state: NotificationPermissionState = "denied";
    try {
      state = await action();
    } finally {
      setBusy(false);
      onDone(state);
    }
  };

  const enable = () => finish(requestNotificationPermission);
  const notNow = () =>
    finish(async () => {
      await declinePermissionPrompt();
      return "denied";
    });

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={notNow}>
      <View style={styles.overlay}>
        <ScrollView
          style={[styles.card, { backgroundColor: colors.surface }]}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.halo, { backgroundColor: colors.panel }]}>
            <View style={[styles.bell, { backgroundColor: colors.ink }]}>
              <MaterialCommunityIcons name="bell-ring-outline" size={30} color={colors.surface} />
            </View>
          </View>
          <Text style={[styles.title, { color: colors.ink }]} accessibilityRole="header">
            {translateUi('notifications:stayUpdated')}
          </Text>
          <Text style={[styles.description, { color: colors.muted }]}>
            {translateUi('notifications:promptDescription')}
          </Text>

          <View style={[styles.benefits, { backgroundColor: colors.panel }]}>
            {BENEFITS.map(benefit => (
              <View key={benefit.text} style={styles.benefitRow}>
                <MaterialCommunityIcons name={benefit.icon} size={20} color={colors.ink} />
                <Text style={[styles.benefitText, { color: colors.ink }]}>{translateUi(`notifications:${benefit.text}`)}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            disabled={busy}
            onPress={enable}
            activeOpacity={0.85}
            style={[styles.primary, { backgroundColor: colors.ink }]}
          >
            <Text style={[styles.primaryText, { color: colors.surface }]}>
              {translateUi('notifications:enable')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={notNow} style={styles.secondary}>
            <Text style={[styles.secondaryText, { color: colors.muted }]}>{translateUi('notifications:notNow')}</Text>
          </TouchableOpacity>

          <Text style={[styles.footnote, { color: colors.muted }]}>
            {translateUi('notifications:offersOptIn')}
          </Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

const light = { surface: "#FFFFFF", ink: "#101010", muted: "#595959", panel: "#F5F5F5" };
const dark = { surface: "#161616", ink: "#FFFFFF", muted: "#BDBDBD", panel: "#252525" };

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.58)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 36,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    flexGrow: 0,
    borderRadius: 28,
    overflow: "hidden",
  },
  content: {
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  halo: {
    padding: 7,
    borderRadius: 40,
    marginBottom: 14,
  },
  bell: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    lineHeight: 27,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  benefits: {
    alignSelf: "stretch",
    borderRadius: 18,
    padding: 16,
    gap: 14,
    marginVertical: 20,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  benefitText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  primary: {
    alignSelf: "stretch",
    borderRadius: 30,
    paddingVertical: 15,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  primaryText: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  secondary: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: "600",
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 4,
  },
});
