import { StyleSheet } from 'react-native';

const fam = (style: any) => StyleSheet.flatten(style)?.fontFamily;

describe('iOS font patch', () => {
  beforeEach(() => jest.resetModules());

  const load = (os: 'ios' | 'android') => {
    const RN = require('react-native');
    Object.defineProperty(RN.Platform, 'OS', { configurable: true, value: os });
    require('../iosFontPatch');
    return require('react-native');
  };

  test('iOS: Manrope/unset families become Roboto, others and weight are kept', () => {
    const { withAppFont } = require('../iosFontPatch');
    expect(fam(withAppFont({ fontFamily: 'Manrope', fontWeight: '700' }))).toBe('Roboto');
    expect(StyleSheet.flatten(withAppFont([{ fontFamily: 'Manrope', fontWeight: '700' }])).fontWeight).toBe('700');
    expect(fam(withAppFont(undefined))).toBe('Roboto');
    expect(fam(withAppFont([{ fontSize: 12 }, null]))).toBe('Roboto');
    expect(fam(withAppFont({ fontFamily: 'Ionicons' }))).toBe('Ionicons');
  });

  test('iOS: Text and TextInput render through the patch, keeping statics', () => {
    const { Text, TextInput } = load('ios');
    expect((Text as any).__appFontPatched).toBe(true);
    expect((TextInput as any).__appFontPatched).toBe(true);
    expect(TextInput.State).toBeDefined();
    const el = (Text as any)({ style: { fontFamily: 'Manrope' }, children: 'x' });
    expect(fam(el.props.style)).toBe('Roboto');
  });

  test('Android: Text is not patched', () => {
    const { Text } = load('android');
    expect((Text as any).__appFontPatched).toBeUndefined();
  });
});
