jest.mock('../../../../common/auth/api/axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

import api from '../../../../common/auth/api/axios';
import {
  submitEnquiry,
  getProviderCategories,
  getCleaningRestorationProvider,
  type EnquiryPayload,
  type CatalogueItem,
} from '../cleaningRestorationAPI';

const mockedGet = jest.mocked(api.get);
const mockedPost = jest.mocked(api.post);

describe('CleaningRestorationAPI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('selects United Shine by provider code', () => {
    const provider: CatalogueItem = { id: '5', code: 'UNITED_SHINE', name: 'United Shine' };
    expect(getCleaningRestorationProvider([provider])).toBe(provider);
    expect(getCleaningRestorationProvider([])).toBeUndefined();
  });

  it('loads categories from the configured CRM API prefix', async () => {
    const categories = [{ id: '8', name: 'Deep cleaning' }];
    mockedGet.mockResolvedValueOnce({ data: { success: true, data: categories } });

    await expect(getProviderCategories('5', '4')).resolves.toEqual(categories);
    expect(mockedGet).toHaveBeenCalledWith('/v1/external-services/providers/5/types/4/categories', { params: undefined });
  });

  it('submits the enquiry payload unchanged and returns the server reference', async () => {
    const payload: EnquiryPayload = {
      providerId: '5',
      serviceTypeId: '4',
      customerName: 'Alex Customer',
      customerMobile: '9876543210',
      cityArea: 'Pune',
      pincode: '411001',
      pickupRequired: false,
      partnerShareConsent: true,
      items: [{
        categoryId: '8',
        itemName: 'Sofa',
        quantity: 1,
        answers: { fabric: 'leather' },
        photos: [],
      }],
    };
    const result = { enquiryId: '17', enquiryNo: 'RP-20261217-ABCD1234', status: 'NEW' };
    mockedPost.mockResolvedValueOnce({ status: 201, data: { success: true, data: result } });

    await expect(submitEnquiry(payload)).resolves.toEqual(result);
    expect(mockedPost).toHaveBeenCalledWith('/v1/external-services/enquiries', payload);
  });

  it('surfaces a rejected API response instead of returning empty data', async () => {
    mockedGet.mockResolvedValueOnce({ data: { success: false, message: 'Not configured' } });

    await expect(getProviderCategories('5', '4')).rejects.toThrow('Invalid service response');
  });
});
