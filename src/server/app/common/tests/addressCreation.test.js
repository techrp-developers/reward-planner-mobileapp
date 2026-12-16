const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Run the real controller with isolated storage/notification dependencies.
async function create(body, hasAddress = false) {
  let saved;
  let cleared = false;
  let released = false;
  const connection = {
    beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {},
    release: () => { released = true; },
  };
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../controller/authController.js'), 'utf8'), {
    module, process: { env: {} }, console,
    require: name => {
      if (name === '../../../config/database') return { getConnection: async () => connection };
      if (name === '../models/addressModel') return {
        hasAnyAddress: async () => hasAddress,
        clearDefault: async () => { cleared = true; },
        addAddress: async value => { saved = value; return 12; },
      };
      if (name === '../utils/notification') return { notifyUser: () => {} };
      return {};
    },
  });
  const res = { code: 200, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await module.exports.addAddress({ user: { user_id: 7 }, body }, res);
  assert.equal(released, true);
  return { res, saved, cleared };
}

const base = { city: 'Pune', zipcode: '411048', address_type: 'home' };
test('a locality-only address saves with an empty first line and becomes the first default', async () => {
  const { res, saved } = await create({ ...base, address2: 'Kondhwa' });
  assert.equal(res.code, 201);
  assert.equal(saved.address1, '');
  assert.equal(saved.address2, 'Kondhwa');
  assert.equal(saved.is_default, 1);
});
test('legacy first-line-only addresses remain accepted', async () => {
  const { res, saved } = await create({ ...base, address1: 'Building 4' }, true);
  assert.equal(res.code, 201);
  assert.equal(saved.address1, 'Building 4');
  assert.equal(saved.is_default, 0);
});
test('empty or whitespace-only address lines are rejected without a write', async () => {
  for (const lines of [{}, { address1: ' ', address2: '  ' }]) {
    const { res, saved } = await create({ ...base, ...lines });
    assert.equal(res.code, 400);
    assert.equal(saved, undefined);
  }
});
test('an explicitly selected default clears the previous default', async () => {
  const { res, saved, cleared } = await create({ ...base, address2: 'Kondhwa', is_default: 1 }, true);
  assert.equal(res.code, 201);
  assert.equal(saved.is_default, 1);
  assert.equal(cleared, true);
});
test('city and pincode remain required', async () => {
  for (const missing of ['city', 'zipcode']) {
    const { res, saved } = await create({ ...base, address2: 'Kondhwa', [missing]: '' });
    assert.equal(res.code, 400);
    assert.equal(saved, undefined);
  }
});
