import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform,
  ActivityIndicator,
  AppState,
  ScrollView,
  StyleSheet,
  Switch,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../bottombar/BottomTabsInsetContext';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useAppTheme } from "../../../theme/ThemeContext";
import AddressHeader from '../../ecommerce/components/ItemCardAddress/AddressHeader';
import {
  buildQuietHoursUpdate,
  CONSENT_DISCLOSURE_VERSION,
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences,
  type NotificationPreferencesUpdate,
} from "./NotificationAPI";
import {
  getNotificationPermissionState,
  openNotificationSystemSettings,
  requestNotificationPermission,
  type NotificationPermissionState,
} from "../../common/notifications/pushPermission";
import { isIosSimulator, pushRegistrar } from "../../common/notifications/pushRegistration";
import { getChannelStates, type ChannelState } from "../../common/notifications/pushDisplay";
import { GENERAL_CHANNEL_ID, KNOWN_CHANNEL_IDS, UPDATES_CHANNEL_ID } from "../../common/notifications/pushConfig";
import { showDebugTestNotification } from "../../common/notifications/pushDebug";
import { NotificationPermissionPrompt } from "../../common/notifications/NotificationPermissionPrompt";

type ConsentField = "marketing_enabled" | "engagement_enabled";

const CONSENT_OPTIONS: Array<{ field: ConsentField; title: string; description: string }> = [
  {
    field: "marketing_enabled",
    title: "Offers & promotions",
    description: "Deals, discounts and partner offers.",
  },
  {
    field: "engagement_enabled",
    title: "Engagement notifications",
    description: "Challenges, streaks and suggestions to earn more rewards.",
  },
];

// Always sent (no backend switch exists for these); Android still lets the
// user silence or block each channel, so show what the phone will actually do.
const ALWAYS_ON: Array<{ icon: string; title: string; description: string; channelId: string }> = [
  { icon: "package-variant-closed", title: "Orders & transactions", description: "Orders, bookings, payments and account security.", channelId: GENERAL_CHANNEL_ID },
  { icon: "message-text-outline", title: "Chat & messages", description: "Direct and group messages.", channelId: GENERAL_CHANNEL_ID },
  { icon: "gift-outline", title: "Rewards & recognition", description: "Points, badges and announcements.", channelId: UPDATES_CHANNEL_ID },
];

const channelLabel = (channel?: ChannelState) => {
  if (!channel) return null;
  if (channel.blocked || channel.importance === 0) return "Off on this phone";
  if (channel.importance === null) return null;
  if (channel.importance >= 4) return "Pop-up alerts";
  if (channel.importance === 3) return "Sound, no pop-up";
  return "Silent";
};

const QUIET_HOUR_PRESETS: Array<{ label: string; start: string | null; end: string | null }> = [
  { label: "Off", start: null, end: null },
  { label: "10 PM – 7 AM", start: "22:00", end: "07:00" },
  { label: "11 PM – 8 AM", start: "23:00", end: "08:00" },
  { label: "9 PM – 9 AM", start: "21:00", end: "09:00" },
];

const REGISTRATION_LABELS: Record<string, string> = {
  registered: "Connected",
  registered_unattributed: "Connected",
  registering: "Connecting…",
  retrying: "Retrying…",
  failed: "Not connected",
  idle: "Not connected",
};

