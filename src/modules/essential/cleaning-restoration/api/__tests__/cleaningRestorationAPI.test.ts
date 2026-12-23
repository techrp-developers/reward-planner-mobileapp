jest.mock('../../../../common/auth/api/axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

import api from '../../../../common/auth/api/axios';
import {
  CLEANING_RESTORATION_API_ROOT,
  getCategoryForm,
  getCustomerEnquiries,
  getEnquiryInvoice,
  getProviderCategories,
  getProviderTypes,
  getProviders,
  getTypeCategories,
  getTypes,
  submitEnquiry,
  uploadEnquiryPhoto,
  validateEnquiryPhoto,
  normalizePhotoFile,
  type EnquiryPayload,
} from '../cleaningRestorationAPI';

const mockedGet = jest.mocked(api.get);
const mockedPost = jest.mocked(api.post);

describe('CleaningRestorationAPI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('downloads the selected enquiry PDF through the customer API', async () => {
    mockedGet.mockResolvedValueOnce({ data: new Uint8Array([37, 80, 68, 70, 45, 255]).buffer });
    await expect(getEnquiryInvoice('42')).resolves.toEqual({
      success: true,
      base64: 'JVBERi3/',
      fileName: 'cleaning_restoration_invoice_42.pdf',
    });
    expect(mockedGet).toHaveBeenCalledWith('/v1/essential/clean-and-restoration/enquiries/42/invoice', {
      responseType: 'arraybuffer', headers: { Accept: 'application/pdf' },
    });
  });

  it('does not share empty or non-PDF responses', async () => {
    for (const data of [new ArrayBuffer(0), new Uint8Array([123, 125]).buffer]) {
      mockedGet.mockResolvedValueOnce({ data });
      await expect(getEnquiryInvoice(42)).resolves.toMatchObject({ success: false });
    }
  });

  it('explains when the enquiry invoice is not ready', async () => {
    mockedGet.mockRejectedValueOnce({ response: { status: 404 } });
    await expect(getEnquiryInvoice(42)).resolves.toEqual({
      success: false, message: 'Invoice is not available for this enquiry yet.',
    });
  });

  it('uses the documented API prefix for provider and catalogue routes', async () => {
    mockedGet
      .mockResolvedValueOnce({ data: { success: true, data: [{ id: '5', name: 'Provider' }] } })
      .mockResolvedValueOnce({ data: { success: true, data: [{ id: '4', name: 'Cleaning' }] } })
      .mockResolvedValueOnce({ data: { success: true, data: [{ id: '8', name: 'Shoes' }] } })
      .mockResolvedValueOnce({ data: { success: true, data: [{ id: '4', name: 'Cleaning' }] } })
      .mockResolvedValueOnce({ data: { success: true, data: [{ id: '8', name: 'Shoes' }] } })
      .mockResolvedValueOnce({ data: { success: true, data: [{ fieldKey: 'material', inputType: 'TEXT', isRequired: false, options: null }] } });

    await expect(getProviders()).resolves.toHaveLength(1);
    await expect(getProviderTypes('5')).resolves.toHaveLength(1);
    await expect(getProviderCategories('5', '4')).resolves.toHaveLength(1);
    await expect(getTypes()).resolves.toHaveLength(1);
    await expect(getTypeCategories('4')).resolves.toHaveLength(1);
    await expect(getCategoryForm('8')).resolves.toHaveLength(1);

    expect(mockedGet.mock.calls.map(([path]) => path)).toEqual([
      `${CLEANING_RESTORATION_API_ROOT}/providers`,
      `${CLEANING_RESTORATION_API_ROOT}/providers/5/types`,
      `${CLEANING_RESTORATION_API_ROOT}/providers/5/types/4/categories`,
      `${CLEANING_RESTORATION_API_ROOT}/types`,
      `${CLEANING_RESTORATION_API_ROOT}/types/4/categories`,
      `${CLEANING_RESTORATION_API_ROOT}/categories/8/form`,
    ]);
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
      customerNotes: 'Call before pickup',
      items: [{
        categoryId: '8',
        itemName: 'Sofa',
        quantity: 1,
        answers: { fabric: 'leather' },
        photos: ['uploaded-photo-ref'],
      }],
    };
    const result = { enquiryId: '17', enquiryNo: 'RP-20261217-ABCD1234', status: 'NEW' };
    mockedPost.mockResolvedValueOnce({ status: 201, data: { success: true, data: result } });

    await expect(submitEnquiry(payload)).resolves.toEqual(result);
    expect(mockedPost).toHaveBeenCalledWith(`${CLEANING_RESTORATION_API_ROOT}/enquiries`, payload);
  });

  it('loads customer enquiries with pagination metadata', async () => {
    mockedGet.mockResolvedValueOnce({
      data: {
        success: true,
        data: { items: [{ id: '17', enquiryNo: 'RP-17', status: 'NEW' }] },
        pagination: { page: 2, limit: 20, total: 45 },
      },
    });

    await expect(getCustomerEnquiries(2, 20)).resolves.toEqual({
      items: [{ id: '17', enquiryNo: 'RP-17', status: 'NEW' }],
      page: 2,
      limit: 20,
      total: 45,
      hasMore: true,
    });
    expect(mockedGet).toHaveBeenCalledWith(`${CLEANING_RESTORATION_API_ROOT}/enquiries`, { params: { page: 2, limit: 20 } });
  });

  it('uploads a photo as multipart field photo and returns its server reference', async () => {
    mockedPost.mockResolvedValueOnce({
      status: 201,
      data: { success: true, data: { reference: 'photo-ref-1', url: 'https://images.example/photo.jpg' } },
    });

    await expect(uploadEnquiryPhoto('file:///photo.jpg', 'photo.jpg', 'image/jpeg', 1200)).resolves.toEqual({
      reference: 'photo-ref-1',
      url: 'https://images.example/photo.jpg',
    });
    expect(mockedPost).toHaveBeenCalledWith(
      `${CLEANING_RESTORATION_API_ROOT}/photos`,
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } }),
    );
  });

  it('rejects unsupported, oversized, and missing photo formats before upload', async () => {
    expect(validateEnquiryPhoto(5 * 1024 * 1024 + 1, 'image/jpeg')).toMatch(/5 MB/);
    expect(validateEnquiryPhoto(100, 'image/gif')).toMatch(/PNG, JPEG, or WebP/);
    await expect(uploadEnquiryPhoto('file:///photo.gif', 'photo.gif', 'image/gif', 100)).rejects.toThrow(/PNG, JPEG, or WebP/);
    expect(mockedPost).not.toHaveBeenCalled();
  });

  it('surfaces an API error instead of returning an empty catalogue', async () => {
    mockedGet.mockResolvedValueOnce({ status: 503, data: { success: false, message: 'Catalogue unavailable' } });

    await expect(getProviderCategories('5', '4')).rejects.toThrow('Catalogue unavailable');
  });

  it("normalizes picker file types so the server accepts the upload", () => {
    expect(normalizePhotoFile("IMG_1.jpg", "image/jpg")).toEqual({ mimeType: "image/jpeg", fileName: "IMG_1.jpg" });
    expect(normalizePhotoFile("IMG_2.HEIC", "image/jpeg")).toEqual({ mimeType: "image/jpeg", fileName: "IMG_2.jpg" });
    expect(normalizePhotoFile(undefined, undefined, "file:///tmp/photo.png")).toMatchObject({ mimeType: "image/png" });
    expect(normalizePhotoFile("x.webp", "")).toEqual({ mimeType: "image/webp", fileName: "x.webp" });
    expect(validateEnquiryPhoto(10, normalizePhotoFile("a.gif", "image/gif").mimeType)).toMatch(/PNG, JPEG, or WebP/);
  });
});
