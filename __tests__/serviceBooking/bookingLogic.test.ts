import {
  coerce,
  isValidIsoDate,
  pruneHiddenAnswers,
  ruleMatches,
  todayIst,
  validateAnswers,
  validateSomeoneElse,
} from '../../src/modules/services/utils/bookingForm';
import {
  clearBookingSession,
  forgetBookingRefValue,
  getBookingRef,
  setBookingRef,
} from '../../src/modules/services/utils/bookingSession';
import { formatDateInput } from '../../src/modules/services/component/booking/DynamicBookingForm';
import type { BookingField } from '../../src/modules/services/types/ServiceBookingTypes';

jest.mock('../../src/modules/services/api/DocumentAPI', () => ({ fetchParentOrderDocuments: jest.fn() }));
const { nextActionFromDocuments } = require('../../src/modules/services/component/screens/BookingSuccessScreen');

const F = (key: string, input_type: BookingField['input_type'], extra: Partial<BookingField> = {}): BookingField => ({
  key, label: key, input_type, options: null, is_required: false, visible_when: null, required_when: null,
  validation: {}, placeholder: null, help_text: null, prefill: null, sort_order: 0, ...extra,
});

// The PAN form from the backend handoff (§2.1).
const panForm: BookingField[] = [
  F('income_source', 'radio', { is_required: true, options: [{ value: 'salary', label: 'Salary' }, { value: 'business', label: 'Business' }] }),
  F('employer_name', 'text', { is_required: true, visible_when: { field: 'income_source', op: 'equals', value: 'salary' } }),
  F('gstin', 'text', { validation: { format: 'gstin' }, required_when: { field: 'income_source', op: 'equals', value: 'business' } }),
  F('contact_email', 'email', { prefill: 'email' }),
];

describe('booking form rules (mirror of serviceBookingForm.js)', () => {
  it('reports the same missing conditional field as the documented server response', () => {
    const result = validateAnswers(panForm, { income_source: 'salary' });
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual({ employer_name: 'employer_name is required.' });
  });

  it('hides fields whose visible_when does not match and drops their answers', () => {
    const result = validateAnswers(panForm, { income_source: 'business', employer_name: 'Stale Ltd', gstin: '27aapfu0939f1zv' });
    expect(result.visibleKeys).not.toContain('employer_name');
    expect(result.answers).toEqual({ income_source: 'business', gstin: '27AAPFU0939F1ZV' });
    expect(pruneHiddenAnswers(panForm, { income_source: 'business', employer_name: 'Stale Ltd' })).toEqual({ income_source: 'business' });
  });

  it('makes a field required through required_when', () => {
    expect(validateAnswers(panForm, { income_source: 'business' }).errors).toEqual({ gstin: 'gstin is required.' });
  });

  it.each([
    ['equals', { field: 'x', op: 'equals', value: 'a' }, { x: ['a', 'b'] }, true],
    ['not_equals on empty', { field: 'x', op: 'not_equals', value: 'a' }, {}, true],
    ['in', { field: 'x', op: 'in', value: ['a', 'c'] }, { x: 'c' }, true],
    ['not_in', { field: 'x', op: 'not_in', value: ['a'] }, { x: ['a'] }, false],
    ['filled false', { field: 'x', op: 'filled' }, { x: false }, false],
    ['filled 0', { field: 'x', op: 'filled' }, { x: 0 }, true],
    ['empty []', { field: 'x', op: 'empty' }, { x: [] }, true],
  ] as const)('%s', (_name, rule, values, expected) => {
    expect(ruleMatches(rule as never, values as never)).toBe(expected);
  });

  it('normalises formats, mobiles and emails like the server', () => {
    expect(coerce(F('p', 'text', { validation: { format: 'pan' } }), 'abcde 1234f')).toEqual({ value: 'ABCDE1234F' });
    expect(coerce(F('v', 'text', { validation: { format: 'vehicle_number' } }), 'mh 12 ab 1234')).toEqual({ value: 'MH12AB1234' });
    expect(coerce(F('m', 'mobile'), '+91 98765-43210')).toEqual({ value: '9876543210' });
    expect(coerce(F('m', 'mobile'), '5876543210')).toEqual({ error: 'Enter a valid 10-digit mobile number.' });
    expect(coerce(F('e', 'email'), 'A@Example.COM')).toEqual({ value: 'a@example.com' });
    expect(coerce(F('t', 'text'), '<script>')).toEqual({ error: 'Remove < and > characters.' });
  });

  it('checks dates without timezone shifts, using IST for "today"', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2023-02-29')).toBe(false);
    // 2026-12-02 20:00 UTC is already 2026-12-03 in India.
    expect(todayIst(new Date('2026-12-02T20:00:00Z'))).toBe('2026-12-03');
    const visit = F('visit', 'date', { validation: { min_date: 'today' } });
    expect(coerce(visit, '2026-12-02', new Date('2026-12-02T20:00:00Z'))).toEqual({ error: 'The date cannot be in the past.' });
    expect(coerce(visit, '2026-12-03', new Date('2026-12-02T20:00:00Z'))).toEqual({ value: '2026-12-03' });
    expect(formatDateInput('20261203')).toBe('2026-12-03');
  });

  it('supports single tick boxes and multi-select checkboxes', () => {
    expect(coerce(F('agree', 'checkbox'), true)).toEqual({ value: true });
    expect(coerce(F('docs', 'checkbox', { options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] }), ['a', 'b', 'a'])).toEqual({ value: ['a', 'b'] });
    expect(coerce(F('docs', 'checkbox', { options: [{ value: 'a', label: 'A' }] }), ['z'])).toEqual({ error: 'Choose from the listed options.' });
  });

  it('refuses an unknown input type instead of treating it as free text', () => {
    expect(coerce(F('x', 'signature' as never), 'anything')).toEqual({ error: 'This field type is not supported by this version of the app.' });
  });

  it('validates someone-else applicants against the server relationship list', () => {
    const relationships = ['spouse', 'parent', 'other'];
    expect(validateSomeoneElse({ name: 'Applicant Person', mobile: '9876500001', email: '', relationship: 'parent' }, relationships)).toEqual({});
    expect(Object.keys(validateSomeoneElse({ name: 'R2D2', mobile: '123', email: 'bad', relationship: 'boss' }, relationships)).sort())
      .toEqual(['applicant.email', 'applicant.mobile', 'applicant.name', 'applicant.relationship']);
  });
});

