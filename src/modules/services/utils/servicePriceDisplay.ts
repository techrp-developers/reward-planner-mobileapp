// Display rules for backend prices on the Service Home. Everything here is
// formatting and gating; the amounts come from the Service Master pricing
// engine and are never recalculated in the app.
import type { BundlePricing, ServicePricing } from '../types/ServiceHomeTypes';
import { formatInr } from './formatInr';

export type ServicePriceDisplay =
  | { kind: 'enquiry'; feeNotice: string | null }
  | {
      kind: 'price';
      /** What the customer pays before coins, GST included. */
      payable: string;
      /** Struck-through comparison, only when the backend confirms a live, comparable offer. */
      regular: string | null;
      discountLabel: string | null;
      /** Conditional: depends on the customer's balance and checkout rules. */
      coinsLabel: string | null;
      feeNotice: string | null;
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
  const feeNotice = pricing.has_additional_fees ? pricing.additional_fee_notice : null;
  if (pricing.enquiry_only) return { kind: 'enquiry', feeNotice };

  const payable = formatInr(pricing.payable);
  // Never fall back to ₹0 or "Free" for a bookable service with no price.
  if (!payable) return null;

  const regular = pricing.discount_percent !== null ? formatInr(pricing.regular_payable) : null;
  const showOffer = regular !== null && regular !== payable;

  const coins = pricing.can_redeem ? formatInr(pricing.payable_with_max_redemption) : null;
  const coinsLabel = coins && coins !== payable ? `${coins} with eligible RP coins` : null;

  const percentLabel = showOffer ? discountPercentLabel(pricing.discount_percent as number, pricing.payable) : null;

  return {
    kind: 'price',
    payable,
    regular: percentLabel ? regular : null,
    discountLabel: percentLabel ? `${percentLabel}% OFF` : null,
    coinsLabel,
    feeNotice,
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
