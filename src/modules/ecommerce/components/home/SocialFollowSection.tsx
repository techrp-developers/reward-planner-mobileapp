import React, { memo, useCallback } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { useAppTheme } from '../../../../theme/ThemeContext';
import { fs, hitSlop, rs } from '../../../../utils/responsive';

export type SocialChannelId = 'instagram' | 'linkedin';

export const REWARDS_PLANNERS_SOCIAL_CHANNELS: ReadonlyArray<{
  id: SocialChannelId;
  label: string;
  url: string;
}> = [
  {
    id: 'instagram',
    label: 'Follow Reward Planners on Instagram',
    url: 'https://www.instagram.com',
  },
  {
    id: 'linkedin',
    label: 'Follow Reward Planners on LinkedIn',
    url: 'https://www.linkedin.com',
  },
];

const InstagramIcon = memo(() => (
  <Svg width={30} height={30} viewBox="0 0 24 24">
    <Defs>
      <SvgLinearGradient id="rp-ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#FEDA75" />
        <Stop offset="25%" stopColor="#FA7E1E" />
        <Stop offset="55%" stopColor="#D62976" />
        <Stop offset="80%" stopColor="#962FBF" />
        <Stop offset="100%" stopColor="#4F5BD5" />
      </SvgLinearGradient>
    </Defs>
    <Rect x={1} y={1} width={22} height={22} rx={6} fill="url(#rp-ig-grad)" />
    <Rect
      x={4.8}
      y={4.8}
      width={14.4}
      height={14.4}
      rx={4.2}
      fill="none"
      stroke="#FFFFFF"
      strokeWidth={1.7}
    />
    <Circle
      cx={12}
      cy={12}
      r={3.5}
      fill="none"
      stroke="#FFFFFF"
      strokeWidth={1.7}
    />
    <Circle cx={16.1} cy={7.9} r={1.05} fill="#FFFFFF" />
  </Svg>
));

const LinkedInIcon = memo(() => (
  <Svg width={30} height={30} viewBox="0 0 24 24">
    <Rect x={1} y={1} width={22} height={22} rx={3.5} fill="#0A66C2" />
    <Circle cx={6.7} cy={7.2} r={1.35} fill="#FFFFFF" />
    <Rect x={5.55} y={9.8} width={2.3} height={8.7} rx={0.4} fill="#FFFFFF" />
    <Path
      d="M10.1 9.8h2.2v1.22c.46-.75 1.38-1.45 2.75-1.45 2.28 0 3.7 1.48 3.7 4.25v4.68h-2.32v-4.2c0-1.56-.56-2.55-1.88-2.55-1.15 0-2.13.78-2.13 2.55v4.2H10.1V9.8z"
      fill="#FFFFFF"
    />
  </Svg>
));

function SocialFollowSection() {
  const { isDark, theme } = useAppTheme();
  const titleColor = isDark ? theme.text : '#222528';
  const handleColor = isDark ? theme.secondaryText : '#3F3F46';

  const openChannel = useCallback((url: string) => {
    Linking.openURL(url).catch(() => undefined);
  }, []);

  return (
    <View
      testID="social-follow-section"
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <Text style={[styles.heading, { color: titleColor }]} accessibilityRole="header">
        Get the latest from Reward Planners
      </Text>
      <Text style={[styles.handle, { color: handleColor }]}>@rewardplanners</Text>

      <View style={styles.iconsRow}>
        {REWARDS_PLANNERS_SOCIAL_CHANNELS.map((channel) => (
          <TouchableOpacity
            key={channel.id}
            testID={`social-btn-${channel.id}`}
            onPress={() => openChannel(channel.url)}
            activeOpacity={0.7}
            hitSlop={hitSlop(12)}
            accessibilityRole="button"
            accessibilityLabel={channel.label}
            style={styles.iconBtn}
          >
            {channel.id === 'instagram' ? <InstagramIcon /> : <LinkedInIcon />}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingTop: rs(26),
    paddingBottom: rs(44),
    paddingHorizontal: rs(20),
    alignItems: 'center',
  },
  heading: {
    fontSize: fs(20),
    lineHeight: fs(26),
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  handle: {
    marginTop: rs(4),
    fontSize: fs(13.5),
    lineHeight: fs(18),
    fontWeight: '500',
    textAlign: 'center',
  },
  iconsRow: {
    marginTop: rs(22),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(52),
  },
  iconBtn: {
    width: rs(40),
    height: rs(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default memo(SocialFollowSection);
