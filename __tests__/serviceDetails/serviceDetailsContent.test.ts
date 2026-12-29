import { normalizeServiceData } from '../../src/modules/services/utils/normalizeServiceData';
import {
  normalizeText,
  resolveDocuments,
  resolveServiceDetails,
  uniqueText,
  variantLabel,
  variantPrice,
} from '../../src/modules/services/utils/serviceDetailsContent';

// Real GET /v1/service/details responses from the local API (2026-12-03).
const pan = normalizeServiceData(require('./fixtures/pan-details.json'))!;
const itr = normalizeServiceData(require('./fixtures/itr-details.json'))!;

describe('Service Details content (real PAN response)', () => {
  const variant = pan.variants[0];
  const content = resolveServiceDetails(pan, variant);

  it('has one title and one overview', () => {
    expect(content.title).toBe('PAN Card Services');
    expect(content.overview).toBe(pan.service.description);
  });

  it('shows the variant description only because it adds new information', () => {
    expect(content.variantDescription).toBe(variant.short_description);
    // Same text as the overview is never repeated.
    const same = resolveServiceDetails(pan, { ...variant, short_description: `  ${pan.service.description?.toUpperCase()}. ` });
    expect(same.variantDescription).toBeNull();
  });

  it('only shows a rating that has reviews behind it', () => {
    expect(content.rating).toEqual({ value: 4, count: 1 });
    const none = resolveServiceDetails({ ...pan, service: { ...pan.service, rating: 0, review_count: 0, rating_count: 0 } as never }, variant);
    expect(none.rating).toBeNull();
  });

  it('uses the backend processing time', () => {
    expect(content.processingTime).toBe(pan.service.tat_text);
  });

  it('uses published features, journey and FAQs only (nothing invented)', () => {
    expect(content.included).toEqual(['Guided step-by-step application flow', 'Error check before submission', 'Document upload assistance', 'Rejection risk minimized', 'Dedicated support till delivery']);
    expect(content.howItWorks?.steps.map(s => s.title)).toEqual(['Tell us what you need', 'We guide you.', 'Get your PAN']);
    expect(content.faqs).toHaveLength(5);
    const empty = resolveServiceDetails(
      { ...pan, faqData: [] },
      { ...variant, mergedFeatures: [], journey: [], paragraphs: [], when_required: [] },
    );
    expect(empty.included).toEqual([]);
    expect(empty.howItWorks).toBeNull();
    expect(empty.important).toEqual([]);
    expect(empty.faqs).toEqual([]);
  });

  it('removes duplicate FAQ questions', () => {
    const dup = resolveServiceDetails({ ...pan, faqData: [...pan.faqData, { ...pan.faqData[0], question: `${pan.faqData[0].question.toUpperCase()}  ` }] }, variant);
    expect(dup.faqs).toHaveLength(5);
  });

  it('does not show original_price as an offer when there is no live offer', () => {
    expect(variant.offerPrice).toBeNull();
    expect(variantPrice(variant)).toEqual({ price: '₹250', regular: null });
  });

  it('shows a comparison only while a live offer applies', () => {
    expect(variantPrice({ price: '250.00', offerPrice: '199.00', regularPrice: '250' })).toEqual({ price: '₹199', regular: '₹250' });
  });

  it('labels "Default" variants by their title', () => {
    expect(pan.variants.map(v => variantLabel(v).label)).toEqual(['New PAN Card', 'PAN Card Correction', 'PAN Card Reprint']);
  });
});

describe('Service Details content (real ITR response with named plans)', () => {
  it('keeps the plan name and its title', () => {
    expect(variantLabel(itr.variants[0])).toEqual({ label: 'Plan A', planTitle: 'Salary and / or House Rent Income' });
  });
});

