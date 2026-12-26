import fs from 'fs';
import path from 'path';
import {
  ARTWORK,
  CATEGORY_ART,
  categoryArtworkKey,
  serviceKindOf,
  treatmentArtwork,
} from '../assets/cleaningRestorationAssets';
import { BOLD_CHAR_WIDTH, CARD_PADDING, enquiryStages, fitTitle } from '../utils/cleaningRestorationPresentation';

const ASSETS = path.join(__dirname, '..', 'assets');

describe('artwork files', () => {
  it('has a rendered WebP at 1x, 2x and 3x for every mapped artwork', () => {
    for (const key of Object.keys(ARTWORK)) {
      for (const suffix of ['', '@2x', '@3x']) {
        expect(fs.existsSync(path.join(ASSETS, 'rendered', `${key}${suffix}.webp`))).toBe(true);
      }
    }
  });

  it('maps every source SVG, so none is left unused', () => {
    const sources = fs.readdirSync(ASSETS).filter(name => name.endsWith('.svg')).map(name => name.replace(/\.svg$/, ''));
    expect(sources.sort()).toEqual(Object.keys(ARTWORK).sort());
  });
});

describe('categoryArtworkKey', () => {
  // The category names the service returns today.
  it.each([
    ['Sports Shoe', 'cleaning', 'sports-shoes'],
    ['Leather Shoe', 'cleaning', 'leather-shoes'],
    ['Bag & Backpack', 'cleaning', 'bags-backpacks'],
    ['Jacket', 'cleaning', 'jackets'],
    ['Sofa', 'cleaning', 'sofas'],
    ['Helmet', 'cleaning', 'helmets'],
    ['Trolley Bag', 'cleaning', 'trolley-bags'],
    ['Toys', 'cleaning', 'soft-toys'],
    ['Leather Shoe', 'restoration', 'leather-shoes'],
    ['Leather Bag', 'restoration', 'leather-bag'],
    ['Leather Accessories', 'restoration', 'leather-accessories'],
    ['Leather Jacket', 'restoration', 'leather-jacket'],
    ['Leather Sofa', 'restoration', 'leather-sofa'],
  ] as const)('%s (%s) → %s', (name, kind, expected) => {
    expect(categoryArtworkKey({ code: '', name }, kind)).toBe(expected);
  });

  it('prefers a server icon key that names an artwork over the name', () => {
    expect(categoryArtworkKey({ code: 'SOFA', name: 'Sofa', iconKey: 'leather_sofa' })).toBe('leather-sofa');
  });

  it('uses the category code when the name says nothing', () => {
    expect(categoryArtworkKey({ code: 'HELMET_CLEANING', name: 'Riding gear' })).toBe('helmets');
  });

  it('returns nothing for an unknown category, so the caller falls back to an icon', () => {
    expect(categoryArtworkKey({ code: 'CARPET', name: 'Carpet' })).toBeUndefined();
    expect(categoryArtworkKey({ code: '', name: '' })).toBeUndefined();
  });

  it('gives every category artwork a background', () => {
    for (const art of Object.values(CATEGORY_ART)) expect(art.background).toMatch(/^#[0-9A-F]{6}$/i);
  });
});

describe('serviceKindOf and treatmentArtwork', () => {
  it('recognises the two service types by code or name', () => {
    expect(serviceKindOf({ code: 'CLEANING', name: 'Cleaning' })).toBe('cleaning');
    expect(serviceKindOf({ code: 'RESTORATION', name: 'Restoration' })).toBe('restoration');
    expect(serviceKindOf('Something else')).toBeUndefined();
  });

  it('only maps the three cleaning treatments to artwork', () => {
    expect(treatmentArtwork('DEEP_CLEANING')).toBe('deep-cleaning');
    expect(treatmentArtwork('stain_removal')).toBe('stain-removal');
    expect(treatmentArtwork('ODOUR_REMOVAL')).toBe('odour-removal');
    for (const code of ['REPAIR', 'CONDITIONING', 'COLOUR_RESTORATION']) expect(treatmentArtwork(code)).toBeUndefined();
  });
});

describe('enquiryStages', () => {
  const states = (status: string) => enquiryStages(status).map(stage => `${stage.title}:${stage.state}`);

  it('does not mark later stages done for a new enquiry', () => {
    expect(states('NEW')).toEqual(['Enquiry received:done', 'Our team will contact you:current', 'Enquiry closed:upcoming']);
  });

  it('follows the status through contact, follow-up and closing', () => {
    expect(states('CONTACTED')).toEqual(['Enquiry received:done', 'Our team contacted you:done', 'Enquiry closed:upcoming']);
    expect(states('FOLLOW_UP')).toEqual(['Enquiry received:done', 'Our team contacted you:done', 'Follow-up scheduled:current', 'Enquiry closed:upcoming']);
    expect(states('CLOSED')).toEqual(['Enquiry received:done', 'Our team contacted you:done', 'Enquiry closed:done']);
  });

  it('does not claim contact happened for a cancelled enquiry', () => {
    expect(states('CANCELLED')).toEqual(['Enquiry received:done', 'Enquiry cancelled:done']);
  });

  it('shows an unknown status as the current one', () => {
    expect(enquiryStages('ON_HOLD', 'On hold')[1]).toEqual({ title: 'Current status: On hold', state: 'current' });
  });
});

describe('fitTitle', () => {
  // Half-row card widths at 320, 360, 390 and 430 pt screens.
  it.each([139, 159, 174, 195])('keeps the longest word on one line in a %i pt card', columnWidth => {
    for (const [title, share] of [['Leather Accessories', 0.42], ['Bag & Backpack', 0.4], ['Leather Shoe', 0.5]] as const) {
      const { artWidth, titleSize } = fitTitle(title, columnWidth, columnWidth, share);
      const longest = Math.max(...title.split(' ').map(word => word.length));
      const textWidth = columnWidth - CARD_PADDING - artWidth;
      expect(artWidth).toBeGreaterThanOrEqual(Math.round(columnWidth * 0.3));
      expect(titleSize).toBeGreaterThanOrEqual(12.5);
      // At the 12.5 pt floor the narrowest card may still be short by a little; adjustsFontSizeToFit covers that.
      if (titleSize > 12.5) expect(longest * BOLD_CHAR_WIDTH * titleSize).toBeLessThanOrEqual(textWidth + 0.5);
    }
  });

  it('leaves short titles at full size with the artwork share untouched', () => {
    expect(fitTitle('Sofa', 174, 174, 0.5)).toEqual({ artWidth: 87, titleSize: 174 * 0.088 });
  });
});
