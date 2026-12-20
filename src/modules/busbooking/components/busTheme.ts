import { useAppTheme } from "../../../theme/ThemeContext";

const light = {
  canvas: "#F6F6F6",
  surface: "#FFFFFF",
  soft: "#EFEFEF",
  line: "#DEDEDE",
  ink: "#171717",
  secondary: "#555555",
  muted: "#737373",
  action: "#C8102E",
  actionFill: "#C8102E",
  onAction: "#FFFFFF",
  disabled: "#696969",
  success: "#096849",
  successSoft: "#E5F6EF",
  warning: "#915300",
  warningSoft: "#FFF2D9",
};

const dark: typeof light = {
  canvas: "#000000",
  surface: "#171717",
  soft: "#292929",
  line: "#383838",
  ink: "#FAFAFA",
  secondary: "#CCCCCC",
  muted: "#A3A3A3",
  action: "#FF6479",
  actionFill: "#D31637",
  onAction: "#FFFFFF",
  disabled: "#616161",
  success: "#76DFB6",
  successSoft: "#12372B",
  warning: "#FFCA72",
  warningSoft: "#392B17",
};

export function createBusStyles<T>(build: (palette: typeof light) => T) {
  const day = { palette: light, styles: build(light) };
  const night = { palette: dark, styles: build(dark) };
  return function useBusStyles() {
    return useAppTheme().isDark ? night : day;
  };
}
