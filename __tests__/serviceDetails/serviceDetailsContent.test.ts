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
      pan.documents,
    );
    expect(docs.map(d => [d.name, d.requirement, d.note])).toEqual([
      ['PAN Card', 'mandatory', null],
      ['Form 16', 'conditional', 'For salaried applicants'],
    ]);
  });

  it('falls back to the service list, de-duplicated', () => {
    const docs = resolveDocuments(undefined, [...pan.documents, { id: 99, name: 'PAN  card', mandatory: true }]);
    expect(docs.map(d => d.name)).toEqual(['PAN Card', 'Aadhaar Card', 'Form 16 / Income Proof', 'Bank Statement']);
    expect(docs.find(d => d.name === 'Bank Statement')?.requirement).toBe('optional');
  });
});

describe('text helpers', () => {
  it('normalizes for duplicate checks', () => {
    expect(normalizeText('  Error check — before Submission! ')).toBe('error check before submission');
    expect(uniqueText(['A b', 'a  B', null, '', 'c'])).toEqual(['A b', 'c']);
  });
});
