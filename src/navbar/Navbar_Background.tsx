import React from "react";
import {
  Animated,
  Image,
  StyleSheet,
  View,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";
import { NavbarBannerMap } from "./api/NavbarContentApi";
import { TopTab } from "./navbarConstants";


type Props = {
  activeTab: TopTab;
  banners: NavbarBannerMap;
  isDark: boolean;
};

export default function Navbar_Background({
  activeTab,
  banners,
  isDark,
}: Props) {
  const [previousTab, setPreviousTab] = React.useState<TopTab>(activeTab);
  const [failedImages, setFailedImages] = React.useState<Record<string, true>>({});
  const fade = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (previousTab === activeTab) return;

    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setPreviousTab(activeTab);
        fade.setValue(1);
      }
    });
  }, [activeTab, fade, previousTab]);

  const currentBanner = banners[activeTab];
  const previousBanner = banners[previousTab];
  // The dark scrim only exists to keep white navbar text legible over a
  // published banner photo — applying it unconditionally muddied the
  // default (no CMS image) background so it never read as pure white/dark.
  const hasVisibleImage = (banner: typeof currentBanner) =>
    Boolean(banner?.imageUrl && !failedImages[banner.imageUrl]);
  const showOverlay = hasVisibleImage(currentBanner) || hasVisibleImage(previousBanner);
  const defaultBgColor = isDark ? "#09090B" : "#FFFFFF";

  const renderLayer = (tab: TopTab, opacity?: Animated.Value | number) => {
    const banner = banners[tab];
    const imageUrl = banner?.imageUrl;
    const showImage = Boolean(imageUrl && !failedImages[imageUrl]);
    const bgColor = isDark ? defaultBgColor : banner?.bgColor ?? defaultBgColor;

    return (
      <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        {banner?.gradient && !isDark ? (
          <LinearGradient {...banner.gradient} style={StyleSheet.absoluteFill} />
        ) : bgColor !== "transparent" ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]} />
        ) : null}
        {showImage ? (
          <Image
            source={{ uri: imageUrl as string }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => {
              if (__DEV__) {
                console.log("[CMS] Navbar image failed:", imageUrl);
              }
              setFailedImages((prev) => ({
                ...prev,
                [imageUrl as string]: true,
              }));
            }}
          />
        ) : null}
      </Animated.View>
    );
  };

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: defaultBgColor }]}>
      {previousTab !== activeTab ? renderLayer(previousTab, 1) : null}
      {renderLayer(activeTab, previousTab === activeTab ? 1 : fade)}

      {/* Light mode shows the uploaded artwork exactly as designed; only
          dark mode keeps a scrim. */}
      {showOverlay && isDark ? (
        <LinearGradient
          colors={
            isDark
              ? ["rgba(0,0,0,0.72)", "rgba(0,0,0,0.78)"]
              : ["rgba(0,0,0,0.04)", "rgba(0,0,0,0.35)"]
          }
          style={StyleSheet.absoluteFill}
        />
      ) : null}

    </View>
  );
}
