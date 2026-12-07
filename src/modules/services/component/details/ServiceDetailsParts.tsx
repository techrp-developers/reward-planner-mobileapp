import React, { memo, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  LayoutAnimation,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { useServicesTheme } from '../../utils/useServicesTheme';
import type { DetailsDocument, HowItWorks, InfoBlock, VariantPrice } from '../../utils/serviceDetailsContent';
import type { FAQItem } from '../../types/ServiceTypes';
import type { ServicePricing } from '../../types/ServiceHomeTypes';
import ServicePriceDisplay, { RP_PRICE_COLOR } from '../common/ServicePriceDisplay';
import ServiceCardPressable from '../common/ServiceCardPressable';
import { useServiceSupport } from '../../utils/serviceSupport';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export const DETAILS_MARGIN = 16;
const animate = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

/* ── Hero ─────────────────────────────────────────────────────────────── */

/** Service artwork at its own proportions (never stretched or cropped), rounded, with a placeholder. */
export const DetailsHero = memo(function DetailsHero({ uri }: { uri?: string }) {
  const { colors } = useServicesTheme();
  const [ratio, setRatio] = useState(16 / 10);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
    if (!uri) return;
    let active = true;
    Image.getSize(uri, (w, h) => { if (active && w > 0 && h > 0) setRatio(Math.min(Math.max(w / h, 1), 2.2)); }, () => undefined);
    return () => { active = false; };
  }, [uri]);

  if (!uri || failed) return null;
  return (
    <View style={[styles.hero, { aspectRatio: ratio, backgroundColor: colors.surfaceAlt }]}>
      {!loaded ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.primary} /> : null}
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
});

/* ── Variant selector ─────────────────────────────────────────────────── */

export type VariantOption = {
  id: number;
  label: string;
  planTitle: string | null;
  price: string | null;
  /** This variant's own customer_pricing (MRP, price and RP Price are never mixed across variants). */
  pricing?: ServicePricing | null;
};

