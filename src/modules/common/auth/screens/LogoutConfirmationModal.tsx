import { useTranslation } from 'react-i18next';
import React, { useCallback, memo } from "react";
import { Modal, View, Text, StyleSheet, TouchableOpacity } from "react-native";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

type LogoutConfirmationModalProps = {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
  isDark?: boolean;
  title?: string;
  description?: string;
  subText?: string;
  icon?: string;
  confirmText?: string;
  loadingText?: string;
  danger?: boolean;
  showCancel?: boolean;
};

const LogoutConfirmationModalComponent = ({
  visible,
  onConfirm,
  onCancel,
  isLoading = false,
  isDark = false,
  title,
  description,
  subText,
  icon = "logout",
  confirmText,
  loadingText,
  danger = false,
  showCancel = true,
}: LogoutConfirmationModalProps) => {
  const { t: translateUi } = useTranslation(['profile', 'common']);
  const handleConfirm = useCallback(() => {
    if (!isLoading) onConfirm();
  }, [isLoading, onConfirm]);

  const handleCancel = useCallback(() => {
    if (!isLoading) onCancel();
  }, [isLoading, onCancel]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleCancel}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: isDark ? "#111113" : "#FFFFFF",
              borderColor: isDark ? "rgba(255,255,255,0.10)" : "#E5E5E5",
            },
          ]}
        >
          {/* Icon Section */}
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: isDark ? "#292929" : "#F2F2F2",
              },
            ]}
          >
            <MaterialCommunityIcons
              name={icon}
              size={30}
              color={isDark ? "#FFFFFF" : "#292929"}
            />
          </View>

          {/* Text Content */}
          <Text style={[styles.title, { color: isDark ? "#FFFFFF" : "#292929" }]}>
            {title ?? translateUi('profile:logoutTitle')}
          </Text>
          <Text style={[styles.description, { color: isDark ? "#D4D4D8" : "#666666" }]}>
            {description ?? translateUi('profile:logoutDescription')}
          </Text>
          <Text style={[styles.subText, { color: isDark ? "#A1A1AA" : "#737373" }]}>
            {subText ?? translateUi('profile:logoutHelp')}
          </Text>

          {/* Button Row */}
          <View style={[styles.buttonRow, danger && styles.stackedButtons]}>
            {/* Cancel Button */}
            {showCancel ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleCancel}
                disabled={isLoading}
                style={[styles.cancelButtonContainer, danger && styles.fullWidthButton]}
              >
                <View
                  style={[
                    styles.cancelBtn,
                    {
                      backgroundColor: isDark ? "#111113" : "#FFFFFF",
                      borderColor: isDark ? "#737373" : "#292929",
                    },
                  ]}
                >
                  <Text style={[styles.cancelBtnText, { color: isDark ? "#F5F5F5" : "#292929" }]}>{translateUi('common:cancel')}</Text>
                </View>
              </TouchableOpacity>
            ) : null}

            {/* Confirm Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleConfirm}
              disabled={isLoading}
              style={[styles.confirmButtonContainer, danger && styles.fullWidthButton]}
            >
              <View style={[styles.confirmBtn, { backgroundColor: isDark ? "#F5F5F5" : "#292929" }, isLoading && styles.disabledButton]}>
                <Text style={[styles.confirmBtnText, { color: isDark ? "#18181B" : "#FFFFFF" }]}>
                  {isLoading
                    ? loadingText ?? translateUi('profile:loggingOut')
                    : confirmText ?? translateUi('profile:logoutConfirm')}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export const LogoutConfirmationModal = memo(LogoutConfirmationModalComponent);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  container: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.24,
    shadowRadius: 28,
    elevation: 18,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 17,
    textAlign: "center",
    fontWeight: "800",
    marginBottom: 12,
  },
  description: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 6,
  },
  subText: {
    fontWeight: "400",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 28,
  },
  buttonRow: {
    flexDirection: "row",
    width: "100%",
    gap: 12,
  },
  cancelButtonContainer: {
    flex: 1,
  },
  stackedButtons: {
    flexDirection: "column",
  },
  fullWidthButton: {
    flex: 0,
    width: "100%",
  },
  cancelBtn: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  cancelBtnText: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "700",
  },
  confirmButtonContainer: {
    flex: 1,
  },
  disabledButton: { opacity: 0.6 },
  confirmBtn: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnText: {
    alignSelf: "stretch",
    textAlign: "center",
    fontSize: 13,
    fontWeight: "700",
  },
});
