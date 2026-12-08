jest.mock('../../src/modules/common/auth/api/axios', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const { supportSubjectNote } = require('../../src/modules/ecommerce/api/SupportApi');

describe('support ticket service context', () => {
  it('names the service, option, category and the price that was shown', () => {
    expect(supportSubjectNote({
      kind: 'service', id: 2, name: 'Aadhaar Card', option: 'New Aadhaar Card',
      category: 'Government Documents', price: '₹300',
    })).toBe('---\nService: Aadhaar Card (ID 2)\nOption: New Aadhaar Card\nCategory: Government Documents\nPrice shown: ₹300');
  });

  it('never states a price for an enquiry-only service and skips missing details', () => {
    expect(supportSubjectNote({ kind: 'service', id: 5, name: 'MSEB Name Change', enquiryOnly: true, price: null }))
      .toBe('---\nService: MSEB Name Change (ID 5)\nPrice: on enquiry');
  });
});
