jest.mock('../../src/modules/services/utils/serviceCache', () => ({ prefetchService: jest.fn() }));

const { formatReviewCount } = require('../../src/modules/services/component/constant/CategoryCard');

describe('category card review count', () => {
  it.each([
    [0, ''],
    [7, '7'],
    [999, '999'],
    [1200, '1.2K'],
    [18900, '18.9K'],
    [18990, '18.9K'], // rounds down, never overstates
    [250000, '250K'],
    [1500000, '1.5M'],
  ])('%d → %s', (count, label) => {
    expect(formatReviewCount(count)).toBe(label);
  });
});
