import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import type { MindTopicId } from '../constants/wellnessData';
import { useWellnessTheme } from '../constants/wellnessTheme';

interface MindTopicIconProps {
  topicId: MindTopicId;
  size?: number;
}

export function MindTopicIcon({ topicId, size = 20 }: MindTopicIconProps) {
  const w = useWellnessTheme();
  const stroke = w.isDark ? '#F4F4F5' : '#111827';
  const secondaryStroke = w.isDark ? '#A1A1AA' : '#4B5563';

  if (topicId === 'work-stress') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M4.5 9.8C4.5 8.4 5.6 7.3 7 7.3H17C18.4 7.3 19.5 8.4 19.5 9.8V17.3C19.5 18.7 18.4 19.8 17 19.8H7C5.6 19.8 4.5 18.7 4.5 17.3V9.8Z"
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M9.2 7.3V5.8C9.2 4.8 10 4 11 4H13C14 4 14.8 4.8 14.8 5.8V7.3"
          stroke={secondaryStroke}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M4.8 12.2C8.5 14 15.5 14 19.2 12.2"
          stroke={secondaryStroke}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (topicId === 'anxiety') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle
          cx="12"
          cy="7.2"
          r="2.6"
          stroke={secondaryStroke}
          strokeWidth={1.6}
        />
        <Path
          d="M4.2 13.6C6.8 11.4 9.4 11.4 12 13.6C14.6 15.8 17.2 15.8 19.8 13.6"
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M6.2 18.1C8.3 16.4 10.2 16.4 12 18.1C13.8 19.8 15.7 19.8 17.8 18.1"
          stroke={secondaryStroke}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (topicId === 'sleep') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M17.8 14.6C16.7 15.1 15.4 15.3 14.1 15.1C10.5 14.5 8.1 11.1 8.7 7.5C8.9 6.2 9.5 5.1 10.4 4.2C7 4.8 4.5 7.8 4.5 11.4C4.5 15.5 7.8 18.8 11.9 18.8C14.8 18.8 17.3 17.1 18.4 14.6C18.2 14.6 18 14.6 17.8 14.6Z"
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx="16.8" cy="7.2" r="1.1" fill={secondaryStroke} />
      </Svg>
    );
  }

  if (topicId === 'burnout') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6.5 15.5C6.5 12.5 9 10 12 10C15 10 17.5 12.5 17.5 15.5"
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Path
          d="M4 16.8H20"
          stroke={stroke}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Path
          d="M12 5.2V7.2"
          stroke={secondaryStroke}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Path
          d="M7.2 7.3L8.5 8.6"
          stroke={secondaryStroke}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Path
          d="M16.8 7.3L15.5 8.6"
          stroke={secondaryStroke}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (topicId === 'relationships') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle
          cx="9.5"
          cy="12"
          r="5"
          stroke={secondaryStroke}
          strokeWidth={1.6}
        />
        <Circle
          cx="14.5"
          cy="12"
          r="5"
          stroke={stroke}
          strokeWidth={1.6}
        />
        <Circle cx="12" cy="12" r="1.15" fill={stroke} />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle
        cx="12"
        cy="12"
        r="8.2"
        stroke={stroke}
        strokeWidth={1.6}
      />
      <Path
        d="M15.4 8.6L13.3 13.3L8.6 15.4L10.7 10.7L15.4 8.6Z"
        stroke={secondaryStroke}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M15.4 8.6L13.3 13.3L10.7 10.7L15.4 8.6Z"
        fill={stroke}
      />
      <Circle cx="12" cy="12" r="0.9" fill={stroke} />
    </Svg>
  );
}
