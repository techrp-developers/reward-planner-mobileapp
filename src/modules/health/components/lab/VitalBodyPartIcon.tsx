import React from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

export type VitalBodyPartId =
  | 'blood'
  | 'heart'
  | 'kidney'
  | 'liver'
  | 'thyroid'
  | 'hormonal'
  | 'nutrition'
  | 'bone'
  | 'immunity'
  | 'aerobic'
  | 'genetics'
  | 'gut';

interface Props {
  id: VitalBodyPartId;
  size?: number;
}

/** Simple, unique, calm-palette SVG icons (no red) for Vital Body Parts. */
export default function VitalBodyPartIcon({ id, size = 40 }: Props) {
  const renderIcon = () => {
    switch (id) {
      case 'blood':
        return (
          <>
            <Defs>
              <LinearGradient id="vbBlood" x1="20%" y1="10%" x2="80%" y2="90%">
                <Stop offset="0%" stopColor="#FDBA74" />
                <Stop offset="100%" stopColor="#EA580C" />
              </LinearGradient>
            </Defs>
            <Path
              d="M24 7C24 7 12.5 20.2 12.5 28.4C12.5 34.8 17.6 40 24 40C30.4 40 35.5 34.8 35.5 28.4C35.5 20.2 24 7 24 7Z"
              fill="url(#vbBlood)"
            />
            <Path
              d="M18.6 24.5C17.5 26.8 17.4 29.6 18.4 31.8"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth={2.2}
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'heart':
        return (
          <>
            <Defs>
              <LinearGradient id="vbHeart" x1="15%" y1="10%" x2="85%" y2="95%">
                <Stop offset="0%" stopColor="#38BDF8" />
                <Stop offset="100%" stopColor="#0284C7" />
              </LinearGradient>
            </Defs>
            <Path
              d="M24 39.5C24 39.5 9.5 30.8 9.5 20.2C9.5 14.9 13.7 10.8 18.8 10.8C21.5 10.8 23.3 12.1 24 13.7C24.7 12.1 26.5 10.8 29.2 10.8C34.3 10.8 38.5 14.9 38.5 20.2C38.5 30.8 24 39.5 24 39.5Z"
              fill="url(#vbHeart)"
            />
            <Path
              d="M15.4 17.5C14.2 19 13.8 21.1 14.3 23.2"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth={2.2}
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'kidney':
        return (
          <>
            <Defs>
              <LinearGradient id="vbKidney" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FCD34D" />
                <Stop offset="100%" stopColor="#D97706" />
              </LinearGradient>
            </Defs>
            <Path
              d="M19.8 23.5C21.5 24.4 21.8 28.5 21.8 38M28.2 23.5C26.5 24.4 26.2 28.5 26.2 38"
              stroke="#94A3B8"
              strokeWidth={2.1}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M16 12.5C11 12.5 8 17 8 23C8 29 11 33.5 16 33.5C18.3 33.5 19.8 31.9 19.8 29.5C19.8 27.8 18.5 26.6 18.5 23C18.5 19.4 19.8 18.2 19.8 16.5C19.8 14.1 18.3 12.5 16 12.5Z"
              fill="url(#vbKidney)"
            />
            <Path
              d="M32 12.5C37 12.5 40 17 40 23C40 29 37 33.5 32 33.5C29.7 33.5 28.2 31.9 28.2 29.5C28.2 27.8 29.5 26.6 29.5 23C29.5 19.4 28.2 18.2 28.2 16.5C28.2 14.1 29.7 12.5 32 12.5Z"
              fill="url(#vbKidney)"
            />
          </>
        );

      case 'liver':
        return (
          <>
            <Defs>
              <LinearGradient id="vbLiver" x1="10%" y1="10%" x2="90%" y2="90%">
                <Stop offset="0%" stopColor="#2DD4BF" />
                <Stop offset="100%" stopColor="#0F766E" />
              </LinearGradient>
            </Defs>
            <Path
              d="M27.5 15H38C40.5 15 41.8 16.8 41.1 19.2C39.8 23.2 36.2 25.8 31.6 26.5L26.5 27.2V15H27.5Z"
              fill="#0D9488"
            />
            <Path
              d="M7.5 24.5C7.5 17.5 13.2 13.5 21.5 13.5H28.5C29.5 13.5 30 14.2 29.8 15.4L27.2 27C26.4 30.8 22.4 35 16.8 35C11 35 7.5 30.9 7.5 24.5Z"
              fill="url(#vbLiver)"
            />
            <Path
              d="M12.8 19.5C14.5 17.8 17.2 17 20 17"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth={2}
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'thyroid':
        return (
          <>
            <Defs>
              <LinearGradient id="vbThyroid" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#C4B5FD" />
                <Stop offset="100%" stopColor="#7C3AED" />
              </LinearGradient>
            </Defs>
            <Rect x="20.5" y="8" width="7" height="32" rx="3.5" fill="#E2E8F0" />
            <Path
              d="M19.5 16.8C14.6 15.2 10.2 18.5 10.2 24.2C10.2 29.9 14.2 33.2 19.2 31.8C21.2 31.3 22 29.6 24 29.6C26 29.6 26.8 31.3 28.8 31.8C33.8 33.2 37.8 29.9 37.8 24.2C37.8 18.5 33.4 15.2 28.5 16.8C26.5 17.5 25.6 19.6 24 19.6C22.4 19.6 21.5 17.5 19.5 16.8Z"
              fill="url(#vbThyroid)"
            />
          </>
        );

      case 'hormonal':
        return (
          <>
            <Defs>
              <LinearGradient id="vbHormone" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#818CF8" />
                <Stop offset="100%" stopColor="#4F46E5" />
              </LinearGradient>
            </Defs>
            <Path
              d="M14.5 19L21 15L27.5 19V26.5L21 30.5L14.5 26.5Z"
              fill="rgba(99, 102, 241, 0.14)"
              stroke="url(#vbHormone)"
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
            <Path
              d="M27.5 19L34 15.2L39 19.8L36 27.2L27.5 26.5"
              fill="none"
              stroke="url(#vbHormone)"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M9 30.5L14.5 26.5M21 10.5V15"
              stroke="url(#vbHormone)"
              strokeWidth={2.2}
              strokeLinecap="round"
            />
            <Circle cx="21" cy="9.5" r="2.8" fill="#F59E0B" />
            <Circle cx="8.5" cy="30.8" r="2.6" fill="#4F46E5" />
            <Circle cx="36" cy="27.2" r="2.6" fill="#0EA5E9" />
          </>
        );

      case 'nutrition':
        return (
          <>
            <Defs>
              <LinearGradient id="vbLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#4ADE80" />
                <Stop offset="100%" stopColor="#15803D" />
              </LinearGradient>
            </Defs>
            <Path
              d="M24 23C18.2 22.5 14.8 17.5 16.8 11.5C22.4 12 25.4 16.8 24 23Z"
              fill="url(#vbLeaf)"
            />
            <Path
              d="M24.2 23C29.5 22.5 33.4 18 32 13C27 13.5 24.5 17.5 24.2 23Z"
              fill="#22C55E"
            />
            <Path
              d="M9.5 23.5H38.5C38.5 31.8 32.3 37.8 24 37.8C15.7 37.8 9.5 31.8 9.5 23.5Z"
              fill="#CBD5E1"
            />
            <Rect x="17.5" y="37.8" width="13" height="2.4" rx="1.2" fill="#94A3B8" />
          </>
        );

      case 'bone':
        return (
          <>
            <Defs>
              <LinearGradient id="vbBone" x1="15%" y1="15%" x2="85%" y2="85%">
                <Stop offset="0%" stopColor="#F8FAFC" />
                <Stop offset="100%" stopColor="#94A3B8" />
              </LinearGradient>
            </Defs>
            <Path
              d="M35.5 11.5C33.8 9.8 31 10 29.4 11.8C29 12.3 28.9 12.8 28.9 13.3L15.3 26.9C14.8 26.9 14.3 27 13.8 27.4C12 29 11.8 31.8 13.5 33.5C14.4 34.4 15.5 34.8 16.7 34.7C16.6 35.9 17 37 17.9 37.9C19.6 39.6 22.4 39.4 24 37.6C24.4 37.1 24.5 36.6 24.5 36.1L38.1 22.5C38.6 22.5 39.1 22.4 39.6 22C41.4 20.4 41.6 17.6 39.9 15.9C39 15 37.9 14.6 36.7 14.7C36.8 13.5 36.4 12.4 35.5 11.5Z"
              fill="url(#vbBone)"
              stroke="#64748B"
              strokeWidth={1.3}
              strokeLinejoin="round"
            />
          </>
        );

      case 'immunity':
        return (
          <>
            <Defs>
              <LinearGradient id="vbShield" x1="15%" y1="5%" x2="85%" y2="95%">
                <Stop offset="0%" stopColor="#60A5FA" />
                <Stop offset="100%" stopColor="#1D4ED8" />
              </LinearGradient>
            </Defs>
            <Path
              d="M24 7L10.5 12.8V22.8C10.5 31.5 16.3 39 24 41.2C31.7 39 37.5 31.5 37.5 22.8V12.8L24 7Z"
              fill="url(#vbShield)"
            />
            <Rect x="22" y="17.5" width="4" height="12" rx="1.6" fill="#FFFFFF" />
            <Rect x="18" y="21.5" width="12" height="4" rx="1.6" fill="#FFFFFF" />
          </>
        );

      case 'aerobic':
        return (
          <>
            <Defs>
              <LinearGradient id="vbAero" x1="15%" y1="10%" x2="85%" y2="90%">
                <Stop offset="0%" stopColor="#22D3EE" />
                <Stop offset="100%" stopColor="#00838F" />
              </LinearGradient>
            </Defs>
            <Circle cx="24" cy="24" r="15.5" fill="url(#vbAero)" />
            <Path
              d="M12.5 24H17.2L19.8 17.8L23.5 30.2L26.5 20.8L28.8 24H35.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      case 'genetics':
        return (
          <>
            <Defs>
              <LinearGradient id="vbDnaA" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#06B6D4" />
                <Stop offset="100%" stopColor="#0284C7" />
              </LinearGradient>
              <LinearGradient id="vbDnaB" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#A78BFA" />
                <Stop offset="100%" stopColor="#6D28D9" />
              </LinearGradient>
            </Defs>
            <Path
              d="M17.5 13.5H30.5M18.5 24H29.5M17.5 34.5H30.5"
              stroke="#93C5FD"
              strokeWidth={2.3}
              strokeLinecap="round"
            />
            <Path
              d="M15.5 8C15.5 16.5 32.5 16.5 32.5 24C32.5 31.5 15.5 31.5 15.5 40"
              fill="none"
              stroke="url(#vbDnaA)"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            <Path
              d="M32.5 8C32.5 16.5 15.5 16.5 15.5 24C15.5 31.5 32.5 31.5 32.5 40"
              fill="none"
              stroke="url(#vbDnaB)"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
          </>
        );

      case 'gut':
        return (
          <>
            <Defs>
              <LinearGradient id="vbGut" x1="15%" y1="10%" x2="85%" y2="90%">
                <Stop offset="0%" stopColor="#34D399" />
                <Stop offset="100%" stopColor="#059669" />
              </LinearGradient>
            </Defs>
            <Path
              d="M15.5 12.5H32.5C35.5 12.5 37.5 14.5 37.5 17.2C37.5 19.9 35.5 21.9 32.5 21.9H16.5C13.8 21.9 11.8 23.8 11.8 26.5C11.8 29.2 13.8 31.2 16.5 31.2H31.5C34 31.2 35.8 32.9 35.8 35.3C35.8 37.7 34 39.5 31.5 39.5H24"
              fill="none"
              stroke="url(#vbGut)"
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {renderIcon()}
    </Svg>
  );
}
