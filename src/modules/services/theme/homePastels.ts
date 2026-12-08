import { mixColor } from './serviceTheme';

/**
 * Discovery-screen pastels for Explore Services tiles (Figma). Matched on the
 * category's name so a manager can rename or add categories without an app
 * release; these only colour the Home tile, never the category's own pages,
 * which keep their full category theme.
 */
const PASTEL_BY_KEYWORD: Array<[RegExp, string]> = [
  [/mutual\s*fund|\bsip\b|invest/i, '#FFE1EB'],
  [/mseb|electric|bijli|power/i, '#D2F0FF'],
  [/government|document|certificate/i, '#E4D5FF'],
  [/insurance/i, '#FFE8CD'],
  [/\btax|\bitr\b|gst/i, '#EDD7FF'],
  [/legal|agreement|notary/i, '#DCE9FF'],
  [/\bloan/i, '#FFF0C4'],
  [/clean/i, '#D7F5EC'],
  [/laundry/i, '#DDF1FF'],
  [/business|company|registration/i, '#E1F4E6'],
];

/**
 * Tile colour, in order: the manager's colour, the Figma pastel for a known
 * kind of category, then a soft tint of the category's own theme colour. The
 * same name always gives the same colour (never random per render).
 */
export function homeTilePastel(name: string, themePrimary: string, managerColor?: string | null): string {
  if (managerColor) return managerColor;
  const match = PASTEL_BY_KEYWORD.find(([pattern]) => pattern.test(name));
  return match ? match[1] : mixColor(themePrimary, '#FFFFFF', 0.84);
}
