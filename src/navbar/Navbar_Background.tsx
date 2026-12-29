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
  onError?: (url: string) => void;
  onLoad?: (url: string) => void;
};

export default function Navbar_Background({
  activeTab,
  banners,
  isDark, onError, onLoad,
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

  const defaultBgColor = isDark ? "#09090B" : "#FFFFFF";

  const renderLayer = (tab: TopTab, opacity?: Animated.Value | number) => {
    const banner = banners[tab];
    const imageUrl = banner?.imageUrl;
    const showImage = Boolean(imageUrl && !failedImages[imageUrl]);
    // Dark mode shows the CMS colour / gradient / image exactly as light mode.
    const bgColor = banner?.bgColor ?? defaultBgColor;

    return (
      <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        {banner?.gradient ? (
          <LinearGradient {...banner.gradient} style={StyleSheet.absoluteFill} />
        ) : bgColor !== "transparent" ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]} />
        ) : null}
        {showImage ? (
          <Image
            source={{ uri: imageUrl as string }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onLoad={() => onLoad?.(imageUrl as string)}
            onError={() => {
              onError?.(imageUrl as string);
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
        {banner?.scrim ? <View style={[StyleSheet.absoluteFill, { backgroundColor: banner.scrim }]} /> : null}
      </Animated.View>
    );
  };

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: defaultBgColor }]}>
      {previousTab !== activeTab ? renderLayer(previousTab, 1) : null}
      {renderLayer(activeTab, previousTab === activeTab ? 1 : fade)}


    </View>
  );
}
