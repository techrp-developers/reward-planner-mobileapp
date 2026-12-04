import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Switch, Text } from 'react-native';

import { parseCustomerPricing, parseCustomerRp } from '../../src/modules/services/utils/customerPricing';
import {
  getServicePriceDisplay,
  listingPriceFromCustomerPricing,
} from '../../src/modules/services/utils/servicePriceDisplay';
import { normalizeServiceData } from '../../src/modules/services/utils/normalizeServiceData';
import { variantPrice } from '../../src/modules/services/utils/serviceDetailsContent';
import { parseServiceSupport } from '../../src/modules/services/utils/serviceSupport';

jest.mock('../../src/theme/ThemeContext', () => ({
  useAppTheme: () => ({ isDark: false, theme: { text: '#111', secondaryText: '#555' } }),
}));
const mockGetServiceByCategory = jest.fn();
jest.mock('../../src/modules/services/api/ServiceAPI', () => ({
  getServiceByCategory: (...args: unknown[]) => mockGetServiceByCategory(...args),
}));

const ServicePriceDisplay = require('../../src/modules/services/component/common/ServicePriceDisplay').default;
const ServiceBillCard = require('../../src/modules/services/component/common/ServiceBillCard').default;
const { getCategoryServices } = require('../../src/modules/services/services/categoryServices');

const details = require('./fixtures/details-1.json');
const byCategory = require('./fixtures/by-category-3.json');

/** Real PAN variant 14 customer_pricing (local backend, wallet settlement disabled). */
const livePan = details.data.variants[0].customer_pricing;

/** customer_pricing.v1 with overrides (nested rewards merged). */
const v1 = (over: Record<string, unknown> = {}, rewards: Record<string, unknown> = {}) => ({
  ...livePan,
  ...over,
  rewards: { ...livePan.rewards, ...rewards },
});
const enabledRewards = {
  can_redeem: true, redemption_enabled: true, max_redeem_coins: 50, max_redemption_is_conditional: true,
  can_earn: true, earning_enabled: true, earn_coins: 50,
};

const mount = (element: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => { r = TestRenderer.create(element); });
  return r;
};

const texts = (node: TestRenderer.ReactTestRenderer) =>
  node.root.findAllByType(Text).map(t => {
    const flat = (c: unknown): string => Array.isArray(c) ? c.map(flat).join('') : typeof c === 'string' || typeof c === 'number' ? String(c) : (c as any)?.props ? flat((c as any).props.children) : '';
    return flat(t.props.children);
  });