export const VariantSelector = memo(function VariantSelector({
  options, selectedId, onSelect, showPrices,
}: { options: VariantOption[]; selectedId: number | null; onSelect: (id: number) => void; showPrices: boolean }) {
  const { colors, isDark } = useServicesTheme();
  return (
    <View style={styles.block} accessibilityRole="radiogroup">
      <Text style={[styles.blockTitle, { color: colors.text }]}>Select Service Type</Text>
      {options.map(option => {
        const selected = option.id === selectedId;
        return (
          <ServiceCardPressable
            key={option.id}
            onPress={() => onSelect(option.id)}
            style={[
              styles.variant,
              {
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? (isDark ? '#221A3A' : '#F5F1FF') : colors.surface,
              },
            ]}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${option.label}${option.price ? `, ${option.price}` : ''}`}
          >
            <MaterialIcons name={selected ? 'radio-button-checked' : 'radio-button-unchecked'} size={17} color={selected ? colors.primary : colors.subtle} />
            <View style={styles.variantBody}>
              <Text style={[styles.variantLabel, { color: colors.text }]}>{option.label}</Text>
              {option.planTitle ? <Text style={[styles.variantPlan, { color: colors.muted }]}>{option.planTitle}</Text> : null}
            </View>
            {showPrices && option.pricing ? (
              <ServicePriceDisplay pricing={option.pricing} mode="variant" textColor={selected ? colors.primary : colors.text} />
            ) : showPrices && option.price ? (
              <Text style={[styles.variantPrice, { color: selected ? colors.primary : colors.text }]}>{option.price}</Text>
            ) : null}
          </ServiceCardPressable>
        );
      })}
    </View>
  );
});

/* ── Price summary ────────────────────────────────────────────────────── */

export const PriceCard = memo(function PriceCard({
  variantName, description, price, pricing, processingTime, isEnquiryOnly,
}: {
  variantName: string | null;
  description: string | null;
  price: VariantPrice;
  /** Selected variant's customer_pricing: Service Price, MRP, RP Price, earning, GST, fees. */
  pricing?: ServicePricing | null;
  processingTime: string | null;
  isEnquiryOnly: boolean;
}) {
  const { colors } = useServicesTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {variantName ? <Text style={[styles.priceVariant, { color: colors.primary }]}>{variantName}</Text> : null}
      {isEnquiryOnly ? (
        <Text style={[styles.priceEnquiry, { color: colors.text }]}>Price on enquiry</Text>
      ) : pricing ? (
        <ServicePriceDisplay pricing={pricing} mode="details" />
      ) : price.price ? (
        <View style={styles.priceRow}>
          <Text style={[styles.priceAmount, { color: colors.text }]} accessibilityLabel={`Price ${price.price}`}>{price.price}</Text>
          {price.regular ? <Text style={[styles.priceRegular, { color: colors.subtle }]}>{price.regular}</Text> : null}
        </View>
      ) : null}
      {description ? <Text style={[styles.priceDesc, { color: colors.muted }]}>{description}</Text> : null}
      {!isEnquiryOnly ? (
        <Text style={[styles.priceNote, { color: colors.subtle }]}>Final amount, taxes, fees and any RP coins are confirmed on Review & Pay.</Text>
      ) : null}
      {processingTime ? (
        <View style={styles.inlineRow}>
          <MaterialIcons name="schedule" size={15} color={colors.muted} />
          <Text style={[styles.inlineText, { color: colors.muted }]}>{processingTime}</Text>
        </View>
      ) : null}
    </View>
  );
});

/* ── Collapsible section shell ────────────────────────────────────────── */

export function DetailsSection({
  title, badge, children, initiallyOpen = true, collapsible = true,
}: { title: string; badge?: string | null; children: React.ReactNode; initiallyOpen?: boolean; collapsible?: boolean }) {
  const { colors } = useServicesTheme();
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <TouchableOpacity
        disabled={!collapsible}
        onPress={() => { animate(); setOpen(v => !v); }}
        style={styles.sectionHead}
        accessibilityRole={collapsible ? 'button' : 'header'}
        accessibilityState={collapsible ? { expanded: open } : undefined}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
        {badge ? (
          <View style={[styles.badge, { backgroundColor: colors.iconBg }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>{badge}</Text>
          </View>
        ) : null}
        {collapsible ? <MaterialIcons name={open ? 'expand-less' : 'expand-more'} size={22} color={colors.muted} /> : null}
      </TouchableOpacity>
      {open ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

export const IncludedList = memo(function IncludedList({ items }: { items: string[] }) {
  const { colors, isDark } = useServicesTheme();
  return (
    <>
      {items.map(item => (
        <View key={item} style={styles.checkRow}>
          <View style={[styles.checkDot, { backgroundColor: isDark ? '#1F3B2C' : '#E7F8EE' }]}>
            <MaterialIcons name="check" size={13} color={colors.success} />
          </View>
          <Text style={[styles.checkText, { color: colors.text }]}>{item}</Text>
        </View>
      ))}
    </>
  );
});

export const DocumentsList = memo(function DocumentsList({ documents, conditional }: { documents: DetailsDocument[]; conditional: boolean }) {
  const { colors } = useServicesTheme();
  const tag = { mandatory: 'Required', optional: 'Optional', conditional: 'If applicable' } as const;
  return (
    <>
      {documents.map(doc => (
        <View key={doc.key} style={styles.docRow}>
          <MaterialCommunityIcons name="file-document-outline" size={18} color={colors.muted} />
          <View style={styles.docBody}>
            <Text style={[styles.docName, { color: colors.text }]}>{doc.name}</Text>
            {doc.note ? <Text style={[styles.docNote, { color: colors.muted }]}>{doc.note}</Text> : null}
          </View>
          <Text style={[styles.docTag, { color: doc.requirement === 'mandatory' ? colors.primary : colors.muted }]}>{tag[doc.requirement]}</Text>
        </View>
      ))}
      <Text style={[styles.docFoot, { color: colors.muted }]}>
        {conditional
          ? 'Some documents depend on the answers in your booking details. '
          : ''}
        You'll upload documents after a successful payment. Nothing is needed now.
      </Text>
    </>
  );
});

export const HowItWorksTimeline = memo(function HowItWorksTimeline({ data }: { data: HowItWorks }) {
  const { colors } = useServicesTheme();
  return (
    <>
      {data.steps.map((step, index) => (
        <View key={`${index}-${step.title}`} style={styles.stepRow}>
          <View style={styles.stepRail}>
            <View style={[styles.stepDot, { backgroundColor: colors.primary }]}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
            </View>
            {index < data.steps.length - 1 ? <View style={[styles.stepLine, { backgroundColor: colors.border }]} /> : null}
          </View>
          <View style={styles.stepBody}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>{step.title}</Text>
            {step.detail ? <Text style={[styles.stepDetail, { color: colors.muted }]}>{step.detail}</Text> : null}
          </View>
        </View>
      ))}
    </>
  );
});

export const InfoBlocks = memo(function InfoBlocks({ blocks }: { blocks: InfoBlock[] }) {
  const { colors } = useServicesTheme();
  return (
    <>
      {blocks.map(block => (
        <View key={`${block.title}-${block.points[0]}`} style={styles.infoBlock}>
          {block.title ? <Text style={[styles.infoTitle, { color: colors.text }]}>{block.title}</Text> : null}
          {block.points.map(point => (
            <Text key={point} style={[styles.infoPoint, { color: colors.muted }]}>{block.points.length > 1 ? `• ${point}` : point}</Text>
          ))}
        </View>
      ))}
    </>
  );
});

export const FaqAccordion = memo(function FaqAccordion({ faqs }: { faqs: FAQItem[] }) {
  const { colors } = useServicesTheme();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  return (
    <>
      {faqs.map((faq, index) => {
        const open = openIndex === index;
        return (
          <View key={faq.question} style={[styles.faq, index > 0 && { borderTopColor: colors.divider, borderTopWidth: StyleSheet.hairlineWidth }]}>
            <TouchableOpacity
              onPress={() => { animate(); setOpenIndex(open ? null : index); }}
              style={styles.faqHead}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
            >
              <Text style={[styles.faqQ, { color: colors.text }]}>{faq.question}</Text>
              <MaterialIcons name={open ? 'remove' : 'add'} size={20} color={colors.primary} />
            </TouchableOpacity>
            {open ? <Text style={[styles.faqA, { color: colors.muted }]}>{faq.answer}</Text> : null}
          </View>
        );
      })}
    </>
  );
});

/**
 * Support for this service from the dashboard-approved contact (service → category →
 * default). With nothing approved the card offers the in-app help request instead of
 * an unverified number; it never claims the team is online.
 */
export const SupportCard = memo(function SupportCard({ serviceId, onHelp }: { serviceId: number; onHelp: () => void }) {
  const { colors, isDark } = useServicesTheme();
  const support = useServiceSupport({ serviceId });
  const open = (url: string | null) => { if (url) Linking.openURL(url).catch(() => undefined); };
  return (
    <View style={[styles.card, styles.support, { backgroundColor: isDark ? '#1D1830' : '#F7F4FF', borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{support?.heading ?? 'Need Assistance?'}</Text>
      <Text style={[styles.supportText, { color: colors.muted }]}>
        {support ? support.message ?? 'Talk to our team about this service.' : 'Send us your question and our team will get back to you.'}
      </Text>
      {support?.workingHours ? (
        <View style={styles.inlineRow}>
          <MaterialIcons name="schedule" size={15} color={colors.muted} />
          <Text style={[styles.inlineText, { color: colors.muted }]}>{support.workingHours}</Text>
        </View>
      ) : null}
      <View style={styles.supportRow}>
        {support?.callUrl ? (
          <TouchableOpacity
            style={[styles.supportBtn, { backgroundColor: colors.primary }]}
            onPress={() => open(support.callUrl)}
            accessibilityRole="button"
            accessibilityLabel={support.callDisplay ? `Call us on ${support.callDisplay}` : 'Call us'}
          >
            <MaterialIcons name="call" size={17} color="#FFFFFF" />
            <Text style={styles.supportBtnText}>Call Us</Text>
          </TouchableOpacity>
        ) : null}
        {support?.whatsappUrl ? (
          <TouchableOpacity
            style={[styles.supportBtn, styles.whatsapp]}
            onPress={() => open(support.whatsappUrl)}
            accessibilityRole="button"
            accessibilityLabel="Chat with us on WhatsApp"
          >
            <MaterialCommunityIcons name="whatsapp" size={18} color="#FFFFFF" />
            <Text style={styles.supportBtnText}>WhatsApp</Text>
          </TouchableOpacity>
        ) : null}
        {support?.emailUrl && !(support.callUrl && support.whatsappUrl) ? (
          <TouchableOpacity
            style={[styles.supportBtn, { backgroundColor: colors.primary }]}
            onPress={() => open(support.emailUrl)}
            accessibilityRole="button"
            accessibilityLabel="Email us"
          >
            <MaterialIcons name="mail-outline" size={17} color="#FFFFFF" />
            <Text style={styles.supportBtnText}>Email</Text>
          </TouchableOpacity>
        ) : null}
        {!support ? (
          <TouchableOpacity
            style={[styles.supportBtn, { backgroundColor: colors.primary }]}
            onPress={onHelp}
            accessibilityRole="button"
            accessibilityLabel="Get help with this service"
          >
            <MaterialIcons name="support-agent" size={18} color="#FFFFFF" />
            <Text style={styles.supportBtnText}>Get Help</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
});

/* ── Sticky booking bar ───────────────────────────────────────────────── */

export const BookingBar = memo(function BookingBar({
  price, rpPrice = null, isEnquiryOnly, showAddToCart, addingToCart, onAddToCart, onBook, onEnquire, bottomOffset, onLayout, bookable = true,
}: {
  price: string | null;
  /** Conditional RP Price of the selected variant; always shown with its condition. */
  rpPrice?: string | null;
  /** customer_pricing.purchasable: false keeps the price visible but blocks booking. */
  bookable?: boolean;
  isEnquiryOnly: boolean;
  showAddToCart: boolean;
  addingToCart: boolean;
  onAddToCart: () => void;
  onBook: () => void;
  onEnquire: () => void;
  bottomOffset: number;
  onLayout?: (event: import('react-native').LayoutChangeEvent) => void;
}) {
  const { colors } = useServicesTheme();
  return (
    <View
      onLayout={onLayout}
      style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.divider, paddingBottom: 8 + bottomOffset }]}
    >
      {isEnquiryOnly ? (
        <ServiceCardPressable containerStyle={styles.barFull} style={[styles.barPrimary, { backgroundColor: colors.primaryDark }]} onPress={onEnquire}>
          <Text style={styles.barPrimaryText}>Enquire Now</Text>
        </ServiceCardPressable>
      ) : (
        <>
          <View style={styles.barPrice}>
            <Text style={[styles.barPriceLabel, { color: colors.muted }]}>Price</Text>
            <Text style={[styles.barPriceValue, { color: colors.text }]} numberOfLines={1}>{price ?? '—'}</Text>
            {rpPrice ? (
              <Text
                style={styles.barRp}
                accessibilityLabel={`RP Price ${rpPrice} with eligible RP coin redemption`}
              >
                RP {rpPrice} <Text style={[styles.barRpCond, { color: colors.muted }]}>with eligible RP coins</Text>
              </Text>
            ) : null}
          </View>
          {showAddToCart ? (
            <ServiceCardPressable
              style={[styles.barCart, { borderColor: colors.primary }, !bookable && styles.barDisabled]}
              onPress={onAddToCart}
              disabled={addingToCart || !bookable}
              accessibilityState={{ disabled: addingToCart || !bookable, busy: addingToCart }}
              accessibilityLabel="Add to cart"
            >
              {addingToCart ? <ActivityIndicator size="small" color={colors.primary} /> : <MaterialIcons name="add-shopping-cart" size={19} color={colors.primary} />}
            </ServiceCardPressable>
          ) : null}
          <ServiceCardPressable
            containerStyle={styles.barAction}
            style={[styles.barPrimary, { backgroundColor: colors.primaryDark }, !bookable && styles.barDisabled]}
            onPress={onBook}
            disabled={!bookable}
            accessibilityState={{ disabled: !bookable }}
          >
            <Text style={styles.barPrimaryText}>Book Now</Text>
          </ServiceCardPressable>
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  barRp: { color: RP_PRICE_COLOR, fontSize: 11.5, fontWeight: '800', marginTop: 1 },
  barRpCond: { fontSize: 10.5, fontWeight: '500' },
  hero: { marginHorizontal: DETAILS_MARGIN, marginTop: 12, borderRadius: 16, overflow: 'hidden' },
  block: { marginHorizontal: DETAILS_MARGIN, marginTop: 14, gap: 5 },
  blockTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  variant: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 5 },
  variantBody: { flex: 1 },
  variantLabel: { fontSize: 13.5, fontWeight: '600' },
  variantPlan: { fontSize: 12, marginTop: 1 },
  variantPrice: { fontSize: 13.5, fontWeight: '700', maxWidth: '42%' },
  card: { marginHorizontal: DETAILS_MARGIN, marginTop: 10, borderRadius: 12, borderWidth: 1, padding: 11 },
  priceVariant: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 6 },
  priceAmount: { fontSize: 26, fontWeight: '800' },
  priceRegular: { fontSize: 15, textDecorationLine: 'line-through' },
  priceEnquiry: { fontSize: 18, fontWeight: '700', marginTop: 6 },
  priceDesc: { fontSize: 13.5, lineHeight: 19, marginTop: 8 },
  priceNote: { fontSize: 12, marginTop: 8 },
  inlineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 10 },
  inlineText: { flex: 1, fontSize: 12.5, lineHeight: 17 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  sectionBody: { marginTop: 10 },
  badge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8 },
  checkDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkText: { flex: 1, fontSize: 14, lineHeight: 20 },
  docRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 7 },
  docBody: { flex: 1 },
  docName: { fontSize: 14, fontWeight: '500' },
  docNote: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  docTag: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  docFoot: { fontSize: 12, lineHeight: 17, marginTop: 8 },
  stepRow: { flexDirection: 'row', gap: 12 },
  stepRail: { alignItems: 'center', width: 24 },
  stepDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepNumber: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  stepLine: { width: 2, flex: 1, marginVertical: 2 },
  stepBody: { flex: 1, paddingBottom: 14 },
  stepTitle: { fontSize: 14, fontWeight: '600' },
  stepDetail: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  infoBlock: { marginTop: 4, marginBottom: 6 },
  infoTitle: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  infoPoint: { fontSize: 13, lineHeight: 19 },
  faq: { paddingVertical: 2 },
  faqHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  faqQ: { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 19 },
  faqA: { fontSize: 13.5, lineHeight: 19, paddingBottom: 10 },
  support: { borderWidth: 0 },
  supportText: { fontSize: 13, marginTop: 4 },
  supportRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  supportBtn: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 10 },
  whatsapp: { backgroundColor: '#1FA855' },
  supportBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: DETAILS_MARGIN, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth,
  },
  barPrice: { flex: 1 },
  barPriceLabel: { fontSize: 11.5 },
  barPriceValue: { fontSize: 17, fontWeight: '800' },
  barCart: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  barPrimary: { minHeight: 44, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 4, alignItems: 'center', justifyContent: 'center' },
  barAction: { maxWidth: '48%', flexShrink: 1 },
  barFull: { flex: 1 },
  barDisabled: { opacity: 0.45 },
  barPrimaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', textAlign: 'center' },
});
