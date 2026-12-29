import React, { createContext, useContext, useState } from 'react';
import { Pressable, Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../theme/ThemeContext';

function useExclusions() {
  return useState<string[]>([]);
}
const ProductSelection = createContext<ReturnType<typeof useExclusions> | null>(
  null,
);
export function ProductSelectionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useExclusions();
  return (
    <ProductSelection.Provider value={state}>
      {children}
    </ProductSelection.Provider>
  );
}

export function useCartSelection(keys: string[], products = false) {
  const local = useExclusions();
  const shared = useContext(ProductSelection);
  const [excluded, setExcluded] = products && shared ? shared : local;
  const checked = (key: string) => !excluded.includes(key);
  const count = keys.filter(checked).length;
  const all = count === keys.length;
  const toggle = (key: string) =>
    setExcluded(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key],
    );
  const toggleAll = () => setExcluded(all ? keys : []);
  return { checked, count, all, toggle, toggleAll };
}

export function CartCheck({
  checked,
  onPress,
  label,
  iconOnly = false,
  mixed = false,
}: {
  checked: boolean;
  onPress: () => void;
  label: string;
  iconOnly?: boolean;
  mixed?: boolean;
}) {
  const { theme, isDark } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: mixed ? 'mixed' : checked }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        ...(iconOnly
          ? {
              position: 'absolute' as const,
              top: 0,
              right: 0,
              width: 44,
              justifyContent: 'center' as const,
              zIndex: 1,
            }
          : { paddingHorizontal: 16 }),
        gap: 9,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon
        size={23}
        color={
          checked || mixed
            ? isDark
              ? '#BCA7FF'
              : '#6042B5'
            : theme.secondaryText
        }
        name={
          mixed
            ? 'minus-circle'
            : checked
            ? 'check-circle'
            : 'checkbox-blank-circle-outline'
        }
      />
      {!iconOnly && (
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export function SelectAll({
  selection,
  total,
}: {
  selection: ReturnType<typeof useCartSelection>;
  total: number;
}) {
  return (
    <CartCheck
      checked={selection.all}
      mixed={!selection.all && selection.count > 0}
      onPress={selection.toggleAll}
      label={'Select all (' + selection.count + ' of ' + total + ' selected)'}
    />
  );
}
