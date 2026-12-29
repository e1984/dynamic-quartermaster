import { describe, expect, it } from 'vitest';
import { MAX_WORDS, toQuotes } from '../src/ai/quoteWriter';

const speakers = [{ race: 'gnome', age: 212 }, { race: 'elf', age: 200 }];
const good = { speaker: 1, quote: 'x', name: 'A', trade: 'b' };

describe('AI quotes', () => {
  it('become card quotes in the usual form, matched to their speakers', () => {
    expect(toQuotes({ quotes: [{ speaker: 2, quote: '"Rope?" "No." "Rope."', name: 'A', trade: 'b' }, { speaker: 1, quote: ' “It hums,\nthen—” ', name: 'Odd Tam', trade: 'ferry keeper' }] }, speakers)).toEqual([
      { text: '“"Rope?" "No." "Rope."”', by: '— A, elf b, aged 200' },
      { text: '“It hums, then—”', by: '— Odd Tam, gnome ferry keeper, aged 212' },
    ]);
  });
  it('are left out when they are missing something, too long or from nobody', () => {
    const words = (n: number) => ({ ...good, quote: 'x '.repeat(n) });
    expect(toQuotes({ quotes: [words(MAX_WORDS)] }, speakers)).toHaveLength(1);
    for (const bad of [null, 'hi', {}, words(MAX_WORDS + 1), { ...good, quote: '' }, { ...good, name: 3 }, { ...good, speaker: 9 }]) {
      expect(toQuotes({ quotes: [bad] }, speakers)).toEqual([]);
    }
    expect(toQuotes({ quotes: [good, good] }, speakers)).toHaveLength(1);
    for (const bad of [null, 'hi', {}, { quotes: 'x' }]) expect(toQuotes(bad, speakers)).toEqual([]);
  });
});
