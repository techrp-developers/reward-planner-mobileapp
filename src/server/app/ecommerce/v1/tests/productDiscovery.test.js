const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { discoverySeed, discoveryOrder } = require("../utils/productDiscovery");

test("seed is stable, refreshable, and cannot inject SQL", () => {
  assert.equal(discoverySeed("visit-1"), "visit-1");
  assert.equal(discoveryOrder("visit-1"), discoveryOrder("visit-1"));
  assert.notEqual(discoveryOrder("visit-1"), discoveryOrder("visit-2"));
  for (const seed of [undefined, {}, "x'.--", "a".repeat(65)]) {
    assert.match(discoverySeed(seed), /^\d{4}-\d{2}-\d{2}$/);
    assert.match(discoveryOrder(seed), /^MD5\(CONCAT\('[a-f0-9]{64}', ':', p.product_id\)\), p.product_id ASC$/);
  }
});

test("discovery queries order before pagination and keep recommendation relevance", async () => {
  const queries = [];
  const sandbox = {
    module: { exports: {} }, console,
    require(name) {
      if (name.endsWith("config/database")) return { async execute(sql, params) {
        queries.push({ sql, params });
        return [sql.includes("SELECT category_id, subcategory_id")
          ? [{ category_id: 1, subcategory_id: 2, sub_subcategory_id: 3 }] : []];
      } };
      if (name.endsWith("productDiscovery")) return { discoveryOrder };
      if (name.endsWith("activeOffers")) return { applyActiveOffers: async () => {} };
      return {};
    },
  };
  vm.runInNewContext(fs.readFileSync(require.resolve("../models/productModel"), "utf8"), sandbox);
  const model = sandbox.module.exports;
  await model.getNewArrivals(10, 0, "shoes", "visit-1");
  await model.getNewArrivals(10, 10, "shoes", "visit-1");
  assert.equal(queries[0].sql, queries[1].sql);
  assert.match(queries[0].sql, /INTERVAL 30 DAY/);
  assert.deepEqual(Array.from(queries[1].params), ["shoes", "shoes", "10", "10"]);
  await model.getSimilarProducts({ productId: 1, seed: "visit-1" });
  await model.getUserRecommendations(1, 10, 0, "", "visit-1");
  for (const { sql } of queries.filter(q => q.sql.includes("MD5"))) {
    assert.ok(sql.indexOf(discoveryOrder("visit-1")) < sql.lastIndexOf("LIMIT ? OFFSET ?"));
  }
  assert.match(queries.at(-1).sql, /ORDER BY total_score DESC, MD5/);
});
