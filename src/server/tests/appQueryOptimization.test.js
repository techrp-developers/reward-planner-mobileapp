const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load(relative, dependencies) {
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', relative), 'utf8'), {
    module, console, require: name => dependencies[name] || {},
  });
  return module.exports;
}
const plain = value => JSON.parse(JSON.stringify(value));
const variantFile = 'app/service/v1/models/serviceVariantModel.js';

for (const method of ['getNewArrivals', 'getBestSellers', 'getMostViewedProducts', 'getTopRatedProducts']) {
  test(`${method} loads display data only for the ranked page and preserves offers`, async () => {
    const calls = [];
    const db = {execute: async (sql, params) => {
      calls.push({sql, params: plain(params)});
      if (sql.includes('FROM product_images')) return [[{product_id: '7', images: '1::cover.jpg::0::version'}]];
      if (sql.includes('WHERE product_id IN')) return [[{product_id: '7', avg_rating: '4.5', total_reviews: 2}]];
      assert.doesNotMatch(sql, /FROM product_images/);
      if (method !== 'getTopRatedProducts') assert.doesNotMatch(sql, /FROM product_reviews/);
      assert.match(sql, /LIMIT \? OFFSET \?/);
      return [[
        {product_id: 7, variant_id: 70, sale_price: 100, mrp: 200, avg_rating: 4.75, total_reviews: 4},
        {product_id: 8, variant_id: 80, sale_price: 50, mrp: 100, avg_rating: 4, total_reviews: 3},
      ]];
    }};
    const details = load('app/ecommerce/v1/utils/productCardDetails.js', {'../../../../config/database': db});
    const model = load('app/ecommerce/v1/models/productModel.js', {
      '../../../../config/database': db,
      '../utils/productCardDetails': details,
      '../../../../utils/storeSections': {addSectionFilter() {}},
      '../utils/productDiscovery': {discoveryOrder: () => 'p.created_at DESC, p.product_id ASC'},
      '../utils/activeOffers': {applyActiveOffers: async rows => {rows[0].sale_price = 90;}},
      '../../../../models/rewardModel': {getProductRewards: async () => []},
      '../utils/rewardCalculate': {resolveRedemption: () => ({}), calculateRedeemableCoins: () => 0},
    });
    const rows = await model[method](2, 1);
    assert.deepEqual(plain(rows.map(row => row.product_id)), [7, 8]);
    assert.equal(calls.length, method === 'getTopRatedProducts' ? 2 : 3);
    for (const call of calls.slice(1)) assert.deepEqual(call.params, [7, 8]);
    assert.equal(rows[0].image, 'https://cdn.rewardplanners.com/cover.jpg?v=version');
    assert.equal(rows[1].image, null);
    assert.ok(rows[0].price.endsWith('90.00'));
    assert.equal(rows[0].rating, method === 'getTopRatedProducts' ? '4.8' : '4.5');
    assert.equal(rows[1].reviews, method === 'getTopRatedProducts' ? 3 : 0);
  });
}

test('empty product pages skip display reads; duplicate products share a lookup', async () => {
  const calls = [];
  const details = load('app/ecommerce/v1/utils/productCardDetails.js', {'../../../../config/database': {
    execute: async (sql, ids) => {calls.push(plain(ids)); return [[]];},
  }});
  await details.attachProductCardDetails([]);
  assert.equal(calls.length, 0);
  const rows = [{product_id: 9}, {product_id: 9}];
  await details.attachProductCardDetails(rows);
  assert.deepEqual(calls, [[9], [9]]);
  assert.ok(rows.every(row => row.images === null && row.total_reviews === 0));
});

test('service home batches review counts across sections and tied variants', async () => {
  const calls = [];
  const model = load('app/service/v1/models/serviceModel.js', {'../../../../config/database': {
    execute: async (sql, params = []) => {
      calls.push({sql, params: plain(params)});
      if (sql.includes('FROM service_home_sections')) return [[
        {id: 1, section_type: 'services'}, {id: 2, section_type: 'services'}, {id: 3, section_type: 'banners'},
      ]];
      if (sql.includes('FROM service_orders so')) return [[{service_id: '7', review_count: 5}]];
      if (sql.includes('JOIN service_banners')) return [[{section_id: 3, banner_id: 4}]];
      assert.match(sql, /candidate.service_id = s.id AND candidate.status = 1/);
      assert.doesNotMatch(sql, /GROUP BY service_id|FROM service_feedback/);
      return [[
        {section_id: 1, service_id: 7, variant_id: 70, price: 100},
        {section_id: 1, service_id: 7, variant_id: 71, price: 100},
        {section_id: 2, service_id: 7, variant_id: 70, price: 100},
        {section_id: 2, service_id: 8, variant_id: 80, price: 200},
      ]];
    },
  }});
  const sections = await model.getHomeSections();
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[1].params, [1, 2]);
  assert.deepEqual(calls[2].params, [7, 8]);
  assert.deepEqual(plain(sections[0].items.map(row => row.variant_id)), [70, 71]);
  assert.equal(sections[0].items[1].review_count, 5);
  assert.equal(sections[1].items[0].review_count, 5);
  assert.equal(sections[1].items[1].review_count, 0);
  assert.equal(sections[2].items[0].banner_id, 4);
});