describe('customer_pricing.v1 parsing (real responses)', () => {
  it('live PAN variant: ₹250, no offer, no RP Price or earning while settlement is off', () => {
    const pricing = parseCustomerPricing(livePan)!;
    expect(pricing).toMatchObject({ payable: '250.00', compare_at_price: null, can_redeem: false, can_earn: false, purchasable: true, variant_id: 14 });
    expect(getServicePriceDisplay(pricing)).toMatchObject({
      kind: 'price', payable: '₹250', regular: null, discountLabel: null, rp: null, earnCoins: null, taxNote: null,
    });
  });

  it('never advertises configured_* reward values', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({}, { configured_earn_coins: 500, configured_max_redeem_coins: 500 }))!);
    expect(display).toMatchObject({ rp: null, earnCoins: null });
  });

  it('valid MRP with a live offer: struck compare_at_price and whole-percent badge', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({
      payable: '1150.00', regular_payable: '1350.00', offer_payable: '1150.00', has_offer: true,
      compare_at_price: '1350.00', discount_percent: 14,
    }))!);
    expect(display).toMatchObject({ payable: '₹1,150', regular: '₹1,350', discountLabel: '14% OFF' });
  });

  it('no strike-through without has_offer, even if regular/original prices differ', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({
      payable: '250.00', regular_payable: '350.00', has_offer: false, compare_at_price: null, discount_percent: null,
    }))!);
    expect(display).toMatchObject({ regular: null, discountLabel: null });
  });

  it('ignores a compare_at_price that is not above the payable', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({ has_offer: true, compare_at_price: '250.00', discount_percent: 5 }))!);
    expect(display).toMatchObject({ regular: null, discountLabel: null });
  });

  it('RP Price available: conditional, with the coins the backend says', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({ payable_with_max_redemption: '200.00' }, enabledRewards))!);
    expect(display).toMatchObject({ rp: { amount: '₹200', coins: 50, conditional: true }, coinsLabel: 'RP ₹200 with eligible RP coin redemption', earnCoins: 50 });
  });

  it('partial redemption keeps the exact backend RP amount (no rounding)', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({ payable: '250.60', payable_with_max_redemption: '230.60' }, { ...enabledRewards, max_redeem_coins: 20 }))!);
    expect(display).toMatchObject({ payable: '₹250.60', rp: { amount: '₹230.60', coins: 20 } });
  });

  it('redemption disabled or blocked by an offer: no RP Price', () => {
    for (const rewards of [
      { ...enabledRewards, redemption_enabled: false },
      { ...enabledRewards, can_redeem: false },
      { ...enabledRewards, redemption_blocked_by_offer: true },
    ]) {
      expect(getServicePriceDisplay(parseCustomerPricing(v1({ payable_with_max_redemption: '200.00' }, rewards))!)).toMatchObject({ rp: null });
    }
  });

  it('RP Price equal to the payable is not shown', () => {
    expect(getServicePriceDisplay(parseCustomerPricing(v1({ payable_with_max_redemption: '250.00' }, enabledRewards))!)).toMatchObject({ rp: null });
  });

  it('earning unavailable: no reward amount even with earn_coins', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({}, { can_earn: true, earning_enabled: false, earn_coins: 50 }))!);
    expect(display).toMatchObject({ earnCoins: null });
  });

  it('GST and additional fee notices come from the backend', () => {
    const display = getServicePriceDisplay(parseCustomerPricing(v1({
      pricing_mode: 'fixed_price', gst_rate: '18.00', tax_inclusive: true,
      has_additional_fees: true, additional_fee_notice: 'Government fee at actuals, collected later.',
    }))!);
    expect(display).toMatchObject({ taxNote: 'Inclusive of 18% GST', feeNotice: 'Government fee at actuals, collected later.' });
  });

  it('enquiry-only (real Super Top-up shape): no amounts at all', () => {
    const pricing = parseCustomerPricing({
      contract: 'customer_pricing.v1', variant_id: 24, service_id: 18, pricing_mode: 'enquiry_only', configured_pricing_mode: 'legacy',
      available: true, enquiry_only: true, purchasable: false, cta: 'enquire', unavailable_reason: 'Price on enquiry.',
      payable: null, regular_payable: null, offer_payable: null, has_offer: false, discount_percent: null, compare_at_price: null,
    })!;
    expect(pricing).toMatchObject({ enquiry_only: true, payable: null, can_redeem: false, can_earn: false });
    expect(getServicePriceDisplay(pricing)).toEqual({ kind: 'enquiry', feeNotice: null });
    expect(listingPriceFromCustomerPricing({ ...livePan, enquiry_only: true, payable: null, cta: 'enquire' })).toEqual({ kind: 'enquiry' });
  });

  it('not purchasable: price stays visible with the backend reason', () => {
    expect(getServicePriceDisplay(parseCustomerPricing(v1({ purchasable: false, unavailable_reason: 'Temporarily unavailable.' }))!))
      .toMatchObject({ payable: '₹250', unavailableReason: 'Temporarily unavailable.' });
  });

  it('rejects a bookable row without a valid payable (never ₹0 or Free)', () => {
    expect(parseCustomerPricing(v1({ payable: null }))).toBeNull();
    expect(parseCustomerPricing(v1({ payable: 'free' }))).toBeNull();
    expect(listingPriceFromCustomerPricing(undefined)).toBeNull();
  });
});

/** customer_pricing with the approved price_display block (§1.5). */
const withDisplay = (pd: Record<string, unknown>, over: Record<string, unknown> = {}) => v1({
  ...over,
  price_display: {
    mrp: '250.00', mrp_source: 'regular_price', service_price: '250.00', has_strike_through: false,
    discount_percent: null, discount_source: null, rp_available: false, rp_price: null, rp_redeem_coins: 0,
    rp_benefit: '0.00', rp_unavailable_reason: 'Reward points are not available for services right now.',
    rp_requires_wallet_balance: true, earn_available: false, earn_coins: 0,
    configured: { rp_redeem_coins: 500, earn_coins: 500 },
    ...pd,
  },
});

