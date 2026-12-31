import MFBottomBar from '../MFBottomBar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabsInset } from '../../../../../bottombar/BottomTabsInsetContext';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useServicesTheme } from '../../../utils/useServicesTheme';
import { toMFError } from '../../../api/MutualFundInvestAPI';

import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../../navigation/type';
const sections = ['Explore', 'Dashboard', 'SIPs', 'Watchlist'] as const;
type Section = (typeof sections)[number];
function Sections({ active }: { active: Section }) {
  const nav = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { colors: c } = useMF();
  return (
    <View style={{ borderBottomWidth: 1, borderColor: c.border }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingHorizontal: 18,
          gap: 18,
        }}
      >
        {sections.map(label => (
          <TouchableOpacity
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: active === label }}
            onPress={() => {
              if (active === label) return;
              if (label === 'Watchlist') nav.navigate('MFSchemes', { view: 'saved' });
              else if (label === 'Explore') nav.navigate('MFInvestHome');
              else if (label === 'SIPs') nav.navigate('MFSips');
              else nav.navigate('MFPortfolio');
            }}
            style={{
              paddingVertical: 13,
              paddingHorizontal: 4,
              borderBottomWidth: 3,
              borderColor: active === label ? c.textStrong : 'transparent',
            }}
          >
            <Text
              style={{ fontSize: 14, fontWeight: '700', color: active === label ? c.textStrong : c.muted }}
            >
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}
export function FundMark({ name }: { name: string }) {
  const tone = ['#087D70', '#5A59AF', '#AC582B', '#2669AD'][name.charCodeAt(0) % 4] || '#087D70';
  return (
    <View
      style={{
        height: 33,
        width: 33,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone,
      }}
    >
      <Text style={{ fontWeight: '800', color: '#fff', fontSize: 13 }}>
        {name
          .split(/\s+/)
          .slice(0, 2)
          .map(x => x[0])
          .join('')
          .toUpperCase()}
      </Text>
    </View>
  );
}
export function Performance({ value }: { value?: number | null }) {
  const { colors: c } = useMF();
  return (
    <Text
      style={{
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
        fontSize: 16,
        color: value == null || value === 0 ? c.muted : value > 0 ? c.primary : c.loss,
      }}
    >
      {value == null ? 'NA' : (value > 0 ? '+' : '') + value.toFixed(2) + '%'}
    </Text>
  );
}

export const useMF = () => {
  const t = useServicesTheme();
  return React.useMemo(
    () => ({
      ...t,
      colors: {
        ...t.colors,
        primary: t.isDark ? '#05BE96' : '#008366',
        loss: t.isDark ? '#FF6548' : '#C64631',
        background: t.isDark ? '#07090A' : '#FFFFFF',
        surface: t.isDark ? '#17191A' : '#FAFBFC',
        surfaceAlt: t.isDark ? '#1D2021' : '#F3F5F7',
        text: t.isDark ? '#F1F3F5' : '#242931',
        textStrong: t.isDark ? '#F4F5F7' : '#20242C',
        muted: t.isDark ? '#A1A6A8' : '#666D77',
        subtle: t.isDark ? '#9CA2A5' : '#69727F',
        primarySoft: t.isDark ? '#10261F' : '#E5F7F0',
        border: t.isDark ? '#303334' : '#E1E4E8',
        divider: t.isDark ? '#25292B' : '#E6E8EC',
      },
    }),
    [t],
  );
};

/** Page frame: back arrow, title, optional pull-to-refresh. */
export function MFScreen({
  title,
  children,
  section,
  activity = false,
  headerAction,
  subtitle,
  onRefresh,
  refreshing,
  footer,
  scroll = true,
}: {
  title: string;
  section?: Section;
  activity?: boolean;
  headerAction?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  footer?: React.ReactNode;
  scroll?: boolean;
}) {
  const t = useMF();
  // The app's bottom tab bar overlays Services screens; clear it when shown,
  // otherwise clear the system navigation bar / home indicator.
  const tabInset = useBottomTabsInset();
  const { bottom: safeBottom, top } = useSafeAreaInsets();
  const nav = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const c = t.colors;
  const showBar = !footer && (!!section || activity);
  const bottomInset = showBar ? 0 : tabInset > 0 ? tabInset : safeBottom;
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[s.content, !footer && { paddingBottom: 32 + bottomInset }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={t.colors.primary} />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[s.content, s.flex, !footer && { paddingBottom: 16 + bottomInset }]}>{children}</View>
  );
  return (
    <View style={[s.flex, { backgroundColor: t.colors.background }]}>
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} backgroundColor={c.background} />
      <View style={{ paddingTop: top, backgroundColor: subtitle ? c.surface : c.background }}>
        <View
          style={{
            minHeight: 60,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 16,
          }}
        >
          <TouchableOpacity
            accessibilityLabel="Back"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => nav.goBack()}
            style={
              section
                ? {
                    height: 36,
                    width: 36,
                    backgroundColor: c.primarySoft,
                    borderRadius: 18,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }
                : undefined
            }
          >
            <Icon name="chevron-left" size={28} color={section ? c.primary : c.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={1}
              style={{ fontSize: section ? 19 : 16, fontWeight: '700', color: c.textStrong }}
            >
              {title}
            </Text>
            {subtitle}
          </View>
          {headerAction}
          {(section || subtitle) && (
            <TouchableOpacity
              hitSlop={7}
              accessibilityLabel="Search funds"
              onPress={() => nav.push('MFSchemes', { view: 'name' })}
            >
              <Icon name="magnify" color={c.text} size={27} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      {section && <Sections active={section} />}
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {body}
        {footer ? (
          <View
            style={[
              s.footer,
              {
                borderTopColor: t.colors.divider,
                backgroundColor: t.colors.background,
                paddingBottom: 16 + bottomInset,
              },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
      {showBar && <MFBottomBar active={activity ? 'MFActivity' : 'MFInvestHome'} />}
    </View>
  );
}

export const Card = ({
  children,
  onPress,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: object;
}) => {
  const t = useMF();
  const Wrapper: any = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      activeOpacity={0.85}
      onPress={onPress}
      style={[s.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }, style]}
    >
      {children}
    </Wrapper>
  );
};

export const H = ({ children }: { children: React.ReactNode }) => {
  const t = useMF();
  return <Text style={[s.h, { color: t.colors.textStrong }]}>{children}</Text>;
};

export const Muted = ({ children, style }: { children: React.ReactNode; style?: object }) => {
  const t = useMF();
  return <Text style={[s.muted, { color: t.colors.muted }, style]}>{children}</Text>;
};

export const Btn = ({
  label,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger';
}) => {
  const t = useMF();
  const off = disabled || loading;
  const bg = variant === 'primary' ? t.colors.primary : variant === 'danger' ? '#DC2626' : 'transparent';
  const color =
    variant === 'outline' ? t.colors.primary : variant === 'primary' && t.isDark ? '#0D2623' : '#FFFFFF';
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={off}
      activeOpacity={0.85}
      style={[
        s.btn,
        {
          backgroundColor: bg,
          borderColor: variant === 'outline' ? t.colors.primary : bg,
          opacity: off ? 0.55 : 1,
        },
      ]}
    >
      {loading ? <ActivityIndicator color={color} /> : <Text style={[s.btnText, { color }]}>{label}</Text>}
    </TouchableOpacity>
  );
};

export const Field = ({
  label,
  error,
  ...rest
}: { label: string; error?: string | null } & TextInputProps) => {
  const t = useMF();
  return (
    <View style={s.field}>
      <Text style={[s.label, { color: t.colors.muted }]}>{label}</Text>
      <TextInput
        placeholderTextColor={t.colors.subtle}
        {...rest}
        style={[
          s.input,
          {
            color: t.colors.text,
            backgroundColor: t.colors.surface,
            borderColor: error ? '#DC2626' : t.colors.border,
          },
        ]}
      />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
};

/** Single-choice chips, e.g. gender or payment mode. */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | null | undefined;
  onChange: (v: T) => void;
}) {
  const t = useMF();
  return (
    <View style={s.chips}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <TouchableOpacity
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[
              s.chip,
              {
                borderColor: on ? t.colors.primary : t.colors.border,
                backgroundColor: on ? t.colors.primarySoft : t.colors.surface,
              },
            ]}
          >
            <Text
              style={{
                color: on ? t.colors.primary : t.colors.text,
                fontWeight: on ? '700' : '500',
                fontSize: 13,
              }}
            >
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const TONES: Record<string, string> = {
  good: '#16A34A',
  warn: '#D97706',
  bad: '#DC2626',
  info: '#2563EB',
};
const toneFor = (status: string) => {
  if (/^(ACTIVE|DONE|SUCCESS|APPROVED|SUBMITTED|REGISTERED)$/.test(status)) return 'good';
  if (/FAIL|REJECT|CANCEL/.test(status)) return 'bad';
  if (/PENDING|SUBMITTING|UNKNOWN|VERIFYING|INITIATED|AWAITING|LOCKED/.test(status)) return 'warn';
  return 'info';
};
export const Pill = ({ status, label }: { status: string; label?: string }) => {
  const c = TONES[toneFor(status)];
  return (
    <View style={[s.pill, { backgroundColor: `${c}1F` }]}>
      <Text style={{ color: c, fontSize: 11, fontWeight: '700' }}>
        {(label ?? status).replace(/_/g, ' ')}
      </Text>
    </View>
  );
};

export const Row = ({ k, v }: { k: string; v?: string | null }) => {
  const t = useMF();
  if (!v) return null;
  return (
    <View style={s.row}>
      <Text style={[s.muted, { color: t.colors.muted }]}>{k}</Text>
      <Text style={[s.rowV, { color: t.colors.text }]}>{v}</Text>
    </View>
  );
};

export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <View style={s.errBox}>
    <Text style={s.errText}>{message}</Text>
    {onRetry ? (
      <TouchableOpacity onPress={onRetry}>
        <Text style={s.retry}>Try again</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

export const Loading = () => {
  const t = useMF();
  return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={t.colors.primary} />
    </View>
  );
};

/** Loads on mount and on demand; keeps a friendly error string. */
export function useLoad<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const request = useRef(0);
  const run = useCallback(async (pull = false) => {
    const id = ++request.current;
    pull ? setRefreshing(true) : setLoading(true);
    try {
      const result = await loader();
      if (id !== request.current) return;
      setData(result);
      setError(null);
    } catch (e) {
      if (id !== request.current) return;
      setError(toMFError(e, 'Something went wrong.').message);
    } finally {
      if (id === request.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    run();
  }, [run]);
  return { data, error, loading, refreshing, reload: () => run(false), pull: () => run(true), setData };
}

/** Runs `fn` on screen focus (so lists refresh after returning from a flow). */
export function useOnFocus(fn: () => void) {
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('focus', fn), [navigation, fn]);
}

export const inr = (v: string | null | undefined) => {
  if (!v) return '—';
  const n = Number(v);
  return Number.isFinite(n) ? `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : v;
};

const s = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 20 },
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 },
  h: { fontSize: 18, fontFamily: 'Manrope', fontWeight: '700' },
  muted: { fontSize: 13, lineHeight: 19, fontFamily: 'Manrope' },
  btn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  btnText: { fontSize: 15.5, fontFamily: 'Manrope', fontWeight: '700' },
  field: { gap: 4 },
  label: { fontSize: 13, fontFamily: 'Manrope', fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15 },
  error: { color: '#DC2626', fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  pill: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowV: { fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  errBox: { backgroundColor: '#FEE2E2', borderRadius: 10, padding: 12, gap: 6 },
  errText: { color: '#991B1B', fontSize: 13 },
  retry: { color: '#991B1B', fontWeight: '700', fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
