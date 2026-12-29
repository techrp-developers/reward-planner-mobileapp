/**
 * Pricing display helpers and API calls. The estimate fixtures were produced by
 * the server's own pure calculator (pricingCalculator.js), so these assertions
 * check the app against real server output, not hand-typed numbers.
 */
import api from '../../../common/auth/api/axios';
import {
  getCategoryFormWithPricing,
  getCleaningRestorationError,
  getPricingEstimate,
  submitEnquiry,
  type PricingEstimate,
  type PricingOption,
} from '../api/cleaningRestorationAPI';
import {
  applicableOptions,
  coinLine,
  compactPriceText,
  enquiryPriceText,
  estimateHeadline,
  estimateRequestItems,
  formatRupees,
  itemPriceText,
  itemPricingRows,
  pickupFeeText,
  priceChangeMessage,
  priceParts,
  reconcileSelection,
  selectionSummary,
  serviceChoiceRequired,
  splitOptions,
  summaryRows,
  treatmentCodesFrom,
} from '../utils/cleaningRestorationPricing';
import fixtures from './fixtures/pricingEstimates.json';

jest.mock('../../../common/auth/api/axios', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));

const fixed = fixtures.fixed as unknown as PricingEstimate;
const ranged = fixtures.ranged as unknown as PricingEstimate;
const shoeOption = fixtures.option as unknown as PricingOption;
const rangeOption = fixtures.rangeOption as unknown as PricingOption;

/** The Sports Shoe options as the local server returns them. */
const sportsShoe: PricingOption[] = [
  { ...shoeOption, optionId: '1:SHOE_CLEANING', treatmentCode: null, isDefault: false },
  { ...shoeOption, optionId: '1:PREMIUM', serviceCode: 'PREMIUM_SNEAKER_LAUNDRY', serviceName: 'Premium Sneaker / Shoe Laundry', rpPrice: 500, standardPrice: 599, pricingVersion: 3, treatmentCode: null },
  { ...shoeOption, optionId: '1:ODOUR', serviceCode: 'ODOUR_REMOVAL', serviceName: 'Odour Removal Treatment', priceRole: 'ADD_ON', pricingType: 'STARTING_FROM', rpPrice: 400, treatmentCode: 'ODOUR_REMOVAL' },
  { ...shoeOption, optionId: '1:PROTECT', serviceCode: 'WATER_STAIN_PROTECTION', serviceName: 'Water / Stain Protection', priceRole: 'ADD_ON', pricingType: 'QUOTE_ON_INSPECTION', rpPrice: 1349, requiresInspection: true, treatmentCode: null },
];

describe('formatting', () => {
  test('uses Indian digit grouping without Intl', () => {
    expect(formatRupees(0)).toBe('₹0');
    expect(formatRupees(300)).toBe('₹300');
    expect(formatRupees(1900)).toBe('₹1,900');
    expect(formatRupees(123456)).toBe('₹1,23,456');
    expect(formatRupees(10000000)).toBe('₹1,00,00,000');
    expect(formatRupees(449.5)).toBe('₹449.50');
  });

  test('a narrow card keeps the server text up to its first separator', () => {
    expect(compactPriceText('From ₹300 · 2 service options')).toBe('₹300 onwards');
    expect(compactPriceText('Est. ₹449 · final quote after inspection')).toBe('Est. ₹449');
    expect(compactPriceText('₹500 per seat')).toBe('₹500 per seat');
    expect(compactPriceText('Price on enquiry')).toBe('Price on enquiry');
    expect(compactPriceText(undefined)).toBeUndefined();
  });
});

