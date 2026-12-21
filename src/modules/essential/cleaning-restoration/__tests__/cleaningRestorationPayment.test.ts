/**
 * Final-bill payment: helpers and API calls. Bill shapes follow the server's
 * paymentService.getBill response; no amount is calculated by the app.
 */
import api from '../../../common/auth/api/axios';
import {
  createEnquiryPaymentOrder,
  getEnquiryBill,
  verifyEnquiryPayment,
  type EnquiryBill,
} from '../api/cleaningRestorationAPI';
import { canShowPayNow, isBillPaid, isCheckoutCancelled, isEnquiryPaid, paymentChoice, paymentErrorMessage } from '../utils/cleaningRestorationPayment';
import { enquiryStages } from '../utils/cleaningRestorationPresentation';

jest.mock('../../../common/auth/api/axios', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));

const mocked = api as unknown as { get: jest.Mock; post: jest.Mock };

const bill: EnquiryBill = {
  enquiryId: '31',
  enquiryNo: 'CR-2026-000031',
  status: 'PAYMENT_PENDING',
  billAvailable: true,
  canPay: true,
  billVersion: 2,
  currency: 'INR',
  items: [{ id: '1', categoryName: 'Shoes', itemName: 'Leather shoe', quantity: 1, finalPrice: 900, maxCoins: 90 }],
  pickupFee: 100,
  totalAmount: 1000,
  maxCoins: 90,
  walletBalance: 40,
  applicableCoins: 40,
  payableWithMaxCoins: 960,
  payment: null,
} as EnquiryBill;

beforeEach(() => jest.clearAllMocks());

describe('paymentChoice', () => {
  it('uses the server amounts for coins on and off', () => {
    expect(paymentChoice(bill, true)).toEqual({ coins: 40, payable: 960, total: 1000 });
    expect(paymentChoice(bill, false)).toEqual({ coins: 0, payable: 1000, total: 1000 });
  });

  it('pays the full amount when no coins apply, and refuses an incomplete bill', () => {
    expect(paymentChoice({ ...bill, applicableCoins: 0 }, true)).toEqual({ coins: 0, payable: 1000, total: 1000 });
    expect(paymentChoice({ ...bill, payableWithMaxCoins: undefined } as EnquiryBill, true)).toBeUndefined();
    expect(paymentChoice({ billAvailable: false } as EnquiryBill, true)).toBeUndefined();
    expect(paymentChoice(undefined, true)).toBeUndefined();
  });
});

describe('payment helpers', () => {
  it('treats PAID or a recorded payment as paid, not a bare CLOSED status', () => {
    expect(isBillPaid(bill)).toBe(false);
    expect(isBillPaid({ ...bill, status: 'PAID' })).toBe(true);
    expect(isBillPaid({ ...bill, status: 'CLOSED' })).toBe(false);
    expect(isBillPaid({ ...bill, status: 'CLOSED', payment: { id: '1', coinsUsed: 0, payableAmount: 1000 } } as EnquiryBill)).toBe(true);
  });

  it('recognises a closed checkout', () => {
    expect(isCheckoutCancelled({ code: 0, description: 'x' })).toBe(true);
    expect(isCheckoutCancelled({ code: 2, description: 'Payment cancelled by user' })).toBe(true);
    expect(isCheckoutCancelled({ code: 2, description: 'Card declined' })).toBe(false);
  });

  it('maps server codes to messages and keeps the fallback for unknown ones', () => {
    expect(paymentErrorMessage('BILL_CHANGED')).toMatch(/bill was updated/);
    expect(paymentErrorMessage('RAZORPAY_LIVE_BLOCKED')).toMatch(/not available/);
    expect(paymentErrorMessage('SOMETHING', 'Server said no')).toBe('Server said no');
  });
});

