import { useTranslation } from 'react-i18next';
import React, { memo, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { fs, rs } from '../../../utils/responsive';
import { useAppTheme } from '../../../theme/ThemeContext';
import type { BirthdayEmployee } from './types';

// Server accepts up to 5000; keep wishes short enough to read as a chat bubble.
const MAX_LENGTH = 1000;


export const defaultWishMessage = (name: string) => {
  const firstName = name.trim().split(/\s+/)[0] || name;
  return `Happy Birthday, ${firstName}! 🎂 Wishing you a wonderful day and a fantastic year ahead!`;
};

interface Props {
  // The employee being wished; null hides the modal.
  employee: BirthdayEmployee | null;
  sending: boolean;
  onCancel: () => void;
  onSend: (employee: BirthdayEmployee, message: string) => void;
}

const BirthdayWishModal: React.FC<Props> = ({ employee, sending, onCancel, onSend }) => {
  const { t: translateUi } = useTranslation('common');
  const { isDark, theme } = useAppTheme();
  const [message, setMessage] = useState('');

  // Prefill a fresh message each time the modal opens for someone.
  useEffect(() => {
    if (employee) setMessage(defaultWishMessage(employee.name));
  }, [employee]);

  const trimmed = message.trim();
  const canSend = trimmed.length > 0 && !sending;

  const sheetBg   = isDark ? '#151517' : '#FFFFFF';
  const inputBg   = isDark ? '#222225' : '#F3F4F6';
  const accent    = isDark ? '#FFFFFF' : '#111111';
  const onAccent  = isDark ? '#000000' : '#FFFFFF';
  const quick = employee ? [
    defaultWishMessage(employee.name),
    `Many happy returns of the day, ${employee.name.trim().split(/\s+/)[0]}! Have a great one. 🎉`,
    `Wishing you good health, success and lots of happiness, ${employee.name.trim().split(/\s+/)[0]}!`,
  ] : [];
  const handleSend = () => {
    if (employee && canSend) onSend(employee, trimmed);
  };

  return (
    <Modal
      visible={employee != null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={sending ? undefined : onCancel}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={styles.backdrop} onPress={sending ? undefined : onCancel} accessibilityLabel={translateUi('common:close')} />

        <View style={[styles.sheet, { backgroundColor: sheetBg, borderColor: theme.border }]}>
          <View style={[styles.grabber, { backgroundColor: isDark ? '#3A3A3F' : '#D4D4D8' }]} />
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.headerIcon, { backgroundColor: accent }]}>
              <MaterialCommunityIcons name="cake-variant-outline" size={fs(19)} color={onAccent} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                Wish {employee?.name}
              </Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
                Sent to their chat — edit it if you like
              </Text>
            </View>
          </View>

          <View style={styles.quickRow}>
            {quick.map((text, i) => (
              <Pressable
                key={i}
                disabled={sending}
                onPress={() => setMessage(text)}
                style={[styles.quickChip, { backgroundColor: message === text ? accent : inputBg }]}
              >
                <Text style={[styles.quickText, { color: message === text ? onAccent : theme.text }]} numberOfLines={1}>
                  {['Classic', 'Warm', 'Heartfelt'][i]}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Message */}
          <TextInput
            value={message}
            onChangeText={setMessage}
            editable={!sending}
            multiline
            maxLength={MAX_LENGTH}
            placeholder="Write your birthday wish…"
            placeholderTextColor={theme.secondaryText}
            textAlignVertical="top"
            style={[
              styles.input,
              { backgroundColor: inputBg, borderColor: 'transparent', color: theme.text },
            ]}
            accessibilityLabel="Birthday wish message"
          />
          <Text style={[styles.counter, { color: theme.secondaryText }]}>
            {message.length}/{MAX_LENGTH}
          </Text>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              onPress={onCancel}
              disabled={sending}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.button,
                styles.cancelButton,
                { borderColor: theme.border },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.cancelText, { color: theme.text }]}>{translateUi('common:cancel')}</Text>
            </Pressable>

            <Pressable
              onPress={handleSend}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSend, busy: sending }}
              style={({ pressed }) => [
                styles.button,
                styles.sendButton,
                { backgroundColor: accent },
                !canSend && styles.sendDisabled,
                pressed && styles.pressed,
              ]}
            >
              {sending ? (
                <ActivityIndicator size="small" color={onAccent} />
              ) : (
                <>
                  <MaterialCommunityIcons name="send-outline" size={fs(15)} color={onAccent} />
                  <Text style={[styles.sendText, { color: onAccent }]}>Send wishes</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default memo(BirthdayWishModal);

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: rs(28),
    borderTopRightRadius: rs(28),
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: rs(16),
    paddingTop: rs(18),
    paddingBottom: rs(24),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(12),
    marginBottom: rs(14),
  },
  grabber: { width: rs(38), height: rs(4), borderRadius: rs(2), alignSelf: 'center', marginBottom: rs(14), marginTop: -rs(6) },
  quickRow: { flexDirection: 'row', gap: rs(8), marginBottom: rs(10) },
  quickChip: { borderRadius: rs(20), paddingHorizontal: rs(14), paddingVertical: rs(8) },
  quickText: { fontSize: fs(12), fontWeight: '700' },
  headerIcon: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: fs(16),
    fontWeight: '800',
  },
  subtitle: {
    fontSize: fs(12),
    marginTop: rs(2),
  },
  input: {
    minHeight: rs(110),
    maxHeight: rs(200),
    borderWidth: 1,
    borderRadius: rs(16),
    paddingHorizontal: rs(14),
    paddingTop: rs(10),
    paddingBottom: rs(10),
    fontSize: fs(14),
    lineHeight: fs(20),
  },
  counter: {
    alignSelf: 'flex-end',
    fontSize: fs(10),
    marginTop: rs(4),
  },
  actions: {
    flexDirection: 'row',
    gap: rs(10),
    marginTop: rs(12),
  },
  button: {
    flex: 1,
    height: rs(50),
    borderRadius: rs(25),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(6),
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelText: {
    fontSize: fs(14),
    fontWeight: '700',
  },
  sendButton: {},
  sendDisabled: {
    opacity: 0.5,
  },
  sendText: {
    color: '#FFFFFF',
    fontSize: fs(14),
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