describe('service options', () => {
  test('an option tied to a treatment applies only once that treatment is selected', () => {
    expect(applicableOptions(sportsShoe, ['DEEP_CLEANING']).map(option => option.serviceCode))
      .toEqual(['SHOE_CLEANING', 'PREMIUM_SNEAKER_LAUNDRY', 'WATER_STAIN_PROTECTION']);
    expect(applicableOptions(sportsShoe, ['DEEP_CLEANING', 'ODOUR_REMOVAL']).map(option => option.serviceCode))
      .toContain('ODOUR_REMOVAL');
  });

  test('unavailable options and fees are never offered', () => {
    const options = [...sportsShoe, { ...shoeOption, serviceCode: 'X', available: false }, { ...shoeOption, serviceCode: 'PICKUP_DELIVERY', priceRole: 'FEE' }];
    expect(applicableOptions(options, []).map(option => option.serviceCode)).not.toEqual(expect.arrayContaining(['X', 'PICKUP_DELIVERY']));
  });

  test('two or more main services need a choice; the cheapest is never assumed', () => {
    const { base, addOns } = splitOptions(applicableOptions(sportsShoe, []));
    expect(base).toHaveLength(2);
    expect(addOns.map(option => option.serviceCode)).toEqual(['WATER_STAIN_PROTECTION']);
    expect(serviceChoiceRequired(base)).toBe(true);
    expect(reconcileSelection({ addOnServiceCodes: [] }, base).serviceCode).toBeUndefined();
  });

  test('a single main service is preselected with its displayed version', () => {
    const selection = reconcileSelection({ addOnServiceCodes: [] }, [sportsShoe[0]]);
    expect(selection).toEqual({ serviceCode: 'SHOE_CLEANING', addOnServiceCodes: [], pricingVersion: 2 });
    expect(serviceChoiceRequired([sportsShoe[0]])).toBe(false);
  });

  test('choices ruled out by a treatment change are dropped; unchanged input returns the same object', () => {
    const picked = { serviceCode: 'PREMIUM_SNEAKER_LAUNDRY', addOnServiceCodes: ['ODOUR_REMOVAL'], pricingVersion: 3 };
    const withOdour = applicableOptions(sportsShoe, ['ODOUR_REMOVAL']);
    expect(reconcileSelection(picked, withOdour)).toBe(picked);
    const without = reconcileSelection(picked, applicableOptions(sportsShoe, ['DEEP_CLEANING']));
    expect(without).toEqual({ serviceCode: 'PREMIUM_SNEAKER_LAUNDRY', addOnServiceCodes: [], pricingVersion: 3 });
  });

  test('a changed price version is adopted from the refreshed options', () => {
    const picked = { serviceCode: 'SHOE_CLEANING', addOnServiceCodes: [], pricingVersion: 2 };
    const refreshed = sportsShoe.map(option => option.serviceCode === 'SHOE_CLEANING' ? { ...option, pricingVersion: 4 } : option);
    expect(reconcileSelection(picked, refreshed).pricingVersion).toBe(4);
  });

  test('the selection reads as names', () => {
    expect(selectionSummary({ serviceCode: 'SHOE_CLEANING', addOnServiceCodes: ['ODOUR_REMOVAL'] }, sportsShoe))
      .toBe('Shoe Cleaning + Odour Removal Treatment');
    expect(selectionSummary({ addOnServiceCodes: [] }, sportsShoe)).toBeUndefined();
  });
});

describe('price card', () => {
  test('fixed price: struck standard price, RP price, saving and unit', () => {
    expect(priceParts(shoeOption)).toEqual({ price: '₹300', standard: '₹399', savings: 'Save ₹99', unit: 'per pair' });
  });

  test('range price shows both ends and no single amount', () => {
    expect(priceParts(rangeOption)).toEqual({ price: '₹475–₹1,900', standard: '₹500–₹2,000', unit: 'per piece' });
  });

  test('prefixes say when a price is a starting point or an estimate', () => {
    expect(priceParts({ ...shoeOption, pricingType: 'STARTING_FROM', rpPrice: 400, standardPrice: 499, directSavings: 99 })?.price).toBe('₹400 onwards');
    expect(priceParts({ ...shoeOption, pricingType: 'QUOTE_ON_INSPECTION', rpPrice: 449 })?.price).toBe('Est. ₹449');
    expect(priceParts({ ...shoeOption, available: false })).toBeUndefined();
  });

  test('the coin line follows wallet availability', () => {
    // A low balance: 10 coins apply, so the customer pays ₹290.
    expect(coinLine(shoeOption)).toEqual({ text: 'Use 10 coins → You pay ₹290' });
    expect(coinLine({ ...shoeOption, walletAvailability: 'NOT_SIGNED_IN', applicableCoins: null, employeePays: null }))
      .toEqual({ text: 'Up to 36 coins can be used', hint: 'Sign in to see your price' });
    expect(coinLine({ ...shoeOption, walletAvailability: 'UNAVAILABLE', applicableCoins: null, employeePays: null }))
      .toEqual({ text: 'Up to 36 coins can be used' });
    expect(coinLine({ ...shoeOption, applicableCoins: 0, employeePays: 300 })?.hint).toBe('No reward coins available right now');
    expect(coinLine({ ...shoeOption, canRedeemReward: false })).toBeUndefined();
    expect(coinLine(rangeOption)).toEqual({ text: 'Use up to 228 coins → You pay ₹418–₹1,672' });
  });
});