describe('customer_pricing.price_display (wallet disabled and enabled)', () => {
  it('wallet disabled: one plain price, nothing from configured', () => {
    const pricing = parseCustomerPricing(withDisplay({}))!;
    expect(pricing).toMatchObject({ payable: '250.00', mrp: '250.00', compare_at_price: null, can_redeem: false, can_earn: false });
    expect(getServicePriceDisplay(pricing)).toMatchObject({ payable: '₹250', regular: null, payableAsMrp: false, rp: null, earnCoins: null });
  });

  it('wallet enabled (doc example PAN v14): RP ₹200, 50 coins, ₹50 benefit, earn 50', () => {
    const pricing = parseCustomerPricing(withDisplay({
      rp_available: true, rp_price: '200.00', rp_redeem_coins: 50, rp_benefit: '50.00', rp_unavailable_reason: null,
      earn_available: true, earn_coins: 50,
    }))!;
    expect(getServicePriceDisplay(pricing)).toMatchObject({
      payable: '₹250', regular: null, payableAsMrp: true,
      rp: { amount: '₹200', coins: 50, benefit: '₹50', conditional: true }, earnCoins: 50,
    });
  });

  it('MRP ₹300 / RP ₹250 without an offer: MRP label, no strike, no percentage', () => {
    const pricing = parseCustomerPricing(withDisplay({
      mrp: '300.00', service_price: '300.00', rp_available: true, rp_price: '250.00', rp_redeem_coins: 50, rp_benefit: '50.00',
    }, { payable: '300.00', regular_payable: '300.00' }))!;
    expect(getServicePriceDisplay(pricing)).toMatchObject({
      payable: '₹300', regular: null, discountLabel: null, payableAsMrp: true, rp: { amount: '₹250' },
    });
  });

  it('live offer: struck MRP only with has_strike_through', () => {
    const on = parseCustomerPricing(withDisplay({ mrp: '300.00', has_strike_through: true, discount_percent: 16.67 }))!;
    expect(getServicePriceDisplay(on)).toMatchObject({ payable: '₹250', regular: '₹300', discountLabel: '16% OFF', payableAsMrp: false });
    const off = parseCustomerPricing(withDisplay({ mrp: '300.00', has_strike_through: false, discount_percent: 16.67 }))!;
    expect(getServicePriceDisplay(off)).toMatchObject({ regular: null, discountLabel: null });
  });

  it('rp_available with an RP Price not below the service price is ignored', () => {
    const pricing = parseCustomerPricing(withDisplay({ rp_available: true, rp_price: '250.00', rp_redeem_coins: 10 }))!;
    expect(getServicePriceDisplay(pricing)).toMatchObject({ rp: null });
  });

  it('earn_available false hides earning even with earn_coins', () => {
    expect(getServicePriceDisplay(parseCustomerPricing(withDisplay({ earn_coins: 40 }))!)).toMatchObject({ earnCoins: null });
  });
});

describe('customerRp (cart data.pricing, preview summary.rp)', () => {
  it('wallet disabled: no RP Price, reason kept', () => {
    expect(parseCustomerRp({
      payable_without_redemption: '500.00', wallet_coins: 120, configured_rp_redeem_coins: 100,
      rp_available: false, rp_price: null, rp_redeem_coins: 0, rp_benefit: '0.00', rp_unavailable_reason: 'Not available right now.',
    })).toMatchObject({ rpAvailable: false, rpPrice: null, rpRedeemCoins: 0, rpBenefit: null, unavailableReason: 'Not available right now.' });
  });

  it('wallet enabled: whole-order RP Price as the server sends it', () => {
    expect(parseCustomerRp({
      payable_without_redemption: '500.00', wallet_coins: 60, configured_rp_redeem_coins: 100,
      rp_available: true, rp_price: '440.00', rp_redeem_coins: 60, rp_benefit: '60.00', rp_limited_by_wallet: true,
    })).toEqual({
      rpAvailable: true, rpPrice: '440.00', rpRedeemCoins: 60, rpBenefit: '60.00', payableWithoutRedemption: '500.00',
      walletCoins: 60, limitedByWallet: true, unavailableReason: null,
    });
  });

  it('rejects malformed input', () => {
    expect(parseCustomerRp(null)).toBeNull();
    expect(parseCustomerRp({ rp_available: true, rp_price: 'abc', rp_redeem_coins: 5 })).toMatchObject({ rpAvailable: false });
  });
});

