/**
 * Pure helpers for showing Clean & Restoration prices. Every amount comes from
 * the server (catalogue options, /pricing/estimate, or the snapshot saved with
 * an enquiry). Nothing here calculates a price: it only picks, formats and
 * arranges the values the server returned.
 */
import type {
  Answer,
  EstimateRequestItem,
  ItemPricing,
  PricingLine,
  PricingOption,
  PricingSummary,
} from '../api/cleaningRestorationAPI';

export type PricingSelection = {
  serviceCode?: string;
  addOnServiceCodes: string[];
  pricingVersion?: number;
};

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** ₹1,23,456 with Indian digit grouping and at most two decimals. Hermes-safe (no Intl). */
export function formatRupees(value: number): string {
  const negative = value < 0;
  const rounded = Math.round(Math.abs(value) * 100) / 100;
  const [whole, fraction] = rounded.toFixed(2).split('.');
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const grouped = rest ? `${rest},${last3}` : last3;
  return `${negative ? '−' : ''}₹${grouped}${fraction === '00' ? '' : `.${fraction}`}`;
}

export const formatRange = (min: number, max: number) =>
  min === max ? formatRupees(min) : `${formatRupees(min)}–${formatRupees(max)}`;

const UNIT_LABELS: Record<string, [string, string]> = {
  PAIR: ['pair', 'pairs'],
  PIECE: ['piece', 'pieces'],
  ITEM: ['item', 'items'],
  SEAT: ['seat', 'seats'],
};

/** "per pair", or undefined for an order-level fee or an unknown unit. */
export function unitLabel(unit?: string | null) {
  const label = UNIT_LABELS[String(unit || '').toUpperCase()];
  return label ? `per ${label[0]}` : undefined;
}

export function unitCount(count: number, unit?: string | null) {
  const label = UNIT_LABELS[String(unit || '').toUpperCase()];
  return label ? `${count} ${label[count === 1 ? 0 : 1]}` : `× ${count}`;
}

/** The treatment codes picked on the form (its `treatment` field, as the server reads it). */
export function treatmentCodesFrom(answers: Record<string, Answer>): string[] {
  const value = answers.treatment;
  if (value === undefined || value === null || typeof value === 'boolean') return [];
  return (Array.isArray(value) ? value : [value]).map(String).filter(Boolean);
}

/** A whole seat count from the form's `seat_count` answer, when the form asks for one. */
export function seatCountFrom(answers: Record<string, Answer>): number | undefined {
  const seats = Number(answers.seat_count);
  return Number.isInteger(seats) && seats >= 1 && seats <= 99 ? seats : undefined;
}

/**
 * The options that apply to this item, as the server resolves them: an option
 * mapped to a treatment applies only once that treatment is selected.
 * Unavailable options and order-level fees are never offered.
 */
export function applicableOptions(options: PricingOption[] | null | undefined, treatmentCodes: string[]) {
  return (options || []).filter(option =>
    option.available !== false &&
    option.priceRole !== 'FEE' &&
    (!option.treatmentCode || treatmentCodes.includes(option.treatmentCode)));
}

export function splitOptions(options: PricingOption[]) {
  return {
    base: options.filter(option => option.priceRole === 'BASE'),
    addOns: options.filter(option => option.priceRole === 'ADD_ON'),
  };
}

/** Two or more main services: the customer must pick one (the cheapest is never assumed). */
export const serviceChoiceRequired = (base: PricingOption[]) => base.length > 1;

/**
 * Keeps a selection consistent with the options on screen: a single main
 * service is preselected, choices that no longer apply are dropped, and the
 * price version is always the one displayed. Returns the same object when
 * nothing changes, so it is safe to call from an effect.
 */
