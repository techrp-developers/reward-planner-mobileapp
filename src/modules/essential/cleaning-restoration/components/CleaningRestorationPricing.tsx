import React from 'react';
import { ActivityIndicator, LayoutAnimation, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { ItemPricing, PricingOption, PricingSummary } from '../api/cleaningRestorationAPI';
import { createCareStyles, lightPalette } from '../theme/cleaningRestorationTokens';
import {
  coinLine,
  estimateHeadline,
  formatRupees,
  itemPricingRows,
  priceParts,
  summaryRows,
  type BreakdownRow,
} from '../utils/cleaningRestorationPricing';

export const ESTIMATE_DISCLAIMER = 'Estimate only. No reward coins are deducted now.';
const COIN = '#B7791F';
const SAVE_BG = '#E7F4EC';

/** A small grey note with an info icon: estimates, inspections, unconfirmed fees. */
export function PriceNote({ text, tone = 'muted' }: { text: string; tone?: 'muted' | 'pending' }) {
  const { styles, CARE } = useStyles();
  return (
    <View style={styles.note}>
      <MaterialCommunityIcons name="information-outline" size={14} color={tone === 'pending' ? COIN : CARE.muted} style={styles.noteIcon} />
      <Text style={[styles.noteText, tone === 'pending' && styles.noteTextPending]}>{text}</Text>
    </View>
  );
}

function PriceRow({ option }: { option: PricingOption }) {
  const { styles } = useStyles();
  const parts = priceParts(option);
  if (!parts) return <Text style={styles.onEnquiry}>Price on enquiry</Text>;
  return (
    <View style={styles.priceRow}>
      {!!parts.standard && <Text style={styles.standard}>{parts.standard}</Text>}
      <Text style={styles.price}>{parts.price}</Text>
      {!!parts.savings && <View style={styles.saveChip}><Text style={styles.saveText}>{parts.savings}</Text></View>}
    </View>
  );
}

function CoinRow({ option }: { option: PricingOption }) {
  const { styles } = useStyles();
  const coins = coinLine(option);
  if (!coins) return null;
  return (
    <>
      <View style={styles.coinRow}>
        <MaterialCommunityIcons name="hand-coin-outline" size={16} color={COIN} />
        <Text style={styles.coinText}>{coins.text}</Text>
      </View>
      {!!coins.hint && <Text style={styles.coinHint}>{coins.hint}</Text>}
    </>
  );
}

function optionLabel(option: PricingOption) {
  const parts = priceParts(option);
  const coins = coinLine(option);
  return [
    option.serviceName,
    parts ? [parts.standard && `was ${parts.standard}`, parts.price, parts.unit, parts.savings].filter(Boolean).join(' ') : 'price on enquiry',
    coins?.text,
    option.requiresInspection ? 'final quote after inspection' : undefined,
  ].filter(Boolean).join(', ');
}

/** A main service as a radio card: price, saving and the coin line. */
export const ServiceOptionCard = React.memo(function ServiceOptionCard({
  option,
  selected,
  onSelect,
}: {
  option: PricingOption;
  selected: boolean;
  onSelect: (option: PricingOption) => void;
}) {
  const { styles } = useStyles();
  const unit = priceParts(option)?.unit;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={optionLabel(option)}
      onPress={() => onSelect(option)}
      style={({ pressed }) => [styles.optionCard, selected && styles.optionCardSelected, pressed && styles.pressed]}
    >
      <View style={[styles.radio, selected && styles.radioOn]}>{selected && <View style={styles.radioDot} />}</View>
      <View style={styles.optionCopy}>
        <View style={styles.optionTitleRow}>
          <Text style={styles.optionTitle}>{option.serviceName}</Text>
          {!!unit && <Text style={styles.unit}>{unit}</Text>}
        </View>
        <PriceRow option={option} />
        <CoinRow option={option} />
        {!!option.remarks && <Text style={styles.remarks}>{option.remarks}</Text>}
        {option.requiresInspection && <PriceNote text="Final quote after inspection" />}
      </View>
    </Pressable>
  );
});

