import {
  applicantLabel,
  documentId,
  groupDocumentsByApplicant,
  isSlotMode,
  outstandingIds,
  servicesLine,
  uploadField,
} from '../../src/modules/services/utils/documentSlots';
import { nextActionFromDocuments } from '../../src/modules/services/component/screens/BookingSuccessScreen';
import type { OrderDocument, ParentOrderDocuments } from '../../src/modules/services/types/ServiceBookingTypes';

jest.mock('../../src/modules/services/api/DocumentAPI', () => ({ fetchParentOrderDocuments: jest.fn() }));

const SELF = { applicant_ref: 'aaaaaaaa-0000-4000-8000-000000000001', applicant_type: 'self', name: null, relationship: null };
const FATHER = { applicant_ref: 'aaaaaaaa-0000-4000-8000-000000000002', applicant_type: 'someone_else', name: 'Ramesh Kumar', relationship: 'father' };

/** Shape returned by serviceOrderDocumentModel.slotDocuments(). */
const slot = (over: Partial<OrderDocument>): OrderDocument => ({
  document_key: 'pan_card',
  document_name: 'PAN Card',
  is_mandatory: true,
  is_expirable: false,
  uploaded: false,
  expiry_date: null,
  document_number: null,
  file_url: null,
  requirement: 'mandatory',
  verification_status: null,
  rejection_reason: null,
  for_services: ['PAN Card Services'],
  subject: 'applicant',
  shared_key: true,
  ...over,
});

const slotsResponse: ParentOrderDocuments = {
  parent_order_id: 'p1',
  document_mode: 'applicant_slots',
  can_submit: false,
  outstanding_mandatory: ['pan_card'],
  outstanding_slots: ['s-father-pan'],
  documents: [
    slot({ slot_ref: 's-father-pan', upload_field: 's-father-pan', applicant: FATHER }),
    slot({ slot_ref: 's-you-pan', upload_field: 's-you-pan', applicant: SELF, uploaded: true, verification_status: 'pending' }),
    slot({ slot_ref: 's-you-photo', upload_field: 's-you-photo', applicant: SELF, document_key: 'photo', document_name: 'Photo', requirement: 'optional', is_mandatory: false, shared_key: false }),
  ],
};

describe('document slots', () => {
  it('detects slot mode from document_mode or slot_ref', () => {
    expect(isSlotMode(slotsResponse)).toBe(true);
    expect(isSlotMode({ documents: [slot({ slot_ref: 'x' })] })).toBe(true);
    expect(isSlotMode({ documents: [slot({})] })).toBe(false);
    expect(isSlotMode({ document_mode: 'legacy', documents: [] })).toBe(false);
  });

  it('two applicants with the same document_key keep distinct ids and upload fields', () => {
    const [father, you] = slotsResponse.documents;
    expect(father.document_key).toBe(you.document_key);
    expect(documentId(father)).not.toBe(documentId(you));
    expect(uploadField(father)).toBe('s-father-pan');
    expect(uploadField(you)).toBe('s-you-pan');
  });

  it('legacy documents use document_key for identity and field', () => {
    const legacy = slot({ shared_key: undefined, subject: undefined });
    expect(documentId(legacy)).toBe('pan_card');
    expect(uploadField(legacy)).toBe('pan_card');
  });

  it('groups by applicant with the account holder first and per-group outstanding', () => {
    const groups = groupDocumentsByApplicant(slotsResponse.documents, true);
    expect(groups.map(g => [g.title, g.subtitle, g.documents.length, g.outstanding])).toEqual([
      ['You', 'Account holder', 2, 0],
      ['Ramesh Kumar', 'Father', 1, 1],
    ]);
  });

  it('returns one untitled group for legacy orders', () => {
    const groups = groupDocumentsByApplicant([slot({}), slot({ document_key: 'aadhaar' })], false);
    expect(groups).toHaveLength(1);
    expect(groups[0].title).toBeNull();
    expect(groups[0].outstanding).toBe(2);
  });

  it('prefers outstanding_slots from the server', () => {
    expect(outstandingIds(slotsResponse)).toEqual(['s-father-pan']);
    expect(outstandingIds({ parent_order_id: 'p', documents: [slot({}), slot({ document_key: 'x', uploaded: true, verification_status: 'rejected' })] }))
      .toEqual(['pan_card', 'x']);
  });

  it('labels applicants without inventing names', () => {
    expect(applicantLabel(null)).toEqual({ title: 'You', subtitle: 'Account holder' });
    expect(applicantLabel({ ...FATHER, name: null })).toEqual({ title: 'Father', subtitle: null });
    expect(applicantLabel({ ...FATHER, name: null, relationship: null })).toEqual({ title: 'Other applicant', subtitle: null });
  });

  it('lists the services a slot is for', () => {
    expect(servicesLine(slot({ for_services: ['PAN Card Services'], service_orders: [{ order_ref: 'R1', service_name: 'Passport', status: 'documents_pending', requirement: 'mandatory' }] })))
      .toBe('For PAN Card Services, Passport');
    expect(servicesLine(slot({ for_services: [] }))).toBeNull();
  });

  it('booking success asks for uploads when only outstanding_slots is present', () => {
    expect(nextActionFromDocuments({ outstanding_slots: ['s1'], documents: [{ requirement: 'mandatory' }] })).toBe('upload_documents');
  });
});