function NotificationSettings() {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const tabBarInset = useBottomTabsInset();
  const { isDark, theme } = useAppTheme();
  const [permission, setPermission] = useState<NotificationPermissionState | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [savingField, setSavingField] = useState<ConsentField | "quiet_hours" | null>(null);
  const [saveError, setSaveError] = useState("");
  const [registrationState, setRegistrationState] = useState(pushRegistrar.getStatus().state);
  const [channels, setChannels] = useState<ChannelState[]>([]);
  const [debugMessage, setDebugMessage] = useState("");
  const [previewPrompt, setPreviewPrompt] = useState(false);

  const themed = useMemo(
    () =>
      StyleSheet.create({
        screen: { backgroundColor: isDark ? "#09090B" : "#FAFAFA" },
        card: {
          backgroundColor: isDark ? "#18181B" : "#FFFFFF",
          borderColor: isDark ? "rgba(255,255,255,0.24)" : "#E5E5E5",
        },
        text: { color: theme.text },
        mutedText: { color: theme.secondaryText },
        divider: { backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "#E5E5E5" },
        chip: {
    minHeight: 40,
    justifyContent: "center", borderColor: isDark ? "rgba(255,255,255,0.24)" : "#D4D4D4" },
      }),
    [isDark, theme.secondaryText, theme.text],
  );

  // Everything the user can change outside the app: permission, channels, registration.
  const refreshPermission = useCallback(() => {
    getNotificationPermissionState().then(setPermission).catch(() => setPermission("denied"));
    getChannelStates().then(setChannels).catch(() => setChannels([]));
    setRegistrationState(pushRegistrar.getStatus().state);
  }, []);

  // Bumped by every load and every save. A load whose response arrives after a
  // newer load or a save started is stale (it may predate the saved change) and
  // must not overwrite the switches.
  const preferenceRequest = useRef(0);

  const loadPreferences = useCallback(async () => {
    const request = ++preferenceRequest.current;
    setLoading(true);
    setUnavailable(false);
    try {
      const next = await getNotificationPreferences();
      if (request === preferenceRequest.current) setPreferences(next);
    } catch {
      if (request === preferenceRequest.current) setUnavailable(true);
    } finally {
      if (request === preferenceRequest.current) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshPermission();
      loadPreferences();
    }, [loadPreferences, refreshPermission]),
  );

  // Re-check after the user comes back from Android notification settings.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") refreshPermission();
    });
    return () => subscription.remove();
  }, [refreshPermission]);

  const handlePermissionAction = async () => {
    if (permission === "not_requested") {
      setPermission(await requestNotificationPermission());
      return;
    }
    openNotificationSystemSettings();
  };

  // Optimistic save of exactly the fields in `changes`. On rejection the
  // previous values come back and an error shows; a success is shown only with
  // the values the backend returned. Its response is newer than any load that
  // started before or during the save, so those loads are discarded.
  const savePreferences = async (
    savingKey: ConsentField | "quiet_hours",
    changes: NotificationPreferencesUpdate,
    errorMessage: string,
  ) => {
    if (!preferences || savingField) return;
    const previous = preferences;
    preferenceRequest.current += 1;
    setSaveError("");
    setSavingField(savingKey);
    setPreferences({ ...preferences, ...changes });

    try {
      const saved = await updateNotificationPreferences(changes);
      preferenceRequest.current += 1;
      setLoading(false);
      setUnavailable(false);
      setPreferences(saved);
    } catch {
      setPreferences(previous);
      setSaveError(errorMessage);
    } finally {
      setSavingField(null);
    }
  };

  // Only an explicit toggle by the user changes consent, and only that field is sent.
  // The disclosure version records which wording the employee saw (server consent audit).
  const handleToggle = (field: ConsentField, value: boolean) =>
    savePreferences(
      field,
      { [field]: value, consent_disclosure_version: CONSENT_DISCLOSURE_VERSION },
      "Could not save your choice. Please try again.",
    );

  const handleQuietHours = (start: string | null, end: string | null) => {
    const update = buildQuietHoursUpdate(start, end);
    if (!update) return;
    return savePreferences("quiet_hours", update, "Could not save quiet hours. Please try again.");
  };

  const currentQuietHours = preferences?.quiet_hours_start && preferences?.quiet_hours_end
    ? `${preferences.quiet_hours_start}–${preferences.quiet_hours_end}`
    : null;
  // A custom range set elsewhere is shown as-is rather than silently replaced.
  const quietHourChoices = currentQuietHours &&
    !QUIET_HOUR_PRESETS.some(p => p.start && `${p.start}–${p.end}` === currentQuietHours)
    ? [...QUIET_HOUR_PRESETS, {
        label: preferences?.quiet_hours_default
          ? `${translateUi("notifications:quietHoursDefault", "Default")} ${currentQuietHours}`
          : currentQuietHours,
        start: preferences!.quiet_hours_start,
        end: preferences!.quiet_hours_end,
      }]
    : QUIET_HOUR_PRESETS;

  const permissionGranted = permission === "granted";

  return (
    <View style={[styles.safe, themed.screen]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={isDark ? '#202020' : '#F1F1F1'} />
      <AddressHeader title={translateUi('common:notificationSettings')} onBack={() => navigation.goBack()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: 24 + Math.max(insets.bottom, tabBarInset) }]}>
        <Text style={[styles.sectionTitle, themed.mutedText]}>{translateUi('notifications:thisDevice')}</Text>
        <View style={[styles.card, themed.card]}>
          <View style={styles.row}>
            <MaterialCommunityIcons
              name={permissionGranted ? "bell-check-outline" : "bell-off-outline"}
              size={22}
              color={theme.text}
            />
            <View style={styles.rowCopy}>
              <Text style={[styles.rowTitle, themed.text]}>
                {permission === null
                  ? "Checking…"
                  : permissionGranted
                    ? "Notifications are on"
                    : "Notifications are off"}
              </Text>
              <Text style={[styles.rowDescription, themed.mutedText]}>
                {permissionGranted
                  ? "You will see alerts from Reward Planners on this phone."
                  : "You will not see alerts on this phone. Updates still appear in your inbox."}
              </Text>
            </View>
          </View>
          {permission !== null && !permissionGranted ? (
            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: isDark ? "#F5F5F5" : "#292929" }]} onPress={handlePermissionAction}>
              <Text style={[styles.primaryButtonText, { color: isDark ? "#18181B" : "#FFFFFF" }]}>
                {permission === "not_requested" ? "Enable notifications" : "Open notification settings"}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity accessibilityRole="button" onPress={() => openNotificationSystemSettings()}>
              <Text style={[styles.linkText, themed.text, styles.settingsLink]}>{translateUi('notifications:openSettings')}</Text>
            </TouchableOpacity>
          )}
          <View style={[styles.divider, themed.divider]} />
          <View style={styles.statusRow}>
            <Text style={[styles.rowDescription, themed.mutedText]}>{translateUi('notifications:registration')}</Text>
            <Text style={[styles.rowDescription, themed.text]}>
              {isIosSimulator
                ? "Not available on Simulator"
                : REGISTRATION_LABELS[registrationState] || "Not connected"}
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, themed.mutedText]}>{translateUi('notifications:whatYouReceive')}</Text>
        <View style={[styles.card, themed.card]}>
          {ALWAYS_ON.map((item, index) => {
            const status = channelLabel(channels.find(channel => channel.id === item.channelId));
            return (
              <View key={item.title}>
                {index > 0 ? <View style={[styles.divider, themed.divider]} /> : null}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityHint={Platform.OS === 'android' ? translateUi('notifications:opensAndroid') : undefined}
                  style={styles.row}
                  onPress={() => openNotificationSystemSettings(item.channelId)}
                >
                  <MaterialCommunityIcons name={item.icon} size={22} color={theme.text} />
                  <View style={styles.rowCopy}>
                    <Text style={[styles.rowTitle, themed.text]}>{item.title}</Text>
                    <Text style={[styles.rowDescription, themed.mutedText]}>
                      {item.description} Always sent{status ? ` · ${status}` : ""}.
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={theme.secondaryText} />
                </TouchableOpacity>
              </View>
            );
          })}

          {loading ? (
            <ActivityIndicator style={styles.loader} color="#292929" />
          ) : unavailable || !preferences ? (
            <View style={styles.unavailable}>
              <Text style={[styles.rowDescription, themed.mutedText]}>
                {translateUi('notifications:loadFailed')}
              </Text>
              <TouchableOpacity onPress={loadPreferences}>
                <Text style={[styles.linkText, themed.text]}>{translateUi('common:tryAgainSentence')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            CONSENT_OPTIONS.map(option => (
              <View key={option.field}>
                <View style={[styles.divider, themed.divider]} />
                <View style={styles.row}>
                  <View style={styles.rowCopy}>
                    <Text style={[styles.rowTitle, themed.text]}>{option.title}</Text>
                    <Text style={[styles.rowDescription, themed.mutedText]}>{option.description}</Text>
                    {preferences[option.field === "marketing_enabled" ? "marketing_state" : "engagement_state"] === "not_configured" ? (
                      <Text style={[styles.rowDescription, styles.notSetText]} testID={`consent-not-set-${option.field}`}>
                        {translateUi("notifications:notSet", "Not set yet. Turn on to receive these.")}
                      </Text>
                    ) : null}
                  </View>
                  <Switch
                    accessibilityLabel={option.title}
                    value={preferences[option.field]}
                    disabled={savingField !== null}
                    onValueChange={value => handleToggle(option.field, value)}
                    trackColor={{ true: "#000000", false: isDark ? "#525252" : "#D4D4D4" }}
                    ios_backgroundColor={isDark ? "#525252" : "#D4D4D4"}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>
            ))
          )}

          {preferences && !loading && !unavailable ? (
            <Text style={[styles.rowDescription, themed.mutedText, styles.disclosure]} testID="consent-disclosure">
              {translateUi(
                "notifications:consentDisclosure",
                "Offers and engagement notifications are optional. We use your choice only to decide which of these to send. You can turn them off at any time; order, payment and account updates are not affected.",
              )}
            </Text>
          ) : null}

          {preferences && !loading && !unavailable ? (
            <View>
              <View style={[styles.divider, themed.divider]} />
              <Text style={[styles.rowTitle, themed.text]}>{translateUi('notifications:quietHours')}</Text>
              <Text style={[styles.rowDescription, themed.mutedText]}>
                {translateUi('notifications:quietHoursDescription')}
              </Text>
              <View style={styles.chipRow}>
                {quietHourChoices.map(choice => {
                  const selected =
                    choice.start === preferences.quiet_hours_start &&
                    choice.end === preferences.quiet_hours_end;
                  return (
                    <TouchableOpacity
                      key={choice.label}
                      accessibilityRole="radio"
                      accessibilityState={{ selected, disabled: savingField !== null }}
                      disabled={savingField !== null || selected}
                      onPress={() => handleQuietHours(choice.start, choice.end)}
                      style={[styles.chip, themed.chip, selected && [styles.chipSelected, { backgroundColor: isDark ? "#F5F5F5" : "#292929", borderColor: isDark ? "#F5F5F5" : "#292929" }]]}
                    >
                      <Text style={[styles.chipText, themed.text, selected && [styles.chipTextSelected, { color: isDark ? "#18181B" : "#FFFFFF" }]]}>
                        {choice.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}
          {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
        </View>

        {__DEV__ ? (
          <>
            <Text style={[styles.sectionTitle, themed.mutedText]}>Debug build only</Text>
            <View style={[styles.card, themed.card]}>
              <Text style={[styles.rowDescription, themed.mutedText]}>
                Shows one local notification on the chosen channel. It does not use Firebase.
              </Text>
              <View style={styles.chipRow}>
                {KNOWN_CHANNEL_IDS.map(channelId => (
                  <TouchableOpacity
                    key={channelId}
                    style={[styles.chip, themed.chip]}
                    onPress={() =>
                      showDebugTestNotification(channelId)
                        .then(() => setDebugMessage(`Shown on ${channelId}`))
                        .catch(error => setDebugMessage(String(error?.message || error)))
                    }
                  >
                    <Text style={[styles.chipText, themed.text]}>{channelId.replace("reward_planners_", "Test ")}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity style={[styles.chip, themed.chip]} onPress={() => setPreviewPrompt(true)}>
                  <Text style={[styles.chipText, themed.text]}>Preview permission prompt</Text>
                </TouchableOpacity>
              </View>
              {debugMessage ? <Text style={[styles.rowDescription, themed.mutedText, styles.debugMessage]}>{debugMessage}</Text> : null}
            </View>
            <NotificationPermissionPrompt
              visible={previewPrompt}
              onDone={() => {
                setPreviewPrompt(false);
                refreshPermission();
              }}
            />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

export default NotificationSettings;

const styles = StyleSheet.create({
  notSetText: {
    marginTop: 4,
    color: "#B45309",
    fontWeight: "700",
  },
  disclosure: {
    marginTop: 12,
  },
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 30,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 12,
    marginLeft: 2,
    fontSize: 15,
    fontWeight: "700",
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowCopy: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 3,
  },
  rowDescription: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
  },
  divider: {
    height: 1,
    marginVertical: 13,
  },
  primaryButton: {
    marginTop: 14,
    backgroundColor: "#292929",
    borderRadius: 999,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    textAlign: "center",
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  loader: {
    marginTop: 16,
  },
  unavailable: {
    marginTop: 14,
    gap: 6,
  },
  linkText: {
    color: "#292929",
    fontSize: 13,
    fontWeight: "700",
  },
  debugMessage: {
    marginTop: 10,
  },
  settingsLink: {
    marginTop: 12,
    paddingVertical: 12,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipSelected: {
    backgroundColor: "#292929",
    borderColor: "#292929",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  chipTextSelected: {
    color: "#FFFFFF",
  },
  errorText: {
    marginTop: 12,
    color: "#B91C1C",
    fontSize: 13,
    fontWeight: "600",
  },
});
