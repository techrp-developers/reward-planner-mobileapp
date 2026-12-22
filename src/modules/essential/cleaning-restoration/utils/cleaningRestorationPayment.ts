/**
 * Pure helpers for paying a Clean & Restoration bill. The server sets every
 * amount: the app chooses only between using the coins it may use
 * (`applicableCoins`) and using none, and reads the matching amount the
 * server already returned. Nothing here calculates a price.
 */
import type { EnquiryBill, PaymentState } from '../api/cleaningRestorationAPI';

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

export type PaymentChoice = {
  /** Coins sent as coinsToUse. */
  coins: number;
  /** The amount the customer pays by card or UPI, as the server stated it. */
  payable: number;
  total: number;
};

/** The amounts for "use coins" on or off. Undefined when the bill is not payable or incomplete. */
export function paymentChoice(bill: EnquiryBill | null | undefined, useCoins: boolean): PaymentChoice | undefined {
  if (!bill?.billAvailable || !isNumber(bill.totalAmount)) return undefined;
  const coins = useCoins && isNumber(bill.applicableCoins) && bill.applicableCoins > 0 ? bill.applicableCoins : 0;
  if (coins && !isNumber(bill.payableWithMaxCoins)) return undefined;
  return { coins, payable: coins ? (bill.payableWithMaxCoins as number) : bill.totalAmount, total: bill.totalAmount };
}

/** Whether the bill has been paid: the server's PAID payment state, a PAID status or a recorded payment. A CLOSED enquiry alone is never paid. */
export const isBillPaid = (bill: EnquiryBill | null | undefined) =>
  !!bill && (bill.paymentState === 'PAID' || bill.status === 'PAID' || !!bill.payment);

type PaymentFlags = { canPay?: boolean; paymentState?: PaymentState; status?: string };

/**
 * Pay Now follows the server: it needs canPay (a saved bill open for payment) and, when the
 * server sends it, the PAYMENT_PENDING payment state. The service status alone never shows it.
 */
export const canShowPayNow = (enquiry: PaymentFlags | null | undefined) =>
  enquiry?.canPay === true && (enquiry.paymentState === undefined || enquiry.paymentState === 'PAYMENT_PENDING');

/** Paid per the server (payment state or PAID status), never inferred from CLOSED. */
export const isEnquiryPaid = (enquiry: PaymentFlags | null | undefined) =>
  enquiry?.paymentState === 'PAID' || String(enquiry?.status || '').toUpperCase() === 'PAID';

/** Razorpay's checkout rejects with code 0 or a cancel/dismiss description when the customer closes it. */
export function isCheckoutCancelled(error: any) {
  return Number(error?.code) === 0 ||
    /cancel|dismiss|closed|back/i.test(String(error?.description || error?.error?.description || error?.error?.reason || ''));
}

/** A customer-facing message for the server's payment error codes. */
export function paymentErrorMessage(code: string | undefined, fallback?: string) {
  switch (code) {
    case 'BILL_CHANGED': return 'Your bill was updated. Please review the new amount and pay again.';
    case 'ALREADY_PAID': return 'This bill has already been paid.';
    case 'PAYMENT_NOT_OPEN': return 'Payment is not open for this enquiry right now.';
    case 'INSUFFICIENT_COINS': return 'You no longer have enough coins. Turn off coins or try again.';
    case 'PAYMENT_REVIEW': return 'We received your payment after your bill changed. Our team will review it and contact you.';
    case 'PAYMENT_VERIFICATION_FAILED': return 'We could not verify this payment. If money was taken, it will be checked automatically.';
    case 'RAZORPAY_LIVE_BLOCKED':
    case 'CLEAN_AND_RESTORATION_PAYMENTS_NOT_MIGRATED': return 'Online payment is not available right now. Please try again later.';
    default: return fallback || 'The payment could not be completed. Please try again.';
  }
}
