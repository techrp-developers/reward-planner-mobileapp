import React from "react";
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { rs } from "../utils/responsive";

type FeedScroll = { y: Animated.Value; lightSurface: boolean };

type NavbarState = {
  headerHeight: number;
  setHeaderHeight: (height: number) => void;
  activeScroll: FeedScroll | null;
  setActiveScroll: React.Dispatch<React.SetStateAction<FeedScroll | null>>;
};

const NavbarScrollContext = React.createContext<NavbarState>({
  headerHeight: 0,
  setHeaderHeight: () => {},
  activeScroll: null,
  setActiveScroll: () => {},
});

export const NavbarScrollProvider = ({ children }: { children: React.ReactNode }) => {
  const [headerHeight, setHeaderHeight] = React.useState(rs(110));
  const [activeScroll, setActiveScroll] = React.useState<FeedScroll | null>(null);
  const value = React.useMemo(
    () => ({ headerHeight, setHeaderHeight, activeScroll, setActiveScroll }),
    [headerHeight, activeScroll],
  );
  return <NavbarScrollContext.Provider value={value}>{children}</NavbarScrollContext.Provider>;
};

export const useNavbarLayout = () => React.useContext(NavbarScrollContext);

// Each list owns its offset, including while frozen in the module stack.
// Standalone service and payment routes have no navbar and need no spacer.
export function useNavbarScroll() {
  const { headerHeight, setActiveScroll } = useNavbarLayout();
  const focused = useIsFocused();
  const scrollY = React.useRef(new Animated.Value(0)).current;
  // Only switch label and status bar contrast near the midpoint of the fade.
  const lightSurface = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!focused) return;
    setActiveScroll({ y: scrollY, lightSurface: lightSurface.current });
    return () => setActiveScroll(current => current?.y === scrollY ? null : current);
  }, [focused, scrollY, setActiveScroll]);

  const onScroll = React.useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    {
      useNativeDriver: true,
      listener: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (!headerHeight) return;
        const next = nativeEvent.contentOffset.y >= headerHeight * (lightSurface.current ? 0.62 : 0.68);
        if (next === lightSurface.current) return;
        lightSurface.current = next;
        setActiveScroll(current => current?.y === scrollY ? { y: scrollY, lightSurface: next } : current);
      },
    },
  ), [scrollY, headerHeight, setActiveScroll]);
  return { scrollY, onScroll, headerHeight };
}
