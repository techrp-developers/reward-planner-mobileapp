import { StatusBar } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCampaignNavbar } from '../../ads/useCampaignNavbar';
import type { CmsZoneEntry } from '../../common/cms/cmsContentApi';
import { toNavbarBanner } from '../../../navbar/api/NavbarContentApi';
import NavbarBackground from '../../../navbar/Navbar_Background';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { useAppTheme } from '../../../theme/ThemeContext';
import { normalizeLocalCmsImageUrl } from '../../../config/apiConfig';
import { fs, rs } from '../../../utils/responsive';

export interface DashboardHeaderProps {
  background?: CmsZoneEntry | null;
  userName?: string;
  userImageUri?: string | null;
  companyLogoUri?: string | null;
  rewardPoints?: number;
  unreadNotifications?: number;
  onProfilePress?: () => void;
  onPointsPress?: () => void;
  onNotificationPress?: () => void;
  profileRef?: React.Ref<View>;
  pointsPillRef?: React.Ref<View>;
  bellRef?: React.Ref<View>;
}

const getTimeGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

function GoldCoinIcon({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Defs>
        <SvgGradient id="rpCoinOuter" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FDE68A" />
          <Stop offset="55%" stopColor="#F59E0B" />
          <Stop offset="100%" stopColor="#B45309" />
        </SvgGradient>
        <SvgGradient id="rpCoinInner" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FEF08A" />
          <Stop offset="100%" stopColor="#D97706" />
        </SvgGradient>
      </Defs>
      <Circle cx="12" cy="12" r="11" fill="url(#rpCoinOuter)" />
      <Circle cx="12" cy="12" r="8.2" fill="url(#rpCoinInner)" stroke="#FDE68A" strokeWidth="0.9" />
      <Path
        d="M12 7.2L13.3 10.2L16.5 10.5L14 12.6L14.8 15.8L12 14.1L9.2 15.8L10 12.6L7.5 10.5L10.7 10.2L12 7.2Z"
        fill="#FEF9C3"
        opacity={0.9}
      />
    </Svg>
  );
}

