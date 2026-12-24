/**
 * iOS font parity with Android.
 *
 * The app styles text with `fontFamily: 'Manrope'`, but no Manrope font is
 * bundled, so each platform silently falls back to its system font: Roboto on
 * Android, San Francisco on iOS. San Francisco is wider, so buttons, badges and
 * labels that fit on Android wrap or look squeezed on iPhone.
 *
 * On iOS this makes <Text> and <TextInput> use the bundled Roboto
 * (ios/RewardsPlanners/Fonts) wherever the style asks for Manrope or for no
 * family at all, so layouts match Android. Any other explicit fontFamily (icon
 * fonts, etc.) is left alone. Android is untouched.
 *
 * Must be imported before anything renders (first import in index.js).
 */
import React from 'react';
import { Platform, StyleSheet } from 'react-native';

export const IOS_APP_FONT = 'Roboto';
const REPLACED_FAMILIES = new Set([undefined, null, '', 'Manrope']);

type AnyStyle = Parameters<typeof StyleSheet.flatten>[0];

export const withAppFont = (style: AnyStyle) => {
  const flat = StyleSheet.flatten(style) as { fontFamily?: string | null } | undefined;
  return REPLACED_FAMILIES.has(flat?.fontFamily) ? [style, { fontFamily: IOS_APP_FONT }] : style;
};

const patchDefaultExport = (mod: { default: any }, displayName: string) => {
  const Original = mod.default;
  if (!Original || Original.__appFontPatched) return;
  const Patched = (props: any) => <Original {...props} style={withAppFont(props.style)} />;
  Patched.displayName = displayName;
  Patched.__appFontPatched = true;
  // Keep statics such as TextInput.State.
  Object.keys(Original).forEach(key => {
    if (!(key in Patched)) (Patched as any)[key] = Original[key];
  });
  mod.default = Patched;
};

if (Platform.OS === 'ios') {
  patchDefaultExport(require('react-native/Libraries/Text/Text'), 'Text');
  patchDefaultExport(require('react-native/Libraries/Components/TextInput/TextInput'), 'TextInput');
}