export function reconcileSelection(selection: PricingSelection, options: PricingOption[]): PricingSelection {
  const { base, addOns } = splitOptions(options);
  const chosen = base.find(option => option.serviceCode === selection.serviceCode) || (base.length === 1 ? base[0] : undefined);
  const addOnServiceCodes = selection.addOnServiceCodes.filter(code => addOns.some(option => option.serviceCode === code));
  const pricingVersion = isNumber(chosen?.pricingVersion) ? chosen.pricingVersion : undefined;
  const next = { serviceCode: chosen?.serviceCode, addOnServiceCodes, pricingVersion };
  const same = next.serviceCode === selection.serviceCode &&
    next.pricingVersion === selection.pricingVersion &&
    next.addOnServiceCodes.length === selection.addOnServiceCodes.length;
  return same ? selection : next;
}

export type PriceParts = {
  /** The RP price, e.g. "₹300", "₹400 onwards", "Est. ₹449" or "₹475–₹1,900". */
  price: string;
  /** The standard price, shown struck through, when it is higher. */
  standard?: string;
  /** "Save ₹99", when the server reports a direct saving. */
  savings?: string;
  unit?: string;
};

/** How a service option's price card reads. Falls back to the server's displayText. */
export function priceParts(option: PricingOption): PriceParts | undefined {
  if (option.available === false) return undefined;
  const unit = unitLabel(option.unit);
  if (option.pricingType === 'RANGE') {
    if (!isNumber(option.rpMin) || !isNumber(option.rpMax)) return option.displayText ? { price: option.displayText } : undefined;
    const standard = isNumber(option.standardMin) && isNumber(option.standardMax) && option.standardMax > option.rpMax
      ? formatRange(option.standardMin, option.standardMax) : undefined;
    return { price: formatRange(option.rpMin, option.rpMax), standard, unit };
  }
  if (!isNumber(option.rpPrice)) return option.displayText ? { price: option.displayText } : undefined;
  const prefix = option.pricingType === 'QUOTE_ON_INSPECTION' ? 'Est. ' : '';
  const suffix = option.pricingType === 'STARTING_FROM' ? ' onwards' : '';
  return {
    price: `${prefix}${formatRupees(option.rpPrice)}${suffix}`,
    standard: isNumber(option.standardPrice) && option.standardPrice > option.rpPrice ? formatRupees(option.standardPrice) : undefined,
    savings: isNumber(option.directSavings) && option.directSavings > 0 ? `Save ${formatRupees(option.directSavings)}` : undefined,
    unit,
  };
}

/**
 * The reward-coin line for one option, chosen by wallet availability. Only
 * AVAILABLE shows an amount to pay; the other states never imply a final price.
 */
export function coinLine(option: PricingOption): { text: string; hint?: string } | undefined {
  if (option.available === false || option.canRedeemReward === false) return undefined;
  const maxCoins = isNumber(option.maxRedemption) ? option.maxRedemption
    : isNumber(option.maxRedemptionMax) ? option.maxRedemptionMax : undefined;
  if (!maxCoins) return undefined;
  const upTo = isNumber(option.maxRedemptionMin) && isNumber(option.maxRedemptionMax) && option.maxRedemptionMin !== option.maxRedemptionMax
    ? `Up to ${option.maxRedemptionMin}–${option.maxRedemptionMax} coins can be used`
    : `Up to ${maxCoins} coins can be used`;
  if (option.walletAvailability === 'AVAILABLE') {
    if (isNumber(option.employeePaysMin) && isNumber(option.employeePaysMax)) {
      const coins = isNumber(option.applicableCoinsMax) ? option.applicableCoinsMax : option.applicableCoins;
      return coins
        ? { text: `Use up to ${coins} coins → You pay ${formatRange(option.employeePaysMin, option.employeePaysMax)}` }
        : { text: upTo, hint: 'No reward coins available right now' };
    }
    if (isNumber(option.applicableCoins) && isNumber(option.employeePays)) {
      return option.applicableCoins > 0
        ? { text: `Use ${option.applicableCoins} coins → You pay ${formatRupees(option.employeePays)}` }
        : { text: upTo, hint: 'No reward coins available right now' };
    }
    return { text: upTo };
  }
  if (option.walletAvailability === 'NOT_SIGNED_IN') return { text: upTo, hint: 'Sign in to see your price' };
  return { text: upTo };
}