function DashboardHeader({
  background,
  userName = 'User',
  userImageUri,
  companyLogoUri,
  rewardPoints = 0,
  unreadNotifications = 0,
  onProfilePress,
  onPointsPress,
  onNotificationPress,
  profileRef,
  pointsPillRef,
  bellRef,
}: DashboardHeaderProps) {
  const { isDark } = useAppTheme();
  const { t } = useTranslation('ads');
  const campaign = useCampaignNavbar('home', !background);
  const banner = campaign.banner || toNavbarBanner(background);
  const tint = banner.textColor || (background?.image_url ? '#171717' : null);
  const insets = useSafeAreaInsets();
  const safeTop = Math.max(insets.top, 12);

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const normalizedUserImage = useMemo(
    () => normalizeLocalCmsImageUrl(userImageUri),
    [userImageUri],
  );
  const normalizedCompanyLogo = useMemo(
    () => normalizeLocalCmsImageUrl(companyLogoUri),
    [companyLogoUri],
  );

  useEffect(() => {
    setAvatarFailed(false);
  }, [normalizedUserImage]);

  useEffect(() => {
    setLogoFailed(false);
  }, [normalizedCompanyLogo]);

  const greeting = background?.title?.trim() || getTimeGreeting();
  const displayName = useMemo(
    () => userName.trim().split(/\s+/)[0] || 'User',
    [userName],
  );
  const initials = useMemo(() => getInitials(userName), [userName]);
  const formattedPoints = useMemo(
    () => Math.max(0, Math.round(Number(rewardPoints) || 0)).toLocaleString('en-IN'),
    [rewardPoints],
  );

  const colors = useMemo(
    () => ({
      greeting: tint ? tint : isDark ? '#BDBDBD' : '#525252',
      name: tint ? tint : isDark ? '#FFFFFF' : '#171717',
      pillBg: '#FFFFFF',
      pillBorder: isDark ? 'rgba(255,255,255,0.12)' : '#E5E5E5',
      pillDivider: '#E5E5E5',
      pointsLabel: '#525252',
      pointsValue: '#171717',
      bellBg: isDark ? '#FFFFFF' : '#F5F5F5',
      bellIcon: '#171717',
      avatarFallbackBg: isDark ? '#262626' : '#F0F0F0',
      avatarFallbackText: isDark ? '#FFFFFF' : '#171717',
      logoPlaceholderBg: '#F5F5F5',
    }),
    [isDark, tint],
  );

  return (
    <View ref={campaign.measure} collapsable={false} style={[styles.container, { paddingTop: safeTop + rs(background?.image_url ? 30 : 6) }]}>
      {banner.imageUrl || banner.bgColor ? (
        <>
          <NavbarBackground activeTab="Product" isDark={isDark}
            banners={{ Product: banner, Services: banner, DineOut: banner, Payments: banner }}
            onError={campaign.onError} onLoad={campaign.onLoad} />
          <StatusBar barStyle={(campaign.banner ? campaign.banner.lightText : tint === '#FFFFFF') ? 'light-content' : 'dark-content'} />
        </>
      ) : null}
      {campaign.channel?.sponsored && <Text style={[styles.sponsor, { color: colors.name }]}>{t('sponsored')}</Text>}
      <View ref={profileRef} collapsable={false} style={styles.leftProfile}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onProfilePress}
          disabled={!onProfilePress}
          accessibilityRole="button"
          accessibilityLabel={`Open profile for ${userName}`}
          style={styles.leftProfileTouch}
        >
          {normalizedUserImage && !avatarFailed ? (
            <Image
              source={{ uri: normalizedUserImage }}
              style={styles.avatar}
              resizeMode="cover"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: colors.avatarFallbackBg }]}>
              <Text style={[styles.avatarInitials, { color: colors.avatarFallbackText }]}>
                {initials}
              </Text>
            </View>
          )}

          <View style={styles.greetingWrap}>
            <Text adjustsFontSizeToFit minimumFontScale={0.85} style={[styles.greetingText, { color: colors.greeting }]} numberOfLines={1}>
              {greeting}
            </Text>
            <Text style={[styles.nameText, { color: colors.name }]} numberOfLines={1}>
              {displayName}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.rightCluster}>
        <View
          ref={pointsPillRef}
          collapsable={false}
          style={[
            styles.pointsBrandPill,
            {
              backgroundColor: colors.pillBg,
              borderColor: colors.pillBorder,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPointsPress}
            disabled={!onPointsPress}
            accessibilityRole="button"
            accessibilityLabel={`Reward points ${formattedPoints}`}
            style={styles.pointsSection}
          >
            <GoldCoinIcon size={rs(21)} />
            <View style={styles.pointsTextCol}>
              <Text style={[styles.pointsLabel, { color: colors.pointsLabel }]} numberOfLines={1}>
                Points
              </Text>
              <Text style={[styles.pointsValue, { color: colors.pointsValue }]} numberOfLines={1}>
                {formattedPoints}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={[styles.pillDivider, { backgroundColor: colors.pillDivider }]} />

          <View style={styles.companyLogoWrap}>
            {normalizedCompanyLogo && !logoFailed ? (
              <Image
                source={{ uri: normalizedCompanyLogo }}
                style={styles.companyLogo}
                resizeMode="contain"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <View style={[styles.companyFallback, { backgroundColor: colors.logoPlaceholderBg }]}>
                <MaterialCommunityIcons name="domain" size={rs(18)} color="#171717" />
              </View>
            )}
          </View>
        </View>

        <View ref={bellRef} collapsable={false}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onNotificationPress}
            accessibilityRole="button"
            accessibilityLabel={
              unreadNotifications > 0
                ? `Notifications, ${unreadNotifications} unread`
                : 'Notifications'
            }
            style={[styles.bellButton, { backgroundColor: colors.bellBg }]}
          >
            <MaterialCommunityIcons
              name="bell-outline"
              size={rs(20)}
              color={colors.bellIcon}
            />
            {unreadNotifications > 0 && (
              <View style={[styles.unreadDot, { borderColor: colors.bellBg }]} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default React.memo(DashboardHeader);

const styles = StyleSheet.create({
  sponsor: { position: 'absolute', bottom: 0, right: 16, fontSize: 10 },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rs(14),
    paddingBottom: rs(8),
    gap: rs(8),
  },
  leftProfile: {
    flex: 1,
    minWidth: 0,
  },
  leftProfileTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
  },
  avatar: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    backgroundColor: '#E2E8F0',
    flexShrink: 0,
  },
  avatarFallback: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarInitials: {
    fontSize: fs(13),
    fontWeight: '700',
  },
  greetingWrap: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  greetingText: {
    fontSize: fs(12),
    fontWeight: '600',
    lineHeight: fs(16),
  },
  nameText: {
    fontSize: fs(16),
    fontWeight: '700',
    lineHeight: fs(20),
    marginTop: 1,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    flexShrink: 0,
  },
  pointsBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: rs(9),
    paddingVertical: rs(5),
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  pointsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
  },
  pointsTextCol: {
    justifyContent: 'center',
  },
  pointsLabel: {
    fontSize: fs(11),
    fontWeight: '600',
    lineHeight: fs(14),
  },
  pointsValue: {
    fontSize: fs(13),
    fontWeight: '700',
    lineHeight: fs(16),
  },
  pillDivider: {
    width: 1,
    height: rs(22),
    marginHorizontal: rs(7),
  },
  companyLogoWrap: {
    width: rs(54),
    height: rs(25),
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyLogo: {
    width: rs(54),
    height: rs(25),
  },
  companyFallback: {
    width: rs(26),
    height: rs(26),
    borderRadius: rs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellButton: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  unreadDot: {
    position: 'absolute',
    top: rs(8),
    right: rs(9),
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
  },
});
