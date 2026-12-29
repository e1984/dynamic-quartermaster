import type { Quote } from '../data/quotes';
import { summaryOf } from '../data/summaries';
import type { SrdItem } from '../types/quartermaster';

/** Card measurements in map squares, before `scale`: the card is 2 squares wide, and text stays inside the clear parchment. */
export const CARD = { width: 750, height: 1050, dpi: 375 };
export const TEXT_AREA = { left: -0.72, top: -1.1, width: 1.44, height: 2.2 };
export const LINE_HEIGHT = 1.2;
export const TITLE_GAP = 0.06;

/** Letter widths for characters 32 to 126, in hundredths of the font size. */
interface Font { name: string; weight: number; widths: number[] }
const font = (name: string, weight: number, widths: string): Font => ({ name, weight, widths: widths.split(' ').map(Number) });
export const TITLE_FONT = font('Dancing Script', 700, '26 29 27 72 56 74 67 16 29 31 42 44 22 51 24 35 66 39 60 54 51 51 59 44 56 60 25 25 33 52 34 46 61 63 65 57 69 53 52 58 66 50 44 64 61 81 67 65 56 73 62 57 54 75 67 95 71 71 68 44 60 46 21 89 14 44 41 33 49 34 33 40 49 24 23 46 24 66 47 37 41 42 36 35 29 44 41 63 43 40 33 30 29 30 48');
export const BODY_FONT = font('Roboto', 400, '25 26 32 62 56 73 62 17 34 35 43 57 20 28 26 41 56 56 56 56 56 56 56 56 56 56 24 21 51 55 52 47 90 65 62 65 66 57 55 68 71 27 55 63 54 87 71 69 63 69 62 59 60 65 64 89 63 60 60 27 41 27 42 45 31 54 56 52 56 53 35 56 55 24 24 51 24 88 55 57 56 57 34 52 33 55 48 75 50 47 50 34 24 34 68');

/** Names without a ready-made picture are plain text in a font Owlbear has. Bold letters are a little wider. */
export const PLAIN_TITLE_FONT: Font = { ...BODY_FONT, weight: 700, widths: BODY_FONT.widths.map((w) => w * 1.07) };

const textWidth = (text: string, { widths }: Font) => [...text].reduce((sum, c) => sum + (widths[c.charCodeAt(0) - 32] ?? 60) / 100, 0);

/** Break text into the lines it takes in a box `ems` wide. */
export function wrap(text: string, ems: number, f: Font): string[] {
  const space = f.widths[0] / 100;
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = [];
    let line = '';
    let used = 0;
    for (const word of paragraph.split(' ')) {
      const w = textWidth(word, f);
      if (line && used + space + w > ems) {
        lines.push(line);
        line = word;
        used = w;
      } else {
        used += (line ? space : 0) + w;
        line = line ? `${line} ${word}` : word;
      }
    }
    return [...lines, line];
  });
}
const linesAt = (text: string, size: number, f: Font) => wrap(text, (TEXT_AREA.width * 0.97) / size, f);

export function layoutTitle(name: string, f = TITLE_FONT) {
  // Plain letters look bigger than script ones
  const [one, two] = f === TITLE_FONT ? [[0.27, 0.24, 0.21], [0.24, 0.21, 0.18]] : [[0.2, 0.185, 0.17], [0.185, 0.17, 0.155]];
  const size =
    one.find((s) => linesAt(name, s, f).length === 1) ??
    two.find((s) => linesAt(name, s, f).length <= 2) ??
    0.14;
  const lines = linesAt(name, size, f);
  return { text: name, size, lines, height: lines.length * size * LINE_HEIGHT };
}

/** File name of the ready-made picture of an item's name. `npm run titles` makes them. The layout is part of it, as "Potion of healing" and "Potion of Healing" can differ. */
export const titleFile = (name: string, { size, lines } = layoutTitle(name)) => `${name.toLowerCase().normalize('NFKD').replace(/\+/g, 'plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Math.round(size * 100)}x${lines.length}.webp`;

/** Description as plain paragraphs. Table rows become "a – b – c" lines. */
export function plainDescription(item: SrdItem): string {
  return item.description
    .join('\n')
    .split('\n')
    .filter((l) => !/^[\s|:+=─—-]*$/.test(l))
    .map((l) => (l.includes('|') ? l.split('|').map((c) => c.trim()).filter(Boolean).join(' – ') : l))
    .map((l) =>
      l
        .replace(/[*_#]+|[-─—=+]{4,}/g, '')
        .replace(/(?<=[.:])\d*d\d+[A-Z].*$/, '') // Some 2024 tables arrive as one run-together word
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join('\n');
}

/** Longest description, in words, that a card shows whole. Longer ones use the short version. */
const MAX_WORDS = 100;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** What the card says about an item: its description, or a short version of a long one. */
export function cardDescription(item: SrdItem): string {
  const full = plainDescription(item);
  const short = words(full) > MAX_WORDS && summaryOf(item.key);
  return short ? `${short}\nShort version. Full rules are in the party's pack.` : full;
}

const BODY_SIZES = [0.13, 0.12, 0.11, 0.1, 0.09, 0.08, 0.07, 0.06, 0.053, 0.046, 0.04, 0.035, 0.03, 0.026, 0.022, 0.019, 0.016];
const QUOTE_GAP = 0.08;

/**
 * Lay out an item's name, facts, description and what someone said about it.
 * Long ones get smaller text, then a bigger card. Sizes are before `scale`.
 */
export function layoutCard(item: SrdItem, quote?: Quote, titleFont = TITLE_FONT) {
  const title = layoutTitle(item.name, titleFont);
  const room = TEXT_AREA.height - title.height - TITLE_GAP;

  const about = cardDescription(item);
  const facts = item.stats.filter(([label]) => label !== 'Contents').map(([label, value]) => `${label}: ${value}`);
  if (!facts.length && !about && item.summary && (item.ruleset || item.summary !== item.category)) facts.push(item.summary);
  if (item.weight && !item.stats.some(([label]) => label === 'Weight')) facts.push(`Weight: ${item.weight} lb`);
  const text = [facts.join('\n'), about].filter(Boolean).join('\n\n');
  const said = quote ? `${quote.text}\n${quote.by}` : '';

  const heightOf = (t: string, size: number) => (t ? linesAt(t, size, BODY_FONT).length * size * LINE_HEIGHT : 0);
  const quoteSize = (size: number) => Math.min(size, 0.095);
  const quoteHeight = (size: number) => (said ? heightOf(said, quoteSize(size)) : 0);
  const fits = (size: number) => heightOf(text, size) + (said ? QUOTE_GAP : 0) + quoteHeight(size) <= room;
  const size = BODY_SIZES.find(fits) ?? BODY_SIZES[BODY_SIZES.length - 1];

  return {
    title,
    body: { text, size, height: room - (said ? QUOTE_GAP + quoteHeight(size) : 0), align: size < 0.1 ? ('LEFT' as const) : ('CENTER' as const) },
    /** Sits at the bottom of the text area */
    quote: said ? { text: said, size: quoteSize(size), height: quoteHeight(size) } : null,
    scale: size >= 0.07 ? 1 : size >= 0.053 ? 1.5 : 2,
  };
}
