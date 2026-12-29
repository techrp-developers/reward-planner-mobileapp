// Display rules for backend service prices (customer_pricing.v1) on every surface. Everything here is
// formatting and gating; the amounts come from the Service Master pricing
// engine and are never recalculated in the app.
import type { BundlePricing, ServicePricing } from '../types/ServiceHomeTypes';
import { formatInr } from './formatInr';
import { parseCustomerPricing } from './customerPricing';

export type RpPriceDisplay = {
  /** Payable after the maximum permitted RP redemption ("₹250"). */
  amount: string;
  /** Coins that redemption uses, when the backend says (0 → not shown). */
  coins: number;
  /** Rupee value of those coins (price_display.rp_benefit), when the backend sends it. */
  benefit: string | null;
  /** Depends on the wallet balance: always labelled "With eligible RP coins". */
  conditional: boolean;
};

/** The condition that always travels with an RP Price; an RP Price is never unconditional. */
export const RP_CONDITION_TEXT = 'With eligible RP coins';

export type ServicePriceDisplay =
  | { kind: 'enquiry'; feeNotice: string | null }
  | {
      kind: 'price';
      /** Formatted base price or legacy GST-inclusive price. */
      payable: string;
      /** Struck-through MRP, only when the backend confirms a live, comparable offer. */
      regular: string | null;
      /**
       * No offer but an RP Price: Product-style "MRP ~~₹300~~" (muted, struck) above the
       * orange RP Price, instead of repeating the same amount twice. No % badge: nothing
       * is discounted unless the customer redeems eligible coins.
       */
      payableAsMrp: boolean;
      discountLabel: string | null;
      /** Shown only while service redemption is enabled and actually lowers the price. */
      rp: RpPriceDisplay | null;
      /** Conditional text form of rp ("₹250 with eligible RP coins"). */
      coinsLabel: string | null;
      /** RP coins credited on completion, only while earning is enabled. */
      earnCoins: number | null;
      /** "Inclusive of 18% GST" for GST-priced variants. */
      taxNote: string | null;
      feeNotice: string | null;
      /** Price is shown but booking isn't possible (purchasable=false). */
      unavailableReason: string | null;
    };

const isZeroAmount = (value: string | null) => typeof value === 'string' && /^0+(\.0+)?$/.test(value);

/**
 * Whole-number badge text that never overstates the backend's discount:
 * rounds down, and caps at 99 while anything is still payable, so 99.6% on a
 * ₹1 price never reads "100% OFF". Returns null when there's nothing to show.
 */
export function discountPercentLabel(percent: number, payable: string | null): number | null {
  if (!Number.isFinite(percent) || percent <= 0) return null;
  const whole = Math.floor(percent);
  const capped = isZeroAmount(payable) ? Math.min(whole, 100) : Math.min(whole, 99);
  return capped >= 1 ? capped : null;
}

export function getServicePriceDisplay(pricing: ServicePricing): ServicePriceDisplay | null {
  if (pricing.enquiry_only) return { kind: 'enquiry', feeNotice: null };

  // Base service price only (MRP excl. GST): GST, fees and RP redemption appear in Bill
  // Details. Legacy payloads without a display price keep their GST-inclusive payable.
  const baseAmount = pricing.display_price ?? pricing.payable;
  const payable = formatInr(baseAmount);
  // Never fall back to ₹0 or "Free" for a bookable service with no price.
  if (!payable) return null;

  // The comparison amounts are GST-inclusive, so a struck price is only comparable with
  // the legacy payable; an exclusive display price keeps the offer as its % badge.
  const exclusive = pricing.display_price != null && payable !== formatInr(pricing.payable);
  const compare = formatInr(pricing.compare_at_price ?? (pricing.discount_percent !== null ? pricing.regular_payable : null));
  const hasOffer = compare !== null && compare !== formatInr(pricing.payable);
  const percentLabel = hasOffer && pricing.discount_percent !== null
    ? discountPercentLabel(pricing.discount_percent, pricing.payable)
    : null;

  return {
    kind: 'price',
    payable,
    // The struck price stays even without a whole-number badge (e.g. a 0.4% offer).
    regular: hasOffer && !exclusive ? compare : null,
    payableAsMrp: false,
    discountLabel: percentLabel ? `${percentLabel}% OFF` : null,
    // Reward-adjusted prices, GST and fees are Bill Details only.
    rp: null,
    coinsLabel: null,
    earnCoins: pricing.can_earn && pricing.earn_coins > 0 ? pricing.earn_coins : null,
    taxNote: null,
    feeNotice: null,
    unavailableReason: pricing.purchasable ? null : pricing.unavailable_reason,
  };
}

export type BundlePriceDisplay =
  | { kind: 'enquiry' }
  | { kind: 'price'; amount: string; prefix: string; basisNote: string | null };

export function getBundlePriceDisplay(pricing: BundlePricing): BundlePriceDisplay | null {
  if (pricing.enquiry_only) return { kind: 'enquiry' };
  const amount = formatInr(pricing.from_price);
  if (!amount) return null;
  if (pricing.price_basis === 'fixed_bundle') {
    return { kind: 'price', amount, prefix: '', basisNote: null };
  }
  if (pricing.price_basis === 'all_services_selected') {
    // The total when every service in the pack is chosen, not a minimum price.
    return { kind: 'price', amount, prefix: '', basisNote: 'with all services' };
  }
  return { kind: 'price', amount, prefix: 'From ', basisNote: null };
}

export type ListingPrice =
  | { kind: 'enquiry' }
  | {
      kind: 'price';
      price: string;
      oldPrice: string | null;
      /** Whole-percent badge text without the "OFF" ("13%"). */
      discount: string | null;
      rpPrice: string | null;
      /** Coins the RP Price uses (0 when the backend doesn't say). */
      rpCoins: number;
      earnCoins: number | null;
    };

/**
 * Card props from a row's raw `customer_pricing` (related, top picks, campaign rows).
 * Returns null when the row has no valid customer_pricing (older servers): the caller
 * then keeps its plain listing price without strike-throughs or coin claims.
 */
export function listingPriceFromCustomerPricing(raw: unknown, item?: unknown): ListingPrice | null {
  const pricing = parseCustomerPricing(raw, item);
  if (!pricing) return null;
  const display = getServicePriceDisplay(pricing);
  if (!display) return null;
  if (display.kind === 'enquiry') return { kind: 'enquiry' };
  return {
    kind: 'price',
    price: display.payable,
    oldPrice: display.regular,
    discount: display.discountLabel ? display.discountLabel.replace(/ OFF$/, '') : null,
    rpPrice: display.rp?.amount ?? null,
    rpCoins: display.rp?.coins ?? 0,
    earnCoins: display.earnCoins,
  };
}