describe('documents', () => {
  it('prefers the booking form preview for the selected variant', () => {
    const docs = resolveDocuments(
      [
        { document_key: 'pan_card', document_name: 'PAN Card', requirement: 'mandatory' },
        { document_key: 'form16', document_name: 'Form 16', requirement: 'conditional', condition_note: 'For salaried applicants' },
        { document_key: 'pan_copy', document_name: 'pan card', requirement: 'optional' },
      ],
      pan.variants[0],
      pan.documents,
    );
    expect(docs.map(d => [d.name, d.requirement, d.note])).toEqual([
      ['PAN Card', 'mandatory', null],
      ['Form 16', 'conditional', 'For salaried applicants'],
    ]);
  });

  it('treats an empty booking form preview as "no documents", not as missing', () => {
    expect(resolveDocuments([], pan.variants[0], pan.documents)).toEqual([]);
  });

  it('falls back to the service list, de-duplicated (older servers)', () => {
    const extra = { ...pan.documents[0], id: 99, name: 'PAN  card', mandatory: true };
    const docs = resolveDocuments(undefined, pan.variants[0], [...pan.documents, extra]);
    expect(docs.map(d => d.name)).toEqual(['PAN Card', 'Aadhaar Card', 'Form 16 / Income Proof', 'Bank Statement']);
    expect(docs.find(d => d.name === 'Bank Statement')?.requirement).toBe('optional');
  });

  // Signed out: GET /service/details carries the server-resolved list per variant.
  const raw = require('./fixtures/pan-details.json');
  const withVariantDocs = () => {
    const copy = JSON.parse(JSON.stringify(raw));
    const variants = copy.data?.variants ?? copy.variants;
    variants[0].effective_documents = [
      { document_key: 'pan_card', document_name: 'PAN Card', requirement: 'mandatory' },
      { document_key: 'old_pan', document_name: 'Old PAN copy', requirement: 'optional', instructions: 'Clear photo' },
    ];
    variants[0].conditional_documents = [{ document_key: 'gazette', document_name: 'Gazette notification', condition_note: 'Only for name change' }];
    variants[1].effective_documents = [{ document_key: 'pan_card', document_name: 'PAN Card', requirement: 'mandatory' }];
    variants[1].conditional_documents = [];
    variants[2].effective_documents = [];
    return normalizeServiceData(copy)!;
  };

  it('uses the server-resolved documents of the selected variant when signed out', () => {
    const data = withVariantDocs();
    expect(resolveDocuments(undefined, data.variants[0], data.documents).map(d => [d.name, d.requirement, d.note])).toEqual([
      ['PAN Card', 'mandatory', null],
      ['Old PAN copy', 'optional', 'Clear photo'],
      ['Gazette notification', 'conditional', 'Only for name change'],
    ]);
    expect(resolveDocuments(undefined, data.variants[1], data.documents).map(d => d.name)).toEqual(['PAN Card']);
  });

  it('shows no documents for a variant whose server list is empty (no service fallback)', () => {
    const data = withVariantDocs();
    expect(resolveDocuments(undefined, data.variants[2], data.documents)).toEqual([]);
  });

  it('still prefers the signed-in booking form preview over the server list', () => {
    const data = withVariantDocs();
    const docs = resolveDocuments([{ document_key: 'x', document_name: 'Address proof', requirement: 'mandatory' }], data.variants[0], data.documents);
    expect(docs.map(d => d.name)).toEqual(['Address proof']);
  });

  it('limits the legacy service list by applies_to_variant_ids, keeping common and conditional documents', () => {
    const copy = JSON.parse(JSON.stringify(raw));
    const target = copy.data ?? copy;
    target.documents = [
      { id: 1, document_name: 'PAN Card', is_mandatory: 1, applies_to_variant_ids: null },
      { id: 2, document_name: 'Marriage certificate', is_mandatory: 1, applies_to_variant_ids: '[15]' },
      { id: 3, document_name: 'Old PAN copy', is_mandatory: 0, applies_to_variant_ids: [14, 16] },
      { id: 4, document_name: 'Gazette notification', is_mandatory: 0, requirement_type: 'conditional', condition_note: 'Name change only', applies_to_variant_ids: '[]' },
      { id: 5, document_name: 'Retired document', is_mandatory: 1, is_active: 0 },
    ];
    const data = normalizeServiceData(copy)!;
    const names = (variantIndex: number) => resolveDocuments(undefined, data.variants[variantIndex], data.documents).map(d => d.name);
    expect(names(0)).toEqual(['PAN Card', 'Old PAN copy', 'Gazette notification']); // variant 14
    expect(names(1)).toEqual(['PAN Card', 'Marriage certificate', 'Gazette notification']); // variant 15
    const gazette = resolveDocuments(undefined, data.variants[1], data.documents).find(d => d.name === 'Gazette notification');
    expect(gazette).toEqual(expect.objectContaining({ requirement: 'conditional', note: 'Name change only' }));
  });
});