/** An optional add-on as a checkbox row. Charged only when ticked. */
export const AddOnRow = React.memo(function AddOnRow({
  option,
  selected,
  onToggle,
}: {
  option: PricingOption;
  selected: boolean;
  onToggle: (option: PricingOption) => void;
}) {
  const { styles } = useStyles();
  const parts = priceParts(option);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={optionLabel(option)}
      onPress={() => onToggle(option)}
      style={({ pressed }) => [styles.addOn, selected && styles.optionCardSelected, pressed && styles.pressed]}
    >
      <View style={[styles.check, selected && styles.checkOn]}>
        {selected && <MaterialCommunityIcons name="check-bold" size={14} color={lightPalette.ink} />}
      </View>
      <View style={styles.optionCopy}>
        <Text style={styles.addOnTitle}>{option.serviceName}</Text>
        {option.requiresInspection && <Text style={styles.remarks}>Final quote after inspection</Text>}
      </View>
      <Text style={styles.addOnPrice}>{parts ? `${parts.price}${parts.unit && !parts.price.endsWith('onwards') ? ` ${parts.unit}` : ''}` : 'Price on enquiry'}</Text>
    </Pressable>
  );
});

/** Rows of a price breakdown, then the server's notes and the estimate disclaimer. */
export function PricingBreakdown({ rows, notes, disclaimer = ESTIMATE_DISCLAIMER }: { rows: BreakdownRow[]; notes?: string[]; disclaimer?: string | null }) {
  const { styles } = useStyles();
  const totalIndex = rows.findIndex(row => row.tone === 'total');
  return (
    <View>
      {rows.map((row, index) => (
        <React.Fragment key={row.key}>
          {(index === totalIndex || (row.key === 'standard' && index > 0)) && <View style={styles.divider} />}
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, row.tone === 'total' && styles.breakdownTotalLabel]}>{row.label}</Text>
            <Text style={[
              styles.breakdownValue,
              row.tone === 'saving' && styles.saving,
              row.tone === 'pending' && styles.pending,
              row.tone === 'muted' && styles.mutedValue,
              row.tone === 'total' && styles.breakdownTotal,
            ]}>{row.value}</Text>
          </View>
        </React.Fragment>
      ))}
      {!!(notes?.length || disclaimer) && (
        <View style={styles.notes}>
          {notes?.map(note => <PriceNote key={note} text={note} />)}
          {!!disclaimer && <PriceNote text={disclaimer} />}
        </View>
      )}
    </View>
  );
}

/** Breakdown rows for a whole estimate or saved snapshot. */
export function estimateRows(summary: PricingSummary | null | undefined, items: (ItemPricing | null | undefined)[], labels: string[]) {
  return [
    ...items.flatMap((item, index) => itemPricingRows(item, labels[index] || `Item ${index + 1}`, `item-${index}`)),
    ...summaryRows(summary),
  ];
}

/**
 * The sticky estimate above the footer button. Collapsed it shows the amount;
 * expanded it shows the breakdown. It never says "Total" without "Estimated".
 */
