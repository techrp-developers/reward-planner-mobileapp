/**
 * Base service price on cards (MRP excl. GST) and the itemised Bill Details breakdown.
 * Fixtures follow the backend's buildBill() and catalogPricing() shapes; the example is the
 * local Postman preview: ₹1,000 excl. GST, 100 coins, 18% GST, ₹75 govt fee → ₹1,137.
 */
import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { parseCustomerPricing, resolveDisplayPrice } from '../../src/modules/services/utils/customerPricing';
import { getServicePriceDisplay } from '../../src/modules/services/utils/servicePriceDisplay';
import { parseBillBreakdown } from '../../src/modules/services/utils/serviceBillBreakdown';
import { formatInr } from '../../src/modules/services/utils/formatInr';
import ServicePriceDisplay from '../../src/modules/services/component/common/ServicePriceDisplay';
import ServiceBillCard from '../../src/modules/services/component/common/ServiceBillCard';

jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));

const mount = (node: React.ReactElement) => {
  let r!: renderer.ReactTestRenderer;
  act(() => { r = renderer.create(node); });
  return r;
};
const texts = (r: renderer.ReactTestRenderer) =>
  r.root.findAll(n => typeof n.type === 'string' && n.type === 'Text' && n.children.every(c => typeof c === 'string'))
    .map(n => (n.children as string[]).join(''))
    .filter(Boolean);

/** catalogPricing(): payable is GST-inclusive with fees; display_price is the base price. */
const exclusive = (extra: Record<string, unknown> = {}) => ({
  pricing_mode: 'fixed_price', enquiry_only: false, purchasable: true, cta: 'book',
  payable: '1255.00', regular_payable: '1255.00', has_offer: false,
  display_price: '1000.00', mrp_excl_gst: '1000.00', tax_inclusive: false, gst_rate: '18.00',
  govt_fee_type: 'fixed', govt_fee: '75.00', has_additional_fees: true, additional_fee_notice: 'Govt fee ₹75',
  payable_with_max_redemption: '1137.00',
  rewards: { can_redeem: true, redemption_enabled: true, max_redeem_coins: 100, can_earn: false },
  ...extra,
});

describe('display price mapping', () => {
  it('supports a row with only a nested display amount', () => {
    const parsed = parseCustomerPricing(null, { pricing: { display_price: 2500.5 } });
    expect(parsed?.display_price).toBe('2500.5');
    expect(parsed?.payable).toBeNull();
  });
  it('priority: customer_pricing.display_price, item.display_price, mrp_excl_gst, item.pricing.display_price, item.mrp_excl_gst', () => {
    expect(resolveDisplayPrice({ display_price: '1000.00', mrp_excl_gst: '900.00' }, { display_price: '800.00' })).toBe('1000.00');
    expect(resolveDisplayPrice({ mrp_excl_gst: '900.00' }, { display_price: '800.00' })).toBe('800.00');
    expect(resolveDisplayPrice({ mrp_excl_gst: '900.00' }, {})).toBe('900.00');
    expect(resolveDisplayPrice({}, { pricing: { display_price: '700.00' }, mrp_excl_gst: '600.00' })).toBe('700.00');
    expect(resolveDisplayPrice({}, { mrp_excl_gst: '600.00' })).toBe('600.00');
    expect(resolveDisplayPrice(null, null)).toBeNull();
  });

  it('accepts numbers and decimal strings; ignores null, empty and invalid values', () => {
    expect(resolveDisplayPrice({ display_price: 2500.5 })).toBe('2500.5');
    expect(resolveDisplayPrice({ display_price: null, mrp_excl_gst: '' }, { display_price: 'abc', mrp_excl_gst: '-5' })).toBeNull();
  });

  it('formats in Indian currency: 1000.00 → ₹1,000, 2500.50 → ₹2,500.50', () => {
    expect(formatInr('1000.00')).toBe('₹1,000');
    expect(formatInr('2500.50')).toBe('₹2,500.50');
    expect(formatInr('125000.00')).toBe('₹1,25,000');
  });

  it('card shows only the base price: no GST, fees, RP or payable amount', () => {
    const pricing = parseCustomerPricing(exclusive())!;
    // payable and the RP price stay available to checkout; only the display changes.
    expect(pricing).toMatchObject({ payable: '1255.00', display_price: '1000.00', payable_with_max_redemption: '1137.00' });
    for (const mode of ['card', 'variant', 'details'] as const) {
      const all = texts(mount(<ServicePriceDisplay mode={mode} pricing={pricing} />));
      expect(all).toEqual(['₹1,000']);
    }
  });

  it('legacy payloads without a display price keep the GST-inclusive payable', () => {
    const pricing = parseCustomerPricing({ payable: '250.00', regular_payable: '250.00' })!;
    expect(pricing.display_price).toBeNull();
    expect(getServicePriceDisplay(pricing)).toMatchObject({ kind: 'price', payable: '₹250' });
  });

  it('keeps the promotional badge with an exclusive price, but no GST-inclusive strike amount', () => {
    const pricing = parseCustomerPricing(exclusive({ has_offer: true, compare_at_price: '1400.00', regular_payable: '1400.00', discount_percent: 10 }))!;
    expect(getServicePriceDisplay(pricing)).toMatchObject({ payable: '₹1,000', regular: null, discountLabel: '10% OFF' });
  });

  it('enquiry-only services stay enquiry-only', () => {
    expect(getServicePriceDisplay(parseCustomerPricing({ enquiry_only: true, display_price: '1000.00' })!)).toMatchObject({ kind: 'enquiry' });
  });
});

