const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { escapeRegex, buildSearchRegex } = require('../utils/regexHelper');
const { parsePagination, pickAllowedFields, isValidObjectId, getStringFilter } = require('../utils/queryHelper');
const { sanitizeValue } = require('../middleware/securityMiddleware');
const { validateLogin, validateRegister } = require('../validators/authValidator');
const { validatePatientCreate } = require('../validators/patientValidator');
const { validateInvoiceCreate } = require('../validators/billingValidator');

describe('Backend Unit Tests: Security & Utilities', () => {
  it('escapeRegex and buildSearchRegex neutralize ReDoS and invalid regex syntax', () => {
    const evil = '((((a+)+)+)+)[test';
    const escaped = escapeRegex(evil);
    assert.ok(!escaped.includes('(') || escaped.includes('\\('));

    const regex = buildSearchRegex(evil);
    assert.ok(regex instanceof RegExp);
    assert.equal(regex.test('((((a+)+)+)+)[test'), true);
    assert.equal(regex.test('unrelated'), false);

    assert.equal(buildSearchRegex('   '), null);
    assert.equal(buildSearchRegex(12345), null);
    assert.equal(buildSearchRegex('a'.repeat(200)).source.length <= 64, true);
  });

  it('parsePagination enforces sane bounds and defaults', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 10, skip: 0 });
    assert.deepEqual(parsePagination({ page: '-5', limit: '9999' }), { page: 1, limit: 100, skip: 0 });
    assert.deepEqual(parsePagination({ page: '3', limit: '20' }), { page: 3, limit: 20, skip: 40 });
  });

  it('pickAllowedFields blocks mass assignment of protected keys', () => {
    const untrusted = {
      firstName: 'Aarav',
      patientId: 'PAT-99999',
      _id: '000000000000000000000000',
      role: 'admin',
      city: 'Mumbai',
    };
    const picked = pickAllowedFields(untrusted, ['firstName', 'city']);
    assert.deepEqual(picked, { firstName: 'Aarav', city: 'Mumbai' });
    assert.equal(picked.patientId, undefined);
    assert.equal(picked.role, undefined);
    assert.equal(picked._id, undefined);
  });

  it('sanitizeValue strips MongoDB $ operators, dotted keys, and prototype pollution', () => {
    const malicious = {
      email: { $ne: '' },
      'nested.field': 'hack',
      constructor: { prototype: { polluted: true } },
      items: [{ $gt: 0, name: 'ok' }],
      safe: 'value',
    };
    const cleaned = sanitizeValue(malicious);
    assert.deepEqual(cleaned.email, {});
    assert.equal(cleaned['nested.field'], undefined);
    assert.equal(Object.hasOwn(cleaned, 'constructor'), false);
    assert.deepEqual(cleaned.items, [{ name: 'ok' }]);
    assert.equal(cleaned.safe, 'value');
  });

  it('isValidObjectId and getStringFilter validate inputs properly', () => {
    assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
    assert.equal(isValidObjectId('not-an-id'), false);
    assert.equal(getStringFilter('All'), null);
    assert.equal(getStringFilter('  Cardiology '), 'Cardiology');
    assert.equal(getStringFilter({ $ne: 'Male' }), null);
  });

  it('Validators reject invalid payloads with descriptive errors', () => {
    assert.ok(validateLogin({ email: 'bad', password: '' }).length >= 2);
    assert.equal(validateLogin({ email: 'a@b.com', password: 'secret' }).length, 0);

    assert.ok(validateRegister({ email: 'a@b.com', password: '123', name: 'A' }).length >= 2);
    assert.equal(validateRegister({ email: 'a@b.com', password: 'password123', name: 'Aarav' }).length, 0);

    assert.ok(validatePatientCreate({ firstName: '', age: 200, gender: 'X', bloodGroup: 'Z' }).length >= 3);
    assert.ok(validateInvoiceCreate({ patientId: 'bad', items: [] }).length >= 2);
  });
});
