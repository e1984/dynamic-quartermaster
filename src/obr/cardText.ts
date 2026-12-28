import type { SrdItem } from '../types/quartermaster';

/** Card measurements in map squares: the card is 2 squares wide, and text stays inside the clear parchment. */
export const CARD = { width: 750, height: 1050, dpi: 375 };
export const TEXT_AREA = { left: -0.72, top: -1.1, width: 1.44, height: 2.2 };
export const LINE_HEIGHT = 1.2;
export const TITLE_GAP = 0.06;

/**
 * Handwriting that Owlbear has built in, so every player sees the same card. Segoe Script exists only on Windows.
 * The widths are Dancing Script Bold's own, for characters 32 to 126, in hundredths of the font size.
 */
export const CARD_FONT = 'Dancing Script, Segoe Script, cursive';
export const CARD_WEIGHT = 700;
const WIDTHS = '26 29 27 72 56 74 67 16 29 31 42 44 22 51 24 35 66 39 60 54 51 51 59 44 56 60 25 25 33 52 34 46 61 63 65 57 69 53 52 58 66 50 44 64 61 81 67 65 56 73 62 57 54 75 67 95 71 71 68 44 60 46 21 89 14 44 41 33 49 34 33 40 49 24 23 46 24 66 47 37 41 42 36 35 29 44 41 63 43 40 33 30 29 30 48'.split(' ').map(Number);
const SPACE = WIDTHS[0] / 100;
const textWidth = (text: string) => [...text].reduce((sum, c) => sum + (WIDTHS[c.charCodeAt(0) - 32] ?? 60) / 100, 0);

/** How many lines the text takes in a box `ems` wide. */
export function countLines(text: string, ems: number): number {
  return text.split('\n').reduce((total, line) => {
    let lines = 1;
    let used = 0;
    for (const word of line.split(' ')) {
      const w = textWidth(word);
      if (used && used + SPACE + w > ems) { lines++; used = 0; }
      used += (used ? SPACE : 0) + w;
    }
    return total + lines;
  }, 0);
}

export interface CardText { title: { text: string; size: number; height: number }; body: { text: string; size: number; height: number } }

/** Lay out an item's name, facts and as much of its description as fits. Sizes are in map squares. */
export function layoutCard(item: SrdItem): CardText {
  const linesAt = (text: string, size: number) => countLines(text, (TEXT_AREA.width * 0.98) / size);
  const titleSize = [0.27, 0.24, 0.21].find((s) => linesAt(item.name, s) === 1) ?? [0.24, 0.21, 0.18].find((s) => linesAt(item.name, s) <= 2) ?? 0.14;
  const titleHeight = linesAt(item.name, titleSize) * titleSize * LINE_HEIGHT;
  const height = TEXT_AREA.height - titleHeight - TITLE_GAP;

  const facts = item.stats.filter(([label]) => label !== 'Contents').map(([label, value]) => `${label}: ${value}`);
  // Tables don't survive as running text
  const about = item.description.join('\n').split('\n').filter((l) => !/\|/.test(l) && !/\(table\)\W*$/i.test(l))
    .join(' ').replace(/[*_#]+|[-─—=+]{4,}/g, '').replace(/(?<=[.:])\d*d\d+[A-Z].*$/, '').replace(/\s+/g, ' ').trim();
  const lines = facts.length || about ? facts : [item.summary].filter(Boolean);
  if (item.weight && !item.stats.some(([label]) => label === 'Weight')) lines.push(`Weight: ${item.weight} lb`);
  const top = lines.join('\n');

  const fits = (text: string, size: number) => linesAt(text, size) * size * LINE_HEIGHT <= height;
  const join = (words: string) => [top, words].filter(Boolean).join('\n\n');
  const full = join(about);
  const sizes = [0.19, 0.175, 0.16, 0.145, 0.13].filter((s) => fits(full, s));
  // Prefer a size that keeps each fact on its own line
  const size = sizes.find((s) => linesAt(top, s) === lines.length) ?? sizes[0];
  if (size) return { title: { text: item.name, size: titleSize, height: titleHeight }, body: { text: full, size, height } };

  // Too long: keep whole words up to the space there is
  const small = 0.13;
  const words = about.split(' ');
  while (words.length && !fits(join(`${words.join(' ')}…`), small)) words.pop();
  const text = join(words.length ? `${words.join(' ').replace(/[\s,;:.]+$/, '')}…` : '');
  return { title: { text: item.name, size: titleSize, height: titleHeight }, body: { text, size: small, height } };
}