describe('variant FAQs', () => {
  const raw = require('./fixtures/pan-details.json');
  const withFaqs = (faqsByIndex: Record<number, unknown>) => {
    const copy = JSON.parse(JSON.stringify(raw));
    const variants = copy.data?.variants ?? copy.variants;
    Object.entries(faqsByIndex).forEach(([index, faqs]) => { variants[Number(index)].faqs = faqs; });
    return normalizeServiceData(copy)!;
  };

  it('uses the service FAQs when the server sends no variant FAQs (older servers)', () => {
    expect(pan.variants[0].faqs).toBeNull();
    expect(resolveServiceDetails(pan, pan.variants[0]).faqs.length).toBeGreaterThan(0);
  });

  it("shows the selected variant's own FAQs", () => {
    const data = withFaqs({ 1: [{ question: 'Can I correct my name?', answer: 'Yes, with a gazette notification.' }, { question: 'Missing answer', answer: '' }] });
    expect(resolveServiceDetails(data, data.variants[1]).faqs).toEqual([{ question: 'Can I correct my name?', answer: 'Yes, with a gazette notification.' }]);
    // Another variant without the key keeps the common service FAQs.
    expect(resolveServiceDetails(data, data.variants[0]).faqs).toEqual(resolveServiceDetails(pan, pan.variants[0]).faqs);
  });

  it('respects an explicitly empty custom FAQ list instead of restoring the service FAQs', () => {
    const data = withFaqs({ 2: [] });
    expect(data.variants[2].faqs).toEqual([]);
    expect(resolveServiceDetails(data, data.variants[2]).faqs).toEqual([]);
  });

  it('removes duplicate questions inside a variant list', () => {
    const data = withFaqs({ 0: [{ question: 'Fee?', answer: 'A' }, { question: ' fee? ', answer: 'B' }] });
    expect(resolveServiceDetails(data, data.variants[0]).faqs.map(f => f.answer)).toEqual(['A']);
  });

  it("uses the variant's effective description as the overview, else the service text", () => {
    const copy = JSON.parse(JSON.stringify(raw));
    const variants = copy.data?.variants ?? copy.variants;
    variants[1].description = '  For minors applying with a guardian.  ';
    const data = normalizeServiceData(copy)!;
    expect(data.variants[1].description).toBe('For minors applying with a guardian.');
    expect(resolveServiceDetails(data, data.variants[1]).overview).toBe('For minors applying with a guardian.');
    expect(data.variants[0].description).toBeNull();
    expect(resolveServiceDetails(data, data.variants[0]).overview).toBe(resolveServiceDetails(pan, pan.variants[0]).overview);
  });
});

describe('text helpers', () => {
  it('normalizes for duplicate checks', () => {
    expect(normalizeText('  Error check — before Submission! ')).toBe('error check before submission');
    expect(uniqueText(['A b', 'a  B', null, '', 'c'])).toEqual(['A b', 'c']);
  });
});