/** buildBill() for one ₹1,000 fixed-price line. */
const bill = (over: { totals?: Record<string, unknown>; line?: Record<string, unknown>; rates?: string[] } = {}) => ({
  lines: [{
    service_name: 'Car Insurance Made Easy', quantity: 1, pricing_mode: 'fixed_price', gst_configured: true, gst_inclusive: false,
    display_price: '1000.00', mrp_excl_gst: '1000.00', gst_rate: '18.00', ...over.line,
  }],
  totals: {
    display_price: '1000.00', rp_deduction: '100.00', rp_coins: 100, gst_amount: '162.00',
    cgst_amount: null, sgst_amount: null, igst_amount: null,
    govt_fee: '75.00', follow_up_fee: '0.00', final_payable: '1137.00', ...over.totals,
  },
  gst_rates: over.rates ?? ['18.00'],
  tax_complete: true,
});

describe('parseBillBreakdown', () => {
  it('reads the server totals for the Postman example', () => {
    expect(parseBillBreakdown(bill())).toMatchObject({
      displayPrice: '1000.00', rpDeduction: '100.00', rpCoins: 100, gstAmount: '162.00', gstRate: '18',
      govtFee: '75.00', followUpFee: null, finalPayable: '1137.00',
    });
  });

  it('hides zero rewards, GST and fees', () => {
    const b = parseBillBreakdown(bill({ totals: { rp_deduction: '0.00', rp_coins: 0, gst_amount: '180.00', govt_fee: '0.00', final_payable: '1180.00' } }))!;
    expect(b).toMatchObject({ rpDeduction: null, rpCoins: 0, govtFee: null, gstAmount: '180.00' });
  });

  it('keeps CGST / SGST and IGST splits from the server', () => {
    const b = parseBillBreakdown(bill({ totals: { cgst_amount: '81.00', sgst_amount: '81.00' } }))!;
    expect(b).toMatchObject({ cgst: '81.00', sgst: '81.00', igst: null });
  });

  it('shows follow-up fees when the server adds them', () => {
    expect(parseBillBreakdown(bill({ totals: { follow_up_fee: '50.00', final_payable: '1187.00' } }))!.followUpFee).toBe('50.00');
  });

  it('no single rate for mixed GST rates', () => {
    expect(parseBillBreakdown(bill({ rates: ['18.00', '5.00'] }))!.gstRate).toBeNull();
  });

  it('uses the server total even when other adjustments are absent', () => {
    expect(parseBillBreakdown(bill({ totals: { final_payable: '1255.00' } }))?.finalPayable).toBe('1255.00');
    expect(parseBillBreakdown(bill({ rates: [] }))?.gstRate).toBe('18');
    expect(parseBillBreakdown(bill({ totals: { display_price: null } }))).toBeNull();
    expect(parseBillBreakdown(null)).toBeNull();
  });
});

describe('ServiceBillCard breakdown', () => {
  it('lists MRP excl. GST, Redeem Rewards, GST, Govt. fees and the server Total Payable', () => {
    const r = mount(<ServiceBillCard itemTotal={1255} total={1137} breakdown={parseBillBreakdown(bill())} />);
    const all = texts(r);
    expect(all).toEqual(expect.arrayContaining([
      'MRP excl. GST', '₹1,000',
      'Redeem Rewards (100 coins)', '−₹100',
      'GST (18%)', '+₹162',
      'Govt. / Statutory Fees', '+₹75',
      'Total Payable', '₹1,137',
    ]));
    expect(all).not.toContain('Regular price');
    expect(all).not.toContain('Included taxes & fees');
  });

  it('without redemption: no reward row; GST and total follow the server preview', () => {
    const b = parseBillBreakdown(bill({ totals: { rp_deduction: '0.00', rp_coins: 0, gst_amount: '180.00', final_payable: '1255.00' } }));
    const all = texts(mount(<ServiceBillCard itemTotal={1255} total={1255} breakdown={b} />));
    expect(all.join(' ')).not.toMatch(/Redeem Rewards/);
    expect(all).toEqual(expect.arrayContaining(['+₹180', '₹1,255']));
  });

  it('without a breakdown the legacy GST-inclusive bill is unchanged', () => {
    const all = texts(mount(<ServiceBillCard itemTotal={250} total={250} />));
    expect(all).toEqual(expect.arrayContaining(['Regular price', 'Final payable']));
  });
});