test('top picks count reviews only for the limited result and skip empty counts', async () => {
  let empty = false;
  const calls = [];
  const model = load('app/service/v1/models/serviceModel.js', {'../../../../config/database': {
    execute: async (sql, params) => {
      calls.push({sql, params: plain(params)});
      if (sql.includes('FROM service_orders so')) return [[{service_id: 7, review_count: 3}]];
      assert.match(sql, /LIMIT \?/);
      return [empty ? [] : [{service_id: 7, variant_id: 70, price: 100}]];
    },
  }});
  const rows = await model.getTopPicks(1);
  assert.equal(rows[0].review_count, 3);
  assert.deepEqual(calls[1].params, [7]);
  empty = true;
  assert.deepEqual(plain(await model.getTopPicks(1)), []);
  assert.equal(calls.length, 3);
});

test('variant sections batch reads and preserve grouping, order and JSON defaults', async () => {
  const calls = [];
  const model = load(variantFile, {'../../../../config/database': {
    execute: async (sql, params) => {
      calls.push({sql, params: plain(params)});
      if (sql.includes('FROM service_variants')) return [[{id: 1}, {id: 2}, {id: 3}]];
      return [[
        {variant_id: '1', title: 'First', content: '["one"]'},
        {variant_id: 1, title: 'Second', content: null},
        {variant_id: 3, title: 'Third', content: '["three"]'},
      ]];
    },
  }});
  const variants = plain(await model.getVariantsWithSections(9));
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].params, [1, 2, 3]);
  assert.match(calls[1].sql, /IN \(\?,\?,\?\)/);
  assert.match(calls[1].sql, /ORDER BY variant_id, sort_order/);
  assert.deepEqual(variants[0].sections, [
    {title: 'First', content: ['one']}, {title: 'Second', content: {}},
  ]);
  assert.deepEqual(variants[1].sections, []);
  assert.deepEqual(variants[2].sections, [{title: 'Third', content: ['three']}]);
});

test('empty variants skip section queries and single-variant lookup still returns an array', async () => {
  let calls = 0;
  const model = load(variantFile, {'../../../../config/database': {
    execute: async () => {calls++; return [[]];},
  }});
  assert.deepEqual(plain(await model.getVariantsWithSections(9)), []);
  assert.equal(calls, 1);
  assert.equal((await model.getSectionsByVariants([])).size, 0);
  assert.equal(calls, 1);
  assert.deepEqual(plain(await model.getSectionsByVariant(7)), []);
  assert.equal(calls, 2);
});

for (const [relative, method, alias] of [
  ['app/ecommerce/v1/models/orderModel.js', 'getOrderHistory', 'o'],
  ['app/service/v1/models/serviceOrderModel.js', 'getUserOrders', 'so'],
]) {
  test(`${method} binds inclusive date ranges and year filters without wrapping the column`, async () => {
    const calls = [];
    const model = load(relative, {'../../../../config/database': {
      execute: async (sql, params) => {calls.push({sql, params: plain(params)}); return [[]];},
    }});
    await model[method]({userId: 8, fromDate: '2024-02-01', toDate: '2024-02-29', timeFilter: '2023'});
    assert.ok(calls[0].sql.includes(`${alias}.created_at >= ?`));
    assert.ok(calls[0].sql.includes(`${alias}.created_at < DATE_ADD(?, INTERVAL 1 DAY)`));
    assert.doesNotMatch(calls[0].sql, /(?:DATE|YEAR)\([a-z]+\.created_at\)/);
    assert.deepEqual(calls[0].params, [8, '2024-02-01', '2024-02-29']);
    await model[method]({userId: 8, timeFilter: '2024'});
    assert.ok(calls[1].sql.includes(`${alias}.created_at >= MAKEDATE(?, 1)`));
    assert.deepEqual(calls[1].params, [8, 2024, 2024]);
  });
}

test('review reads run together and media stays attached to its review', async () => {
  const pending = [];
  const starts = [];
  const defer = (name, result) => {
    starts.push(name);
    return new Promise(resolve => pending.push(() => resolve(result)));
  };
  const controller = load('app/ecommerce/v1/controllers/reviewController.js', {
    '../../../../config/database': {execute: async sql => {
      if (sql.includes('FROM eproducts')) return [[{avg_rating: 5, rating_count: 2}]];
      if (sql.includes('GROUP BY rating')) return defer('distribution', [[{rating: 5, count: 2}]]);
      return defer('gallery', [[{media_url: 'gallery.jpg'}]]);
    }},
    '../models/reviewModel': {
      getProductReviews: () => defer('reviews', [{review_id: 1}, {review_id: 2}]),
      getReviewMedia: async ids => {
        assert.deepEqual(plain(ids), [1, 2]);
        return [{review_id: 2, media_url: 'second.jpg'}];
      },
    },
  });
  let body;
  const work = controller.getProductReviews({params: {product_id: '10'}, query: {}}, {
    json: value => {body = plain(value);}, status: () => assert.fail('Unexpected error'),
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(starts, ['distribution', 'gallery', 'reviews']);
  pending.forEach(resolve => resolve());
  await work;
  assert.equal(body.rating_summary.breakdown['5'].percent, 100);
  assert.deepEqual(body.reviews[0].media, []);
  assert.equal(body.reviews[1].media[0].media_url, 'second.jpg');
});
