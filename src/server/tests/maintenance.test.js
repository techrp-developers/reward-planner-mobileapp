const { test } = require('node:test');
const assert = require('node:assert/strict');
const status = require('../utils/maintenanceStatus');
const start = '2026-12-04T12:00:00Z';
const end = '2026-12-04T12:10:00Z';
const schedule = { maintenance_mode: 0, drain_mode: 1, maintenance_start_at: start, maintenance_end_at: end };
test('schedule boundaries and automatic recovery without cron', () => {
  assert.equal(status(schedule, Date.parse(start) - 1).maintenance_mode, 0);
  assert.equal(status(schedule, Date.parse(start)).maintenance_mode, 0);
  assert.equal(status(schedule, Date.parse(start)).drain_mode, 1);
  assert.equal(status({ ...schedule, drain_mode: 0 }, Date.parse(start)).maintenance_mode, 1);
  assert.equal(status(schedule, Date.parse(end)).maintenance_mode, 0);
  assert.equal(status(schedule, Date.parse(end)).drain_mode, 0);
  assert.equal(status({ ...schedule, maintenance_mode: 1 }, Date.parse(end)).maintenance_mode, 0);
  assert.equal(status({ maintenance_mode: '0' }).maintenance_mode, 0);
  assert.equal(status({ maintenance_mode: '1' }).maintenance_mode, 1);
});
test('drain-only mode remains browsable after its scheduled start', async () => {
  settings = { maintenance_mode: '0', drain_mode: '1', maintenance_start_at: '2020-01-01T00:00:00Z' };
  assert.equal(status(settings).maintenance_mode, 0);
  assert.equal((await request('/v1/products/all-products')).passed, true);
  assert.equal((await request('/v1/auth/user-info')).passed, true);
  settings.maintenance_mode = '1';
  assert.equal((await request('/v1/products/all-products')).code, 503);
});
let settings;
const dbPath = require.resolve('../config/database');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { execute: async () => [[settings]] } };
const middleware = require('../middleware/maintenance');
async function request(url, method = 'GET') {
  let code = 200, body, passed = false;
  const req = { originalUrl: url, method };
  await middleware(req, { status(value) { code = value; return this; }, json(value) { body = value; } }, err => { if (err) throw err; passed = true; });
  return { code, body, passed, req };
}
test('maintenance blocks app APIs and preserves existing allowances', async () => {
  settings = { maintenance_mode: 1 };
  for (const url of ['/v1/products/all-products', '/v1/products/all-products?next=/retry', '/v1/auth/login-other']) {
    const response = await request(url);
    assert.equal(response.code, 503, url);
    assert.equal(response.body.maintenance, true);
  }
  for (const url of ['/v1/settings/app-settings', '/v1/global/app-status', '/v1/auth/login', '/v1/orders/verify-payment', '/mps/status', '/maintenance/set-maintenance']) {
    assert.equal((await request(url)).passed, true, url);
  }
  assert.equal((await request('/v1/settings/app-settings', 'PUT')).code, 503);
});
test('drain mode permits browsing but blocks protected new transactions', async () => {
  settings = { maintenance_mode: 0, drain_mode: 1 };
  const response = await request('/v1/products/all-products');
  assert.equal(response.passed, true);
  let code, body;
  require('../middleware/drainMode')(response.req, { status(value) { code = value; return this; }, json(value) { body = value; } }, () => assert.fail('transaction allowed'));
  assert.equal(code, 503);
  assert.equal(body.drain_mode, true);
});