describe('estimate', () => {
  test('request items carry the selection, treatments and quantity, never a price', () => {
    const items = estimateRequestItems([
      { categoryId: '1', quantity: '2', answers: { treatment: ['DEEP_CLEANING'] }, serviceCode: 'SHOE_CLEANING', addOnServiceCodes: [] },
      { categoryId: '13', quantity: '1', answers: { seat_count: 3 }, addOnServiceCodes: ['ODOUR_REMOVAL'] },
    ]);
    expect(items).toEqual([
      { categoryId: '1', quantity: 2, treatmentCodes: ['DEEP_CLEANING'], serviceCode: 'SHOE_CLEANING' },
      { categoryId: '13', quantity: 1, seatCount: 3, addOnServiceCodes: ['ODOUR_REMOVAL'] },
    ]);
    expect(JSON.stringify(items)).not.toMatch(/price|rp|coins/i);
    expect(estimateRequestItems([{ categoryId: '1', quantity: '', answers: {}, addOnServiceCodes: [] }])).toBeNull();
    expect(estimateRequestItems([{ categoryId: '1', quantity: '100', answers: {}, addOnServiceCodes: [] }])).toBeNull();
    expect(treatmentCodesFrom({ treatment: 'STAIN_REMOVAL' })).toEqual(['STAIN_REMOVAL']);
  });

  test('an incomplete estimate is never called a total', () => {
    const headline = estimateHeadline(fixed, fixed.items);
    expect(headline).toEqual({
      title: 'Estimated total (excludes items to be confirmed)',
      amount: '₹650',
      standard: '₹898',
      coins: '50 coins used',
    });
  });

  test('a range estimate shows the payable range, not single amounts', () => {
    expect(estimateHeadline(ranged, ranged.items)).toEqual({ title: 'Estimated total', amount: '₹682–₹1,936', coins: '93–264 coins used' });
  });

  test('nothing priced yet asks for a choice or says price on enquiry, never ₹0', () => {
    expect(estimateHeadline({ pricedItemCount: 0, isComplete: false }, [{ pricingStatus: 'PENDING_SELECTION' }]).placeholder)
      .toBe('Choose a service option to see the price');
    expect(estimateHeadline({ pricedItemCount: 0, isComplete: false }, [{ pricingStatus: 'ENQUIRY_ONLY' }]))
      .toEqual({ title: 'Estimated total', placeholder: 'Price on enquiry' });
  });

  test('without a known balance the amount is labelled as before coins', () => {
    const headline = estimateHeadline({ ...fixed, walletAvailability: 'UNAVAILABLE', applicableCoins: null, estimatedEmployeePayable: null });
    expect(headline.amount).toBe('₹700');
    expect(headline.amountNote).toBe('before reward coins');
  });

  test('breakdown: lines, savings, shared coins, pending pickup and the estimated total', () => {
    const rows = [
      ...fixed.items.flatMap((item, index) => itemPricingRows(item, `Item ${index}`, `i${index}`)),
      ...summaryRows(fixed),
    ];
    expect(rows.map(row => [row.label, row.value])).toEqual([
      ['Shoe Cleaning · 1 pair', '₹300'],
      ['Backpack Cleaning · 1 piece', '₹400'],
      ['Standard price', '₹898'],
      ['RP price', '₹700'],
      ['You save', '−₹198'],
      ['Reward coins (50 coins)', '−₹50'],
      ['Pickup & delivery', 'To be confirmed'],
      ['Estimated you pay', '₹650'],
    ]);
  });

  test('item statuses read as the guide asks', () => {
    expect(itemPricingRows({ pricingStatus: 'PENDING_SELECTION' }, 'Nike shoes', 'x')[0]).toMatchObject({ label: 'Nike shoes', value: 'Select a service to see price', tone: 'pending' });
    expect(itemPricingRows({ pricingStatus: 'ENQUIRY_ONLY' }, 'Sofa', 'x')[0]).toMatchObject({ value: 'Price on enquiry' });
    expect(itemPriceText(fixed.items[0])).toEqual({ text: 'Est. ₹300' });
    expect(itemPriceText(ranged.items[1])).toEqual({ text: 'Est. ₹475–₹1,900' });
  });

  test('the pickup line: hidden when not requested, never discounted with coins', () => {
    expect(pickupFeeText(ranged)).toBeUndefined();
    expect(pickupFeeText(fixed)).toMatch(/confirmed on call/);
    expect(pickupFeeText({ pickupFeeStatus: 'INCLUDED', pickupFee: 199 })).toBe('Pickup & delivery: ₹199. Reward coins can’t be used for this fee.');
  });

  test('saved enquiries: estimate or price on enquiry', () => {
    expect(enquiryPriceText(fixed)).toBe('Est. ₹650');
    expect(enquiryPriceText(null, 'Price on enquiry')).toBe('Price on enquiry');
    expect(enquiryPriceText(undefined, undefined)).toBeUndefined();
  });

  test('price change message names both amounts when known', () => {
    expect(priceChangeMessage(fixed, { ...fixed, estimatedEmployeePayable: 670 })).toBe('Prices updated: ₹650 → ₹670. Review and submit again.');
    expect(priceChangeMessage(undefined, fixed)).toBe('Prices were updated. Review the new estimate and submit again.');
  });
});

