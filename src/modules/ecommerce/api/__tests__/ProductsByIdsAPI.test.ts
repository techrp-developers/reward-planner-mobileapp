import api from '../../../common/auth/api/axios';
import { fetchProductsByIds } from '../ProductsByIdsAPI';

jest.mock('../../../common/auth/api/axios', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = api.get as jest.Mock;

beforeEach(() => get.mockReset());

// Server returns only listed products, in its own (DB) order.
const serve = (available: (id: number) => boolean) =>
  get.mockImplementation((_url: string, { params }: { params: { ids: string } }) => {
    const ids = params.ids.split(',').map(Number).filter(available);
    return Promise.resolve({ data: { success: true, data: ids.reverse().map(product_id => ({ product_id })) } });
  });

describe('fetchProductsByIds', () => {
  it('splits 60 ids into two calls and keeps admin order', async () => {
    serve(() => true);
    const ids = Array.from({ length: 60 }, (_, i) => 1000 - i);
    const result = await fetchProductsByIds(ids);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0][1].params.ids.split(',')).toHaveLength(50);
    expect(get.mock.calls[1][1].params.ids.split(',')).toHaveLength(10);
    expect(result.map(p => p.product_id)).toEqual(ids);
  });

  it('drops unavailable products silently and de-duplicates', async () => {
    serve(id => id !== 62);
    const result = await fetchProductsByIds([77, 62, 41, 77]);
    expect(get.mock.calls[0][1].params.ids).toBe('77,62,41');
    expect(result.map(p => p.product_id)).toEqual([77, 41]);
  });

  it('returns [] with no call for no ids, and throws on a failed response', async () => {
    expect(await fetchProductsByIds([])).toEqual([]);
    expect(get).not.toHaveBeenCalled();
    get.mockResolvedValue({ data: { success: false, message: 'boom' } });
    await expect(fetchProductsByIds([1])).rejects.toThrow('boom');
  });
});
