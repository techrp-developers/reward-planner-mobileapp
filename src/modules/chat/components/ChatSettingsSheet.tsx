import { useChatColors } from '../theme/useChatColors';
import { useTranslation } from 'react-i18next';
import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../../theme/ThemeContext';
import type { ChatThemeKey } from '../types';
import { CHAT_THEMES } from '../theme/chatThemes';

type Props = {
  visible: boolean;
  value: ChatThemeKey;
  saving: boolean;
  onClose: () => void;
  onChange: (theme: ChatThemeKey) => void;
};

export default function ChatSettingsSheet({ visible, value, saving, onClose, onChange }: Props) {
  const { t: translateUi } = useTranslation('common');
  const { isDark } = useAppTheme();
  const theme = useChatColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: Math.max(insets.bottom, 18) }]}>
          <View style={[styles.handle, { backgroundColor: theme.border }]} />
          <View style={styles.heading}>
            <View style={[styles.headingIcon, { backgroundColor: theme.avatar }]}>
              <MaterialCommunityIcons name="cog-outline" size={23} color={theme.avatarText} />
            </View>
            <View style={styles.headingText}>
              <Text style={[styles.title, { color: theme.text }]}>{translateUi('chat:settings')}</Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>{translateUi('chat:settingsVisible')}</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={translateUi('common:close')} onPress={onClose} style={[styles.close, { backgroundColor: theme.background }]}>
              <MaterialCommunityIcons name="close" size={21} color={theme.secondaryText} />
            </TouchableOpacity>
          </View>
          <View style={styles.sectionTitleRow}>
            <MaterialCommunityIcons name="palette-outline" size={20} color={theme.avatarText} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{translateUi('chat:theme')}</Text>
          </View>
          <Text style={[styles.sectionHint, { color: theme.secondaryText }]}>{translateUi('chat:chooseColors')}</Text>
          <View style={styles.themeGrid}>
            {CHAT_THEMES.map(option => {
              const selected = option.key === value;
              return (
                <TouchableOpacity key={option.key} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: saving }} disabled={saving} activeOpacity={0.75} onPress={() => onChange(option.key)} style={[styles.themeOption, { borderColor: selected ? theme.text : theme.border, backgroundColor: theme.background }, selected && styles.selected]}>
                  <View style={[styles.preview, { backgroundColor: isDark ? option.darkBackground : option.lightBackground }]}>
                    <View style={[styles.otherBubble, { backgroundColor: isDark ? option.darkOtherBubble : option.lightOtherBubble }]} />
                    <View style={[styles.myBubble, { backgroundColor: isDark && option.darkAccent ? option.darkAccent : option.accent }]} />
                    {selected ? <View style={[styles.check, { backgroundColor: isDark && option.darkAccent ? option.darkAccent : option.accent }]}><MaterialCommunityIcons name="check" size={13} color="#FFF" /></View> : null}
                  </View>
                  <Text style={[styles.themeName, { color: theme.text }]}>{option.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {saving ? <View style={styles.saving}><ActivityIndicator size="small" color={theme.avatarText} /><Text style={[styles.savingText, { color: theme.secondaryText }]}>{translateUi('chat:updating')}</Text></View> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,.55)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, elevation: 20 },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, marginBottom: 18 },
  heading: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  headingIcon: { width: 45, height: 45, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  headingText: { flex: 1, marginLeft: 12 }, title: { fontSize: 18, fontWeight: '800' }, subtitle: { fontSize: 12, marginTop: 3 },
  close: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, sectionTitle: { fontSize: 16, fontWeight: '800' }, sectionHint: { fontSize: 12, marginTop: 4, marginBottom: 15 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  themeOption: { width: '31%', borderWidth: 1, borderRadius: 15, padding: 7, alignItems: 'center' }, selected: { borderWidth: 2 },
  preview: { width: '100%', height: 62, borderRadius: 10, padding: 8, overflow: 'hidden' }, otherBubble: { width: 34, height: 13, borderRadius: 7 }, myBubble: { alignSelf: 'flex-end', width: 39, height: 14, borderRadius: 7, marginTop: 8 },
  check: { position: 'absolute', right: 4, top: 4, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  themeName: { fontSize: 12, fontWeight: '700', marginTop: 7 }, saving: { marginTop: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }, savingText: { fontSize: 12 },
});
