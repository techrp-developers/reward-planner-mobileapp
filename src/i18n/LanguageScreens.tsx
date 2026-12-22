import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../theme/ThemeContext';
import { useLanguagePreference } from './LanguageContext';
import { DEFAULT_LANGUAGE, isAppLanguage, LANGUAGES, SUPPORTED_LANGUAGES, type AppLanguage } from './languages';

function LanguageScreen({ firstRun, onBack }: { firstRun: boolean; onBack?: () => void }) {
  const { t, i18n } = useTranslation(['language', 'common']);
  const { theme, isDark } = useAppTheme();
  const { saveLanguage } = useLanguagePreference();
  const active = isAppLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;
  const [choice, setChoice] = useState<AppLanguage>(DEFAULT_LANGUAGE);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const selected = firstRun ? choice : active;
  const accent = firstRun ? (isDark ? theme.primary : '#6D28D9') : (isDark ? '#FFFFFF' : '#292929');
  const iconBackground = isDark ? '#35225C' : '#F3E8FF';
  const background = firstRun ? theme.background : (isDark ? '#141414' : '#F5F5F5');

  async function commit(language: AppLanguage) {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await saveLanguage(language);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: background }]}>
      {onBack && (
        <View style={[styles.header, { backgroundColor: isDark ? '#202020' : '#F1F1F1' }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common:back')} onPress={onBack} style={styles.headerButton}>
            <Icon name="chevron-left" size={28} color={accent} />
          </Pressable>
          <Text accessibilityRole="header" style={[styles.headerTitle, { color: accent }]}>{t('language:title')}</Text>
          <View style={styles.headerButton} />
        </View>
      )}
      <ScrollView contentContainerStyle={[styles.content, !firstRun && styles.settingsContent]} keyboardShouldPersistTaps="handled">
        {firstRun && <>
        <View style={[styles.icon, { backgroundColor: iconBackground }]}>
          <Icon name="translate" size={28} color={accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
          {t(firstRun ? 'language:welcome' : 'language:title')}
        </Text>
        {firstRun && <Text style={[styles.subheading, { color: theme.text }]}>{t('language:choose')}</Text>}
        </>}
        <Text style={[styles.description, !firstRun && styles.settingsDescription, { color: firstRun ? theme.secondaryText : (isDark ? '#B0B0B0' : '#707070') }]}>{t(firstRun ? 'language:intro' : 'language:description')}</Text>
        <View accessibilityRole="radiogroup" style={styles.choices}>
          {SUPPORTED_LANGUAGES.map(language => {
            const { nativeName, englishName } = LANGUAGES[language];
            const checked = language === selected;
            return (
              <Pressable
                key={language}
                testID={`app-language-${language}`}
                accessibilityRole="radio"
                accessibilityLanguage={LANGUAGES[language].locale}
                accessibilityLabel={nativeName}
                accessibilityState={{ checked, disabled: saving }}
                disabled={saving}
                onPress={() => {
                  if (firstRun) setChoice(language);
                  else if (!checked) return commit(language);
                }}
                style={[styles.card, !firstRun && styles.settingsCard, {
                  borderColor: checked ? accent : firstRun ? theme.border : (isDark ? '#444444' : '#DEDEDE'),
                  backgroundColor: firstRun ? (checked ? (isDark ? '#281C40' : '#FAF5FF') : theme.card) : (isDark ? '#242424' : '#FFFFFF'),
                }]}
              >
                <View style={styles.cardText}>
                  <Text style={[styles.nativeName, !firstRun && styles.settingsNativeName, { color: firstRun ? theme.text : accent }]}>{nativeName}</Text>
                  {englishName !== nativeName && <Text style={[!firstRun && styles.settingsEnglishName, { color: theme.secondaryText }]}>{englishName}</Text>}
                </View>
                <Icon name={checked ? 'check-circle' : 'checkbox-blank-circle-outline'} size={24} color={checked ? accent : theme.secondaryText} />
              </Pressable>
            );
          })}
        </View>
        {failed && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: theme.text }}>{t('language:saveError')}</Text>}
      </ScrollView>
      {firstRun && (
        <Pressable
          accessibilityRole="button"
          testID="app-language-continue"
          accessibilityState={{ disabled: saving, busy: saving }}
          disabled={saving}
          onPress={() => commit(choice)}
          style={[styles.continue, saving && styles.saving]}
        >
          <Text style={styles.continueText}>{t('common:continue')}</Text>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

export function FirstLanguageScreen() {
  return <LanguageScreen firstRun />;
}

export function AppLanguageScreen() {
  const navigation = useNavigation();
  return <LanguageScreen firstRun={false} onBack={navigation.goBack} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { minHeight: 58, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  settingsContent: { paddingHorizontal: 16, paddingTop: 20 },
  settingsDescription: { fontSize: 13, lineHeight: 20, fontWeight: '500' },
  settingsCard: { minHeight: 76, padding: 18, borderRadius: 16 },
  settingsNativeName: { fontSize: 15, fontWeight: '700' },
  settingsEnglishName: { fontSize: 13, marginTop: 4 },
  content: { paddingHorizontal: 24, paddingVertical: 24, gap: 8 },
  icon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  heading: { fontSize: 28, fontWeight: '800' },
  subheading: { fontSize: 18, fontWeight: '700' },
  description: { fontSize: 16 },
  choices: { gap: 12, marginVertical: 16 },
  card: { minHeight: 72, padding: 16, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  cardText: { flex: 1 },
  nativeName: { fontSize: 18, fontWeight: '700' },
  continue: { marginHorizontal: 24, marginBottom: 16, minHeight: 52, padding: 12, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#6D28D9' },
  continueText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  saving: { opacity: 0.65 },
});
