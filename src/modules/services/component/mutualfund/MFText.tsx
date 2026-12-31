import React from 'react';
import { Text as NativeText, TextInput as NativeInput, type TextProps, type TextInputProps } from 'react-native';

const font = { fontFamily: 'Roboto' };

export function Text({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[font, style]} />;
}

export function TextInput({ style, ...props }: TextInputProps) {
  return <NativeInput {...props} style={[font, style]} />;
}