describe('surfaces use the same pricing', () => {
  it('category list: starting variant pricing, From only with is_starting_price', async () => {
    mockGetServiceByCategory.mockResolvedValueOnce({ success: true, type: 'list', ...byCategory.data });
    const result = await getCategoryServices(3);
    expect(result.kind).toBe('list');
    const pan = result.services[0];
    expect(pan).toMatchObject({ id: 1, isStartingPrice: false, startingVariantId: 14 });
    expect(getServicePriceDisplay(pan.pricing)).toMatchObject({ payable: '₹250', regular: null, rp: null });
  });

  it('details: each variant keeps its own pricing; the legacy ₹350 is never shown', () => {
    const data = normalizeServiceData(details)!;
    expect(data.variants.map(v => [v.id, v.pricing?.payable])).toEqual([[14, '250.00'], [15, '250.00'], [16, '250.00']]);
    expect(details.data.service.listed_price_legacy).toBe('350.00');
    expect(variantPrice(data.variants[0])).toEqual({ price: '₹250', regular: null });
  });

  it('variant switch never reuses another variant’s MRP or RP Price', () => {
    const a = { price: '250.00', offerPrice: null, regularPrice: null, pricing: parseCustomerPricing(v1({ has_offer: true, compare_at_price: '300.00', discount_percent: 16 })) };
    const b = { price: '500.00', offerPrice: null, regularPrice: null, pricing: parseCustomerPricing(v1({ variant_id: 15, payable: '500.00' })) };
    expect(variantPrice(a)).toEqual({ price: '₹250', regular: '₹300' });
    expect(variantPrice(b)).toEqual({ price: '₹500', regular: null });
  });

  it('approved trust statistics objects render as text (not [object Object])', () => {
    const data = normalizeServiceData({ success: true, data: { ...details.data, variants: [{ ...details.data.variants[0], trust_stats: [{ id: 1, label: 'Applications filed', value: '1,200+' }] }] } })!;
    expect(data.variants[0].trust_stats).toEqual(['1,200+ Applications filed']);
  });
});

describe('ServicePriceDisplay component', () => {
  it('card with an offer: dark price, struck MRP, badge, Product-style RP line', () => {
    const r = mount(
      <ServicePriceDisplay
        mode="card"
        fromPrefix
        pricing={parseCustomerPricing(v1({ has_offer: true, compare_at_price: '300.00', discount_percent: 16, payable_with_max_redemption: '200.00' }, enabledRewards))}
      />,
    );
    const all = texts(r);
    expect(all).toEqual(expect.arrayContaining(['From ₹250', 'MRP ₹300', '16% OFF', 'RP from ₹200', 'With eligible RP coin redemption', 'Earn 50 RP coins']));
  });

  it('card without an offer: "MRP ₹300" muted + orange "RP ₹250", the amount never repeated', () => {
    const r = mount(
      <ServicePriceDisplay
        mode="card"
        pricing={parseCustomerPricing(withDisplay({
          mrp: '300.00', service_price: '300.00', rp_available: true, rp_price: '250.00', rp_redeem_coins: 50, rp_benefit: '50.00',
        }, { payable: '300.00' }))}
      />,
    );
    const all = texts(r);
    expect(all).toEqual(expect.arrayContaining(['MRP ₹300', 'RP ₹250', 'With eligible RP coin redemption']));
    expect(all.filter(t => t.includes('₹300'))).toHaveLength(2); // outer "MRP ₹300" + its nested amount span
    expect(all.join(' ')).not.toMatch(/%/);
  });

  it('details: RP panel, earning and GST only when enabled', () => {
    const on = mount(
      <ServicePriceDisplay mode="details" pricing={parseCustomerPricing(v1({ payable_with_max_redemption: '200.00', gst_rate: '18.00' }, enabledRewards))} />,
    );
    expect(texts(on)).toEqual(expect.arrayContaining([
      'MRP ₹250', 'Inclusive of 18% GST', 'RP ₹200', 'With eligible RP coin redemption · uses up to 50 RP coins',
      'Earn 50 RP coins after the service is completed',
    ]));
    const off = mount(<ServicePriceDisplay mode="details" pricing={parseCustomerPricing(livePan)} />);
    expect(texts(off)).toEqual(['₹250']);
  });

  it('renders nothing for enquiry-only pricing', () => {
    const r = mount(<ServicePriceDisplay pricing={parseCustomerPricing({ enquiry_only: true, cta: 'enquire' })} />);
    expect(r.toJSON()).toBeNull();
  });
});

