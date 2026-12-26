/** Pure presentation helpers for the Cleaning & Restoration screens. */

export type EnquiryStage = { title: string; state: 'done' | 'current' | 'upcoming'; tone?: 'error' };

/**
 * An enquiry's progress, from its status alone (the customer view has no
 * activity log). The service's statuses are NEW, CONTACTED, FOLLOW_UP,
 * PAYMENT_PENDING, PAID, CLOSED and CANCELLED. A stage is done only once the status has passed it.
 */
export function enquiryStages(status: string, statusLabel?: string): EnquiryStage[] {
  const code = status.trim().toUpperCase();
  const received: EnquiryStage = { title: 'Enquiry received', state: 'done' };
  if (code === 'CANCELLED') return [received, { title: 'Enquiry cancelled', state: 'done', tone: 'error' }];
  if (code === 'PAYMENT_PENDING' || code === 'PAID') {
    const paid = code === 'PAID';
    return [
      received,
      { title: 'Our team contacted you', state: 'done' },
      { title: 'Service completed', state: 'done' },
      { title: paid ? 'Payment received' : 'Payment pending', state: paid ? 'done' : 'current' },
      { title: paid ? 'Delivery and closure' : 'Enquiry closed', state: paid ? 'current' : 'upcoming' },
    ];
  }
  if (!['NEW', 'CONTACTED', 'FOLLOW_UP', 'CLOSED'].includes(code)) {
    return [received, { title: `Current status: ${statusLabel || code.replace(/_/g, ' ').toLowerCase()}`, state: 'current' }];
  }
  const stages: EnquiryStage[] = [
    received,
    { title: code === 'NEW' ? 'Our team will contact you' : 'Our team contacted you', state: code === 'NEW' ? 'current' : 'done' },
  ];
  if (code === 'FOLLOW_UP') stages.push({ title: 'Follow-up scheduled', state: 'current' });
  stages.push({ title: 'Enquiry closed', state: code === 'CLOSED' ? 'done' : 'upcoming' });
  return stages;
}

// A bold system-font character is at most about this share of the font size wide.
export const BOLD_CHAR_WIDTH = 0.6;
/** A category card's horizontal padding plus the gap before the artwork. */
export const CARD_PADDING = 14 + 8 + 4;

/**
 * Text size and artwork width for a category card, so the longest word of
 * the title fits on one line: first the artwork narrows (to 30% of the
 * card), then the text shrinks. A word never breaks in the middle.
 */
export function fitTitle(title: string, width: number, columnWidth: number, artShare: number) {
  let titleSize = Math.min(17, Math.max(14, columnWidth * 0.088));
  let artWidth = Math.round(columnWidth * artShare * (width > columnWidth ? 1.15 : 1));
  const longestWord = Math.max(...title.split(/\s+/).map(word => word.length), 1);
  const needed = (size: number) => longestWord * BOLD_CHAR_WIDTH * size;
  if (needed(titleSize) > width - CARD_PADDING - artWidth) {
    artWidth = Math.round(Math.max(columnWidth * 0.3, width - CARD_PADDING - needed(titleSize)));
    const available = width - CARD_PADDING - artWidth;
    if (needed(titleSize) > available) titleSize = Math.max(12.5, available / (longestWord * BOLD_CHAR_WIDTH));
  }
  return { artWidth, titleSize };
}
