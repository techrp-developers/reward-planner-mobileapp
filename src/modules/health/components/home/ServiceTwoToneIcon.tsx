import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

export type HealthServiceIconId =
  | 'labs'
  | 'gym'
  | 'wellness'
  | 'consultancy'
  | 'insurance'
  | 'more';

interface Props {
  id: HealthServiceIconId;
  boxSize?: number;
  iconSize?: number;
}

const SERVICE_THEMES: Record<
  HealthServiceIconId,
  { bg: string; stroke: string; fill: string }
> = {
  labs: { bg: '#A7ECF3', stroke: '#006875', fill: '#4FD3E1' },
  gym: { bg: '#FFE1D0', stroke: '#B54116', fill: '#FDBE9B' },
  wellness: { bg: '#DCE8DD', stroke: '#35533E', fill: '#A8C8AE' },
  consultancy: { bg: '#E1DDFB', stroke: '#43389E', fill: '#C4B9F6' },
  insurance: { bg: '#D7E5FC', stroke: '#1E54B7', fill: '#A8C6FA' },
  more: { bg: '#ECEEEB', stroke: '#263029', fill: '#D8DDD7' },
};

/** Renders the two-tone 24px-grid line icon inside a pastel squircle tile. */
export default function ServiceTwoToneIcon({
  id,
  boxSize = 56,
  iconSize = 28,
}: Props) {
  const { bg, stroke, fill } = SERVICE_THEMES[id];
  const borderRadius = Math.round(boxSize * 0.285);

  const renderPaths = () => {
    switch (id) {
      case 'labs':
        return (
          <>
            <Path
              d="M7.3 14.5h9.4l1.7 3.2A1.8 1.8 0 0 1 16.8 20H7.2a1.8 1.8 0 0 1-1.6-2.3l1.7-3.2z"
              fill={fill}
              stroke="none"
            />
            <Line
              x1="9"
              y1="3.5"
              x2="15"
              y2="3.5"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
            <Path
              d="M10 3.5v5.1L5.6 17.7A1.8 1.8 0 0 0 7.2 20h9.6a1.8 1.8 0 0 0 1.6-2.3L14 8.6V3.5"
              fill="none"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Line
              x1="7.4"
              y1="14.5"
              x2="16.6"
              y2="14.5"
              stroke={stroke}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
            <Circle cx="10.4" cy="17.2" r="0.85" fill={stroke} stroke="none" />
            <Circle cx="13.8" cy="16.7" r="0.65" fill={stroke} stroke="none" />
          </>
        );

      case 'gym':
        return (
          <>
            <Line
              x1="2.5"
              y1="12"
              x2="4"
              y2="12"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
            <Rect
              x="4"
              y="8.5"
              width="2.5"
              height="7"
              rx="1"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <Rect
              x="6.5"
              y="6.5"
              width="2.5"
              height="11"
              rx="1"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <Line
              x1="9"
              y1="12"
              x2="15"
              y2="12"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
            <Rect
              x="15"
              y="6.5"
              width="2.5"
              height="11"
              rx="1"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <Rect
              x="17.5"
              y="8.5"
              width="2.5"
              height="7"
              rx="1"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <Line
              x1="20"
              y1="12"
              x2="21.5"
              y2="12"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
          </>
        );

      case 'wellness':
        return (
          <>
            <Path
              d="M12 19.2c-4.5 0-7-2.2-7-6 3.5 0 5.8 1.8 7 6z"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M12 19.2c4.5 0 7-2.2 7-6-3.5 0-5.8 1.8-7 6z"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M12 19.2c-2.2-2.2-2.2-6 0-9.2 2.2 3.2 2.2 7 0 9.2z"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Line
              x1="12"
              y1="4.5"
              x2="12"
              y2="6.6"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
            <Line
              x1="8.3"
              y1="5.8"
              x2="9.3"
              y2="7.5"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
            <Line
              x1="15.7"
              y1="5.8"
              x2="14.7"
              y2="7.5"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
          </>
        );

      case 'consultancy':
        return (
          <>
            <Path
              d="M16.5 9.5h2A2.5 2.5 0 0 1 21 12v3.5a2.5 2.5 0 0 1-2.5 2.5H18l-2 2v-2h-4a2.5 2.5 0 0 1-2.3-1.5"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M5.5 4.5h9A2.5 2.5 0 0 1 17 7v4.5A2.5 2.5 0 0 1 14.5 14H8.8L5.5 16.8V14A2.5 2.5 0 0 1 3 11.5V7a2.5 2.5 0 0 1 2.5-2.5z"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx="7.4" cy="9.3" r="0.85" fill={stroke} stroke="none" />
            <Circle cx="10" cy="9.3" r="0.85" fill={stroke} stroke="none" />
            <Circle cx="12.6" cy="9.3" r="0.85" fill={stroke} stroke="none" />
          </>
        );

      case 'insurance':
        return (
          <>
            <Path
              d="M12 3.2L4.8 6.4v5.1c0 4.5 3.1 8.5 7.2 9.9 4.1-1.4 7.2-5.4 7.2-9.9V6.4L12 3.2z"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Line
              x1="12"
              y1="9.2"
              x2="12"
              y2="14.8"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
            <Line
              x1="9.2"
              y1="12"
              x2="14.8"
              y2="12"
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
          </>
        );

      case 'more':
        return (
          <>
            <Rect
              x="4.5"
              y="4.5"
              width="6"
              height="6"
              rx="1.5"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <Rect
              x="13.5"
              y="4.5"
              width="6"
              height="6"
              rx="1.5"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <Rect
              x="4.5"
              y="13.5"
              width="6"
              height="6"
              rx="1.5"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            <Rect
              x="13.5"
              y="13.5"
              width="6"
              height="6"
              rx="1.5"
              fill={fill}
              stroke={stroke}
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
          </>
        );
    }
  };

  return (
    <View
      style={[
        styles.squircle,
        {
          width: boxSize,
          height: boxSize,
          borderRadius,
          backgroundColor: bg,
        },
      ]}
    >
      <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24">
        {renderPaths()}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  squircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