export function EstimateBar({
  estimate,
  items,
  labels,
  loading,
  failed,
  onRetry,
}: {
  estimate?: PricingSummary | null;
  items?: ItemPricing[] | null;
  labels: string[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}) {
  const { styles, CARE } = useStyles();
  const [expanded, setExpanded] = React.useState(false);
  const headline = estimateHeadline(estimate, items);
  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(value => !value);
  };
  if (failed && !estimate) {
    return (
      <View style={styles.bar}>
        <Text style={styles.barError}>We couldn’t update the estimate.</Text>
        <TouchableOpacity accessibilityRole="button" onPress={onRetry} style={styles.retry}><Text style={styles.retryText}>Retry</Text></TouchableOpacity>
      </View>
    );
  }
  return (
    <View style={styles.barWrap}>
      {expanded && !!estimate && (
        <View style={styles.expanded}>
          <Text accessibilityRole="header" style={styles.expandedTitle}>Price breakdown</Text>
          <PricingBreakdown rows={estimateRows(estimate, items || [], labels)} notes={estimate.completenessNotes} />
        </View>
      )}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${headline.title}: ${headline.amount ?? headline.placeholder ?? ''}${headline.coins ? `, ${headline.coins}` : ''}. ${expanded ? 'Hide' : 'Show'} price breakdown`}
        disabled={!estimate}
        activeOpacity={0.8}
        onPress={toggle}
        style={styles.bar}
      >
        <View style={styles.barCopy}>
          <Text style={styles.barTitle} numberOfLines={1}>{headline.title}</Text>
          {headline.amount ? (
            <View style={styles.barAmountRow}>
              <Text style={styles.barAmount}>{headline.amount}</Text>
              {!!headline.standard && <Text style={styles.standard}>{headline.standard}</Text>}
              {!!headline.amountNote && <Text style={styles.barNote}>{headline.amountNote}</Text>}
            </View>
          ) : (
            <Text style={styles.barPlaceholder}>{loading ? 'Updating estimate…' : headline.placeholder}</Text>
          )}
        </View>
        {loading ? <ActivityIndicator size="small" color={CARE.muted} /> : headline.coins ? (
          <View style={styles.coinChip}>
            <MaterialCommunityIcons name="hand-coin-outline" size={14} color={COIN} />
            <Text style={styles.coinChipText}>{headline.coins}</Text>
          </View>
        ) : null}
        {!!estimate && <MaterialCommunityIcons name={expanded ? 'chevron-down' : 'chevron-up'} size={22} color={CARE.text} />}
      </TouchableOpacity>
    </View>
  );
}

/**
 * The large estimate card at the top of the Service step: the amount after
 * coins, the struck standard price, coins used and savings, and an expandable
 * breakdown. Every value is the server's; it never says "Total" alone.
 */
export function EstimateHeroCard({
  estimate,
  items,
  labels,
  loading,
  failed,
  onRetry,
  title,
  subtitle,
  background,
  artwork,
}: {
  estimate?: PricingSummary | null;
  items?: ItemPricing[] | null;
  labels: string[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  title: string;
  subtitle?: string;
  background: string;
  artwork?: React.ReactNode;
}) {
  const { styles, CARE } = useStyles();
  const [open, setOpen] = React.useState(false);
  const headline = estimateHeadline(estimate, items);
  // "Estimated total (excludes items to be confirmed)": short label, the rest as a note.
  const incomplete = headline.title !== 'Estimated total';
  const savings = typeof estimate?.totalEstimatedSavings === 'number' && estimate.totalEstimatedSavings > 0
    ? `You save ${formatRupees(estimate.totalEstimatedSavings)}` : undefined;
  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen(value => !value);
  };
  return (
    <View style={[styles.hero, { backgroundColor: background }]}>
      <View style={styles.heroTop}>
        <View style={styles.heroCopy}>
          <Text style={styles.heroTitle} numberOfLines={2}>{title}</Text>
          {!!subtitle && <Text style={styles.heroSubtitle} numberOfLines={1}>{subtitle}</Text>}
        </View>
        {artwork}
      </View>
      <View style={styles.heroPanel}>
        <View style={styles.heroLabelRow}>
          <Text style={styles.heroLabel}>ESTIMATED TOTAL</Text>
          {loading && <ActivityIndicator size="small" color={CARE.muted} />}
        </View>
        {failed && !estimate ? (
          <View style={styles.heroRetryRow}>
            <Text style={styles.heroPlaceholder}>We couldn’t update the estimate.</Text>
            <TouchableOpacity accessibilityRole="button" onPress={onRetry} style={styles.retry}><Text style={styles.heroRetry}>Retry</Text></TouchableOpacity>
          </View>
        ) : headline.amount ? (
          <>
            <View style={styles.heroAmountRow}>
              <Text accessibilityLabel={`${headline.title} ${headline.amount}`} style={styles.heroAmount}>{headline.amount}</Text>
              {!!headline.standard && <Text style={styles.heroStandard}>{headline.standard}</Text>}
            </View>
            {!!headline.amountNote && <Text style={styles.heroNote}>{headline.amountNote}</Text>}
            {incomplete && <Text style={styles.heroNote}>Excludes items to be confirmed</Text>}
            {!!(headline.coins || savings) && (
              <View style={styles.heroChips}>
                {!!headline.coins && (
                  <View style={styles.heroCoinChip}>
                    <MaterialCommunityIcons name="hand-coin" size={14} color={COIN} />
                    <Text style={styles.heroChipText}>{headline.coins}</Text>
                  </View>
                )}
                {!!savings && <View style={styles.saveChip}><Text style={styles.saveText}>{savings}</Text></View>}
              </View>
            )}
          </>
        ) : (
          <Text style={styles.heroPlaceholder}>{loading ? 'Updating estimate…' : headline.placeholder}</Text>
        )}
        {!!estimate && !!headline.amount && (
          <>
            {open && (
              <View style={styles.heroBreakdown}>
                <PricingBreakdown rows={estimateRows(estimate, items || [], labels)} notes={estimate.completenessNotes} />
              </View>
            )}
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={toggle} style={styles.heroToggle}>
              <Text style={styles.heroToggleText}>{open ? 'Hide price breakdown' : 'See price breakdown'}</Text>
              <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={CARE.text} />
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const useStyles = createCareStyles(({ CARE, isDark }) => StyleSheet.create({
  pressed: { opacity: 0.94, transform: [{ scale: 0.985 }] },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 6 },
  noteIcon: { marginTop: 1.5 },
  noteText: { flex: 1, color: CARE.muted, fontSize: 12, lineHeight: 17 },
  noteTextPending: { color: isDark ? '#F6C36B' : COIN },

  optionCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: CARE.border, backgroundColor: CARE.card },
  optionCardSelected: { borderColor: CARE.selectedBorder, backgroundColor: CARE.accentSoft },
  optionCopy: { flex: 1 },
  optionTitleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  optionTitle: { flex: 1, color: CARE.text, fontSize: 15.5, lineHeight: 21, fontWeight: '700' },
  unit: { color: CARE.muted, fontSize: 12.5 },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 },
<<<<<<< HEAD
  standard: { color: CARE.muted, fontSize: 13.5, textDecorationLine: 'line-through' },
  price: { color: CARE.text, fontSize: 17, fontWeight: '800' },
=======
  standard: { color: CARE.muted, fontSize: 13, textDecorationLine: 'line-through' },
  price: { color: CARE.text, fontSize: 17, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  saveChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: isDark ? '#173A26' : SAVE_BG },
  saveText: { color: CARE.success, fontSize: 12, fontWeight: '700' },
  onEnquiry: { color: CARE.muted, fontSize: 14, fontWeight: '600', marginTop: 6 },
  coinRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
<<<<<<< HEAD
  coinText: { flex: 1, color: CARE.text, fontSize: 13.5, fontWeight: '600' },
  coinHint: { color: CARE.muted, fontSize: 12, marginTop: 2, marginLeft: 22 },
  remarks: { color: CARE.muted, fontSize: 12.5, lineHeight: 17, marginTop: 6 },
=======
  coinText: { flex: 1, color: CARE.text, fontSize: 13, fontWeight: '600' },
  coinHint: { color: CARE.muted, fontSize: 12, marginTop: 2, marginLeft: 22 },
  remarks: { color: CARE.muted, fontSize: 13, lineHeight: 17, marginTop: 6 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#B9BDC6', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  radioOn: { borderColor: lightPalette.ink, backgroundColor: CARE.accent },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: lightPalette.ink },

  addOn: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, borderColor: CARE.border, backgroundColor: CARE.card },
<<<<<<< HEAD
  addOnTitle: { color: CARE.text, fontSize: 14.5, fontWeight: '600' },
  addOnPrice: { color: CARE.text, fontSize: 13.5, fontWeight: '700', maxWidth: '42%', textAlign: 'right' },
=======
  addOnTitle: { color: CARE.text, fontSize: 14, fontWeight: '600' },
  addOnPrice: { color: CARE.text, fontSize: 13, fontWeight: '700', maxWidth: '42%', textAlign: 'right' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: '#B9BDC6', alignItems: 'center', justifyContent: 'center', backgroundColor: CARE.card },
  checkOn: { backgroundColor: CARE.accent, borderColor: CARE.accent },

  divider: { height: StyleSheet.hairlineWidth, backgroundColor: CARE.border, marginVertical: 6 },
  breakdownRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
<<<<<<< HEAD
  breakdownLabel: { flex: 1, color: CARE.muted, fontSize: 13.5, lineHeight: 19 },
  breakdownTotalLabel: { color: CARE.text, fontWeight: '700', fontSize: 15 },
  breakdownValue: { color: CARE.text, fontSize: 13.5, lineHeight: 19, fontWeight: '600', textAlign: 'right', maxWidth: '55%' },
  breakdownTotal: { fontSize: 17, fontWeight: '800' },
=======
  breakdownLabel: { flex: 1, color: CARE.muted, fontSize: 13, lineHeight: 19 },
  breakdownTotalLabel: { color: CARE.text, fontWeight: '700', fontSize: 15 },
  breakdownValue: { color: CARE.text, fontSize: 13, lineHeight: 19, fontWeight: '600', textAlign: 'right', maxWidth: '55%' },
  breakdownTotal: { fontSize: 17, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  saving: { color: CARE.success },
  pending: { color: isDark ? '#F6C36B' : COIN },
  mutedValue: { color: CARE.muted },
  notes: { marginTop: 8 },

  barWrap: { marginBottom: 10 },
  expanded: { paddingBottom: 10, marginBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: CARE.border },
  expandedTitle: { color: CARE.text, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  barCopy: { flex: 1 },
<<<<<<< HEAD
  barTitle: { color: CARE.muted, fontSize: 12.5, fontWeight: '600' },
  barAmountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 1 },
  barAmount: { color: CARE.text, fontSize: 21, fontWeight: '800', letterSpacing: -0.3 },
  barNote: { color: CARE.muted, fontSize: 12 },
  barPlaceholder: { color: CARE.muted, fontSize: 14.5, fontWeight: '600', marginTop: 2 },
=======
  barTitle: { color: CARE.muted, fontSize: 13, fontWeight: '600' },
  barAmountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 1 },
  barAmount: { color: CARE.text, fontSize: 21, fontWeight: '700', letterSpacing: -0.3 },
  barNote: { color: CARE.muted, fontSize: 12 },
  barPlaceholder: { color: CARE.muted, fontSize: 14, fontWeight: '600', marginTop: 2 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  barError: { flex: 1, color: CARE.muted, fontSize: 13.5 },
  retry: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 },
  retryText: { color: CARE.text, fontWeight: '700' },
  coinChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: CARE.info },
  coinChipText: { color: CARE.text, fontSize: 12, fontWeight: '700' },

  hero: { borderRadius: 22, padding: 16, marginBottom: 20, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', minHeight: 72, marginBottom: 12 },
  heroCopy: { flex: 1, paddingRight: 8 },
<<<<<<< HEAD
  heroTitle: { color: lightPalette.ink, fontSize: 20, lineHeight: 25, fontWeight: '800', letterSpacing: -0.3 },
=======
  heroTitle: { color: lightPalette.ink, fontSize: 20, lineHeight: 25, fontWeight: '700', letterSpacing: -0.3 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  heroSubtitle: { color: '#4B4F58', fontSize: 14, marginTop: 3, fontWeight: '500' },
  heroPanel: { borderRadius: 16, padding: 14, backgroundColor: isDark ? CARE.card : 'rgba(255,255,255,0.86)', borderWidth: StyleSheet.hairlineWidth, borderColor: isDark ? CARE.border : 'rgba(17,17,17,0.08)' },
  heroLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroLabel: { flex: 1, color: CARE.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  heroAmountRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 10, marginTop: 4 },
<<<<<<< HEAD
  heroAmount: { color: CARE.text, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.6 },
=======
  heroAmount: { color: CARE.text, fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
  heroStandard: { color: CARE.muted, fontSize: 16, textDecorationLine: 'line-through' },
  heroNote: { color: CARE.muted, fontSize: 12.5 },
  heroChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  heroCoinChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: '#FFF3D1' },
  heroChipText: { color: '#5C3D0A', fontSize: 12, fontWeight: '700' },
  heroPlaceholder: { flex: 1, color: CARE.text, fontSize: 15, lineHeight: 21, fontWeight: '600', marginTop: 6 },
  heroRetryRow: { flexDirection: 'row', alignItems: 'center' },
  heroRetry: { color: CARE.text, fontWeight: '700' },
  heroBreakdown: { marginTop: 12, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: CARE.border },
  heroToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 36, marginTop: 6 },
<<<<<<< HEAD
  heroToggleText: { color: CARE.text, fontSize: 13.5, fontWeight: '700' },
=======
  heroToggleText: { color: CARE.text, fontSize: 13, fontWeight: '700' },
>>>>>>> c00637b1d8ab02908effc275dd67384540b4fe2e
}));