describe('Pay Now visibility (server state, not the service status)', () => {
  it.each([
    ['submitted', { status: 'NEW', canPay: false, paymentState: 'NOT_BILLED' }, false],
    ['under review', { status: 'CONTACTED', canPay: false, paymentState: 'NOT_BILLED' }, false],
    ['in progress', { status: 'FOLLOW_UP', canPay: false, paymentState: 'NOT_BILLED' }, false],
    ['PAYMENT_PENDING status but no saved bill', { status: 'PAYMENT_PENDING', canPay: false, paymentState: 'NOT_BILLED' }, false],
    ['PAYMENT_PENDING status with no canPay field', { status: 'PAYMENT_PENDING' }, false],
    ['bill saved, payment pending', { status: 'PAYMENT_PENDING', canPay: true, paymentState: 'PAYMENT_PENDING' }, true],
    ['already paid', { status: 'PAID', canPay: false, paymentState: 'PAID' }, false],
    ['stale canPay but paid', { status: 'PAYMENT_PENDING', canPay: true, paymentState: 'PAID' }, false],
    ['older closed enquiry', { status: 'CLOSED', canPay: false, paymentState: 'NOT_BILLED' }, false],
  ] as const)('%s', (_label, enquiry, expected) => {
    expect(canShowPayNow(enquiry)).toBe(expected);
  });

  it('never treats a closed enquiry as paid without the server saying so', () => {
    expect(isEnquiryPaid({ status: 'CLOSED', paymentState: 'NOT_BILLED' })).toBe(false);
    expect(isEnquiryPaid({ status: 'CLOSED', paymentState: 'PAID' })).toBe(true);
    expect(isBillPaid({ ...bill, paymentState: 'PAID' })).toBe(true);
  });
});

describe('payment API', () => {
  it('loads the bill', async () => {
    mocked.get.mockResolvedValue({ status: 200, data: { success: true, data: bill } });
    await expect(getEnquiryBill('31')).resolves.toEqual(bill);
    expect(mocked.get.mock.calls[0][0]).toMatch(/\/enquiries\/31\/bill$/);
  });

  it('sends only coinsToUse and billVersion when creating an order', async () => {
    const order = { paymentRequired: true, key: 'rzp_test_x', orderId: 'order_1', amount: 96000, currency: 'INR', coinsUsed: 40, enquiryId: 31 };
    mocked.post.mockResolvedValue({ status: 200, data: { success: true, data: order } });
    await expect(createEnquiryPaymentOrder('31', { coinsToUse: 40, billVersion: 2 })).resolves.toEqual(order);
    expect(mocked.post).toHaveBeenCalledWith(expect.stringMatching(/\/enquiries\/31\/payment\/order$/), { coinsToUse: 40, billVersion: 2 });
  });

  it('accepts a coins-only settlement and rejects an order without a key', async () => {
    mocked.post.mockResolvedValueOnce({ status: 200, data: { success: true, data: { paymentRequired: false, status: 'PAID', coinsUsed: 1000, amount: 0 } } });
    await expect(createEnquiryPaymentOrder('31', { coinsToUse: 1000, billVersion: 2 })).resolves.toEqual(expect.objectContaining({ paymentRequired: false }));
    mocked.post.mockResolvedValueOnce({ status: 200, data: { success: true, data: { paymentRequired: true, orderId: 'order_1', amount: 100 } } });
    await expect(createEnquiryPaymentOrder('31', { coinsToUse: 0 })).rejects.toBeTruthy();
  });

  it('verifies only when the server reports PAID', async () => {
    const result = { razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' };
    mocked.post.mockResolvedValueOnce({ status: 200, data: { success: true, data: { status: 'PAID', enquiryId: 31, paymentId: 'pay_1' } } });
    await expect(verifyEnquiryPayment('31', result)).resolves.toEqual(expect.objectContaining({ status: 'PAID' }));
    mocked.post.mockResolvedValueOnce({ status: 200, data: { success: true, data: { status: 'PAYMENT_PENDING' } } });
    await expect(verifyEnquiryPayment('31', result)).rejects.toBeTruthy();
  });
});

describe('payment stages', () => {
  it('shows payment pending, then payment received', () => {
    const pending = enquiryStages('PAYMENT_PENDING');
    expect(pending.map(stage => stage.state)).toContain('current');
    expect(pending.find(stage => stage.state === 'current')?.title).toMatch(/Payment pending/);
    const paid = enquiryStages('PAID');
    expect(paid.find(stage => /Payment received/.test(stage.title))?.state).toBe('done');
  });
});
