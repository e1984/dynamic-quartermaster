import type { SrdItem } from '../types/quartermaster';

/** Card measurements in map squares: the card is 2 squares wide, and text stays inside the clear parchment. */
export const CARD = { width: 750, height: 1050, dpi: 375 };
export const TEXT_AREA = { left: -0.72, top: -1.1, width: 1.44, height: 2.2 };
export const LINE_HEIGHT = 1.25;

/** Rough character widths in ems, a little generous so the text never outgrows its box. */
const charWidth = (c: string) => (/[iljtfrI.,:;'’!|()\s-]/.test(c) ? 0.36 : /[mwMW—]/.test(c) ? 0.9 : /[A-Z]/.test(c) ? 0.69 : 0.58);
const textWidth = (text: string) => [...text].reduce((sum, c) => sum + charWidth(c), 0);

/** How many lines the text takes in a box `ems` wide. */
export function countLines(text: string, ems: number): number {
  return text.split('\n').reduce((total, line) => {
    let lines = 1;
    let used = 0;
    for (const word of line.split(' ')) {
      const w = textWidth(word);
      if (used && used + 0.36 + w > ems) { lines++; used = 0; }
      used += (used ? 0.36 : 0) + w;
    }
    return total + lines;
  }, 0);
}

export interface CardText { title: { text: string; size: number; height: number }; body: { text: string; size: number; height: number } }

/** Lay out an item's name, facts and as much of its description as fits. Sizes are in map squares. */
export function layoutCard(item: SrdItem): CardText {
  const linesAt = (text: string, size: number) => countLines(text, TEXT_AREA.width / size);
  const titleSize = [0.2, 0.17, 0.14].find((s) => linesAt(item.name, s) <= 2) ?? 0.12;
  const titleHeight = linesAt(item.name, titleSize) * titleSize * LINE_HEIGHT;
  const height = TEXT_AREA.height - titleHeight - 0.08;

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
  const size = [0.13, 0.115, 0.1].find((s) => fits(full, s));
  if (size) return { title: { text: item.name, size: titleSize, height: titleHeight }, body: { text: full, size, height } };

  // Too long: keep whole words up to the space there is
  const small = 0.1;
  const words = about.split(' ');
  while (words.length && !fits(join(`${words.join(' ')}…`), small)) words.pop();
  const text = join(words.length ? `${words.join(' ').replace(/[\s,;:.]+$/, '')}…` : '');
  return { title: { text: item.name, size: titleSize, height: titleHeight }, body: { text, size: small, height } };
}