/** Short price for a narrow card: the server text up to its first " · " (the rest goes to the accessibility label). */
export function compactPriceText(displayText?: string | null) {
  const text = String(displayText || '').trim();
  if (!text) return undefined;
  // "From ₹300" reads as "₹300 onwards" in the app.
  return text.split(' · ')[0].replace(/^From\s+(.+)$/i, '$1 onwards');
}

export const isPriceOnEnquiry = (text?: string | null) => /price on enquiry/i.test(String(text || ''));

export type EstimateDraftItem = {
  categoryId: string;
  quantity: string;
  answers: Record<string, Answer>;
  serviceCode?: string;
  addOnServiceCodes: string[];
};

/** The estimate request items. Null while any quantity is not yet valid (keep the last estimate). */
export function estimateRequestItems(items: EstimateDraftItem[]): EstimateRequestItem[] | null {
  if (!items.length || items.length > 10) return null;
  const out: EstimateRequestItem[] = [];
  for (const item of items) {
    const quantity = Number(item.quantity);
    if (!item.categoryId || !/^\d+$/.test(item.quantity) || quantity < 1 || quantity > 99) return null;
    const seatCount = seatCountFrom(item.answers);
    const treatmentCodes = treatmentCodesFrom(item.answers);
    out.push({
      categoryId: item.categoryId,
      quantity,
      ...(seatCount ? { seatCount } : {}),
      ...(treatmentCodes.length ? { treatmentCodes } : {}),
      ...(item.serviceCode ? { serviceCode: item.serviceCode } : {}),
      ...(item.addOnServiceCodes.length ? { addOnServiceCodes: item.addOnServiceCodes } : {}),
    });
  }
  return out;
}

export type EstimateHeadline = {
  /** "Estimated total", or the incomplete variant. Never just "Total". */
  title: string;
  /** The amount to show, or undefined when nothing is priced yet. */
  amount?: string;
  /** What the amount is, when it is not the amount after coins. */
  amountNote?: string;
  /** The higher standard price, struck through. */
  standard?: string;
  /** "36 coins used" (estimated, never deducted). */
  coins?: string;
  /** Shown instead of an amount. */
  placeholder?: string;
};

/** The headline of the sticky estimate bar, the review card and the saved snapshot. */
export function estimateHeadline(summary: PricingSummary | null | undefined, items?: ItemPricing[] | null): EstimateHeadline {
  const incomplete = summary?.isComplete === false && (summary.pricedItemCount ?? 1) > 0;
  const title = incomplete ? 'Estimated total (excludes items to be confirmed)' : 'Estimated total';
  const pending = items?.some(item => item.pricingStatus === 'PENDING_SELECTION');
  const placeholder = pending ? 'Choose a service option to see the price' : 'Price on enquiry';
  if (!summary || (summary.pricedItemCount === 0)) return { title: 'Estimated total', placeholder };
  const range = summary.range;
  if (range) {
    const payMin = range.estimatedEmployeePayableMin, payMax = range.estimatedEmployeePayableMax;
    if (isNumber(payMin) && isNumber(payMax)) {
      const coinsMin = range.applicableCoinsMin, coinsMax = range.applicableCoinsMax;
      return {
        title,
        amount: formatRange(payMin, payMax),
        coins: isNumber(coinsMax) && coinsMax > 0 ? `${isNumber(coinsMin) && coinsMin !== coinsMax ? `${coinsMin}–` : ''}${coinsMax} coins used` : undefined,
      };
    }
    if (isNumber(range.rpSubtotalMin) && isNumber(range.rpSubtotalMax)) {
      return { title, amount: formatRange(range.rpSubtotalMin, range.rpSubtotalMax), amountNote: 'before reward coins' };
    }
    return { title, placeholder };
  }
  if (isNumber(summary.estimatedEmployeePayable)) {
    const before = isNumber(summary.standardSubtotal) ? summary.standardSubtotal + (isNumber(summary.pickupFee) ? summary.pickupFee : 0) : undefined;
    return {
      title,
      amount: formatRupees(summary.estimatedEmployeePayable),
      standard: isNumber(before) && before > summary.estimatedEmployeePayable ? formatRupees(before) : undefined,
      coins: isNumber(summary.applicableCoins) && summary.applicableCoins > 0 ? `${summary.applicableCoins} coins used` : undefined,
    };
  }
  if (isNumber(summary.rpSubtotal)) {
    return {
      title,
      amount: formatRupees(summary.rpSubtotal),
      amountNote: 'before reward coins',
      standard: isNumber(summary.standardSubtotal) && summary.standardSubtotal > summary.rpSubtotal ? formatRupees(summary.standardSubtotal) : undefined,
    };
  }
  return { title, placeholder };
}

