import { useTranslation } from 'react-i18next';
import React from 'react';
import { Linking, View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
const StartConversationAvatars = require('../../assete/service/Gov_Conversation.png');

import type { HomeStackParamList } from '../../navigation/type';
import { useServiceSupport } from '../../utils/serviceSupport';

type ActionProps = { icon: string; label: string; colors: [string, string]; iconColor: string; onPress: () => void };

function ActionButton({ icon, label, colors, iconColor, onPress }: ActionProps) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.buttonWrap} accessibilityRole="button" accessibilityLabel={label}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.actionButton}>
        <View style={styles.actionIconCircle}>
          <MaterialCommunityIcons name={icon} size={16} color={iconColor} />
        </View>
        <Text style={styles.actionText} numberOfLines={1}>{label}</Text>
        <MaterialCommunityIcons name="chevron-right" size={18} color="#FFFFFF" />
      </LinearGradient>
    </TouchableOpacity>
  );
}

/**
 * Category help card. Contacts come from the dashboard-approved support settings
 * (category → default); with none approved it offers the in-app help request. No
 * "online" status is shown: there is no live availability source.
 */
export default function NeedHelpBanner({ categoryId }: { categoryId?: number }) {
  const { t: translateUi } = useTranslation('common');
  const navigation = useNavigation<NavigationProp<HomeStackParamList>>();
  const support = useServiceSupport({ categoryId });
  const open = (url: string | null) => { if (url) Linking.openURL(url).catch(() => undefined); };
  const openHelp = () => navigation.navigate('HelpForm', { context: 'services' });

  return (
    <LinearGradient
      colors={['#F8F9FF', '#EEF1FF']}
      style={styles.container}
    >
      <View style={styles.topRow}>
        <View style={styles.iconBadge}>
          <MaterialCommunityIcons name="bank" size={26} color="#4F46E5" />
        </View>

        <View style={styles.textCol}>
          <Text style={styles.eyebrow}>WE'RE HERE TO HELP</Text>
          <Text style={styles.title}>
            Govt. Document <Text style={styles.titleAccent}>{translateUi('common:help')}</Text>
          </Text>
          <Text style={styles.subtitle}>{support?.message ?? 'Quick guidance from our team'}</Text>
          {support?.workingHours ? <Text style={styles.subtitle}>{support.workingHours}</Text> : null}
        </View>

        <View style={styles.avatarCol}>
          <Image
            source={StartConversationAvatars}
            style={styles.avatarImage}
            resizeMode="contain"
          />
        </View>
      </View>

      <View style={styles.buttonsRow}>
        {support?.callUrl ? (
          <ActionButton icon="phone" label={support.callDisplay ?? 'Call us'} colors={['#6D5DFB', '#4338CA']} iconColor="#4338CA" onPress={() => open(support.callUrl)} />
        ) : null}
        {support?.whatsappUrl ? (
          <ActionButton icon="whatsapp" label="Chat with us" colors={['#34D399', '#16A34A']} iconColor="#16A34A" onPress={() => open(support.whatsappUrl)} />
        ) : null}
        {support?.emailUrl && !(support.callUrl && support.whatsappUrl) ? (
          <ActionButton icon="email-outline" label="Email us" colors={['#6D5DFB', '#4338CA']} iconColor="#4338CA" onPress={() => open(support.emailUrl)} />
        ) : null}
        {!support ? (
          <ActionButton icon="lifebuoy" label="Ask our team" colors={['#6D5DFB', '#4338CA']} iconColor="#4338CA" onPress={openHelp} />
        ) : null}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 20,
    marginHorizontal: 16,
    marginVertical: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textCol: {
    flex: 1,
    paddingHorizontal: 10,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
  },
  titleAccent: {
    color: '#4F46E5',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  avatarCol: {
    alignItems: 'center',
  },
  avatarImage: {
    width: 72,
    height: 26,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  buttonWrap: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    paddingHorizontal: 10,
    gap: 8,
  },
  actionIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