describe('booking session references', () => {
  afterEach(() => clearBookingSession());

  it('scopes references to the signed-in user', () => {
    const line = { source: 'buy_now' as const, serviceId: 1, variantId: 14 };
    setBookingRef(7, line, 'ref-7');
    expect(getBookingRef(7, line)).toBe('ref-7');
    expect(getBookingRef(8, line)).toBeNull();
    expect(getBookingRef(null, line)).toBeNull();
  });

  it('keeps bundle items apart even for the same service', () => {
    setBookingRef(7, { source: 'bundle', bundleId: 1, bundleItemId: 4 }, 'a');
    setBookingRef(7, { source: 'bundle', bundleId: 1, bundleItemId: 5 }, 'b');
    expect(getBookingRef(7, { source: 'bundle', bundleId: 1, bundleItemId: 4 })).toBe('a');
    expect(getBookingRef(7, { source: 'bundle', bundleId: 1, bundleItemId: 5 })).toBe('b');
  });

  it('forgets consumed references and clears everything on logout', () => {
    const line = { source: 'cart' as const, cartItemId: 3 };
    setBookingRef(7, line, 'consumed');
    forgetBookingRefValue('consumed');
    expect(getBookingRef(7, line)).toBeNull();
    setBookingRef(7, line, 'x');
    clearBookingSession();
    expect(getBookingRef(7, line)).toBeNull();
  });
});

describe('Booking Successful next step when payment was confirmed by polling', () => {
  it('asks for uploads while mandatory documents are outstanding', () => {
    expect(nextActionFromDocuments({ outstanding_mandatory: ['pan_card'], documents: [{ requirement: 'mandatory' }] })).toBe('upload_documents');
  });
  it('offers optional uploads when only optional documents exist', () => {
    expect(nextActionFromDocuments({ outstanding_mandatory: [], documents: [{ requirement: 'optional' }] })).toBe('upload_optional_documents_or_track');
  });
  it('goes straight to tracking when nothing is needed', () => {
    expect(nextActionFromDocuments({ outstanding_mandatory: [], documents: [] })).toBe('track_service');
  });
});