describe('Review & Pay bill', () => {
  it('no rewards: no toggle, no coin wording', () => {
    const r = mount(<ServiceBillCard itemTotal={250} total={250} rewards={null} earnCoins={0} />);
    expect(r.root.findAllByType(Switch)).toHaveLength(0);
    expect(texts(r).join(' ')).not.toMatch(/RP|coin/i);
  });

  it('applied redemption: coins as coins, server rupee benefit, separate earning', () => {
    const onToggle = jest.fn();
    const r = mount(
      <ServiceBillCard
        itemTotal={250} total={225} coinsUsed={50} coinsValue={25}
        rewards={{ available: 120, maxEligible: 50, selected: 50, benefit: '₹25', rpPrice: '₹225', enabled: true, onToggle }}
        earnCoins={10}
      />,
    );
    const all = texts(r);
    expect(all).toEqual(expect.arrayContaining([
      'Available', '120 coins', 'Max eligible', '50 coins', 'Selected',
      'RP benefit ₹25 applied', 'RP benefit (50 coins)', '− ₹25', 'Final payable', '₹225',
      'Earn 10 RP Coins', 'Credited to your wallet after the service is completed',
    ]));
    act(() => r.root.findByType(Switch).props.onValueChange(false));
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('coins off: shows the server RP Price to unlock, selected 0', () => {
    const r = mount(
      <ServiceBillCard
        itemTotal={250} total={250}
        rewards={{ available: 120, maxEligible: 50, selected: 0, benefit: null, rpPrice: '₹200', enabled: false, onToggle: jest.fn() }}
      />,
    );
    expect(texts(r)).toEqual(expect.arrayContaining(['0 coins', 'Turn on to pay the RP Price ₹200']));
  });

  it('tax breakdown is shown as included, never added, with the shared GST rate', () => {
    const r = mount(
      <ServiceBillCard
        itemTotal={1180} total={1280}
        taxBreakdown={{ taxable_amount: '1000.00', gst_amount: '180.00', govt_fee_amount: '100.00', follow_up_fee_amount: '0.00' }}
        gstRate="18" feeNotices={['Stamp duty at actuals, collected later.']}
      />,
    );
    const all = texts(r);
    expect(all).toEqual(expect.arrayContaining([
      'Included in the final payable', 'Taxable value', '₹1,000', 'GST (18%)', '₹180', 'Government fees', '₹100',
      'Final payable', '₹1,280', 'Stamp duty at actuals, collected later.',
    ]));
    expect(all).not.toContain('Follow-up fees');
  });
});

describe('support contact', () => {
  it('shows nothing invented when no contact is approved', () => {
    expect(parseServiceSupport(null)).toBeNull();
  });
  it('builds links only for enabled channels', () => {
    expect(parseServiceSupport({
      heading: 'Need help?', call_number: '+91 98765 43210', whatsapp_number: '+919876543210', email: 'help@example.invalid',
      channels: { call: true, whatsapp: false, email: true }, working_hours: 'Mon–Sat 10–7',
    })).toEqual({
      heading: 'Need help?', message: null, callUrl: 'tel:+919876543210', callDisplay: '+91 98765 43210',
      whatsappUrl: null, emailUrl: 'mailto:help@example.invalid', workingHours: 'Mon–Sat 10–7',
    });
  });
});