export type BreakdownRow = { key: string; label: string; value: string; tone?: 'saving' | 'pending' | 'total' | 'muted' };

function lineAmount(line: PricingLine) {
  if (isNumber(line.rpSubtotalMin) && isNumber(line.rpSubtotalMax)) return formatRange(line.rpSubtotalMin, line.rpSubtotalMax);
  if (isNumber(line.rpSubtotal)) return formatRupees(line.rpSubtotal);
  return line.displayText || 'Price on enquiry';
}

/** One row per priced line, a status row per unpriced item. */
export function itemPricingRows(item: ItemPricing | null | undefined, label: string, keyPrefix: string): BreakdownRow[] {
  if (!item) return [];
  if (item.pricingStatus === 'PRICED' && item.lines?.length) {
    return item.lines.map((line, index) => ({
      key: `${keyPrefix}-${index}`,
      label: `${line.serviceName} · ${unitCount(line.units ?? line.quantity ?? 1, line.unit)}`,
      value: lineAmount(line),
    }));
  }
  return [{
    key: `${keyPrefix}-status`,
    label,
    value: item.pricingStatus === 'PENDING_SELECTION' ? 'Select a service to see price' : 'Price on enquiry',
    tone: item.pricingStatus === 'PENDING_SELECTION' ? 'pending' : 'muted',
  }];
}

/** One item's estimate in a few words, for its review card. */
export function itemPriceText(item: ItemPricing | null | undefined): { text: string; tone?: 'pending' | 'muted' } | undefined {
  if (!item) return undefined;
  if (item.pricingStatus === 'PENDING_SELECTION') return { text: 'Select a service to see price', tone: 'pending' };
  if (item.pricingStatus !== 'PRICED') return { text: 'Price on enquiry', tone: 'muted' };
  const totals = item.totals;
  if (totals?.range && isNumber(totals.range.rpSubtotalMin) && isNumber(totals.range.rpSubtotalMax)) {
    return { text: `Est. ${formatRange(totals.range.rpSubtotalMin, totals.range.rpSubtotalMax)}` };
  }
  if (isNumber(totals?.rpSubtotal)) return { text: `Est. ${formatRupees(totals.rpSubtotal)}` };
  return item.displayText ? { text: item.displayText } : undefined;
}

/** The selected service and add-ons by name, e.g. "Shoe Cleaning + Odour Removal Treatment". */
export function selectionSummary(selection: PricingSelection, options: PricingOption[] | null | undefined) {
  const names = [selection.serviceCode, ...selection.addOnServiceCodes]
    .map(code => (options || []).find(option => option.serviceCode === code)?.serviceName)
    .filter(Boolean);
  return names.length ? names.join(' + ') : undefined;
}