describe('API (mocked client, nothing reaches a server)', () => {
  beforeEach(() => jest.clearAllMocks());

  test('the form call sends the provider and returns the fields with the prices beside them', async () => {
    (api.get as jest.Mock).mockResolvedValue({
      data: {
        success: true,
        data: [{ fieldKey: 'treatment', label: 'Treatment', inputType: 'MULTI_SELECT', isRequired: true, options: [{ code: 'DEEP_CLEANING', label: 'Deep cleaning' }] }],
        pricing: { displayText: 'From ₹300 · 2 service options', selectionRequired: true },
        pricingOptions: sportsShoe,
      },
    });
    const result = await getCategoryFormWithPricing('1', '1');
    expect(api.get).toHaveBeenCalledWith('/v1/essential/clean-and-restoration/categories/1/form', { params: { providerId: '1' } });
    expect(result.fields[0].fieldKey).toBe('treatment');
    expect(result.pricing?.displayText).toBe('From ₹300 · 2 service options');
    expect(result.pricingOptions).toHaveLength(4);
  });

  test('an older server without pricing still loads the form', async () => {
    (api.get as jest.Mock).mockResolvedValue({ data: { success: true, data: [] } });
    expect(await getCategoryFormWithPricing('1')).toEqual({ fields: [], pricing: null, pricingOptions: [] });
    expect(api.get).toHaveBeenCalledWith('/v1/essential/clean-and-restoration/categories/1/form', undefined);
  });

  test('the estimate posts the request and checks the answer shape', async () => {
    (api.post as jest.Mock).mockResolvedValue({ data: { success: true, data: fixed } });
    const request = { providerId: '1', pickupRequired: true, items: [{ categoryId: '1', quantity: 1, serviceCode: 'SHOE_CLEANING' }] };
    await expect(getPricingEstimate(request)).resolves.toMatchObject({ estimatedEmployeePayable: 650 });
    expect(api.post).toHaveBeenCalledWith('/v1/essential/clean-and-restoration/pricing/estimate', request);
    (api.post as jest.Mock).mockResolvedValue({ data: { success: true, data: { total: 1 } } });
    await expect(getPricingEstimate(request)).rejects.toThrow('The price estimate was not in the expected format.');
  });

  test('submission sends the selection and returns the saved estimate', async () => {
    (api.post as jest.Mock).mockResolvedValue({
      status: 201,
      data: { success: true, data: { enquiryId: '9', enquiryNo: 'RP-1', status: 'NEW', pricing: fixed } },
    });
    const payload = {
      providerId: '1', serviceTypeId: '1', customerName: 'Test', customerMobile: '9876543210', cityArea: 'Pune', pincode: '411001', pickupRequired: true,
      items: [{ categoryId: '1', itemName: 'Shoes', quantity: 1, answers: {}, serviceCode: 'SHOE_CLEANING', addOnServiceCodes: [], pricingVersion: 2 }],
    };
    const result = await submitEnquiry(payload);
    expect(api.post).toHaveBeenCalledWith('/v1/essential/clean-and-restoration/enquiries', payload);
    expect(result.pricing?.estimatedEmployeePayable).toBe(650);
  });

  test('a 409 PRICE_CHANGED exposes the new estimate', () => {
    const error = { response: { status: 409, data: { success: false, code: 'PRICE_CHANGED', message: 'Prices changed', data: { estimate: fixed } } } };
    const parsed = getCleaningRestorationError(error);
    expect(parsed.status).toBe(409);
    expect(parsed.code).toBe('PRICE_CHANGED');
    expect(parsed.data.estimate.estimatedEmployeePayable).toBe(650);
  });
});