/** The totals rows under the item lines. Coins never apply to pickup; the server already excluded it. */
export function summaryRows(summary: PricingSummary | null | undefined): BreakdownRow[] {
  if (!summary || summary.pricedItemCount === 0) return [];
  const rows: BreakdownRow[] = [];
  const range = summary.range;
  if (range) {
    if (isNumber(range.standardSubtotalMin) && isNumber(range.standardSubtotalMax)) rows.push({ key: 'standard', label: 'Standard price', value: formatRange(range.standardSubtotalMin, range.standardSubtotalMax) });
    if (isNumber(range.rpSubtotalMin) && isNumber(range.rpSubtotalMax)) rows.push({ key: 'rp', label: 'RP price', value: formatRange(range.rpSubtotalMin, range.rpSubtotalMax) });
    if (isNumber(range.applicableCoinsMax) && range.applicableCoinsMax > 0) {
      rows.push({ key: 'coins', label: 'Reward coins (estimated)', value: `−${formatRange(range.applicableCoinsMin ?? range.applicableCoinsMax, range.applicableCoinsMax)}`, tone: 'saving' });
    }
  } else {
    if (isNumber(summary.standardSubtotal)) rows.push({ key: 'standard', label: 'Standard price', value: formatRupees(summary.standardSubtotal) });
    if (isNumber(summary.rpSubtotal)) rows.push({ key: 'rp', label: 'RP price', value: formatRupees(summary.rpSubtotal) });
    if (isNumber(summary.directSavings) && summary.directSavings > 0) rows.push({ key: 'savings', label: 'You save', value: `−${formatRupees(summary.directSavings)}`, tone: 'saving' });
    if (isNumber(summary.applicableCoins) && summary.applicableCoins > 0) {
      rows.push({ key: 'coins', label: `Reward coins (${summary.applicableCoins} coins)`, value: `−${formatRupees(summary.applicableCoins)}`, tone: 'saving' });
    }
  }
  if (summary.pickupFeeStatus === 'PENDING') rows.push({ key: 'pickup', label: 'Pickup & delivery', value: 'To be confirmed', tone: 'pending' });
  else if (summary.pickupFeeStatus === 'INCLUDED' && isNumber(summary.pickupFee)) rows.push({ key: 'pickup', label: 'Pickup & delivery', value: formatRupees(summary.pickupFee) });
  const headline = estimateHeadline(summary);
  if (headline.amount) {
    rows.push({ key: 'total', label: headline.amountNote ? `Estimated price (${headline.amountNote})` : 'Estimated you pay', value: headline.amount, tone: 'total' });
  }
  return rows;
}

/** The pickup line on the details step. Hidden when pickup is not requested. */
export function pickupFeeText(summary: PricingSummary | null | undefined) {
  if (!summary || summary.pickupFeeStatus === 'NOT_REQUESTED') return undefined;
  if (summary.pickupFeeStatus === 'INCLUDED' && isNumber(summary.pickupFee)) {
    return `Pickup & delivery: ${formatRupees(summary.pickupFee)}. Reward coins can’t be used for this fee.`;
  }
  return 'Pickup & delivery fee is confirmed on call and is not included in the estimate.';
}

/** "Est. ₹650" for a saved enquiry, or the server's "Price on enquiry" text. */
export function enquiryPriceText(summary: PricingSummary | null | undefined, fallback?: string | null) {
  if (!summary) return fallback || undefined;
  const headline = estimateHeadline(summary);
  return headline.amount ? `Est. ${headline.amount}` : 'Price on enquiry';
}

/**
 * The message for a 409 PRICE_CHANGED answer: the old and new amounts when
 * both are known, otherwise a plain notice.
 */
export function priceChangeMessage(previous: PricingSummary | null | undefined, next: PricingSummary | null | undefined) {
  const before = estimateHeadline(previous).amount;
  const after = estimateHeadline(next).amount;
  return before && after && before !== after
    ? `Prices updated: ${before} → ${after}. Review and submit again.`
    : 'Prices were updated. Review the new estimate and submit again.';
}
