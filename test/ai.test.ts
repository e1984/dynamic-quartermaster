import { describe, expect, it } from 'vitest';
import { toQuote } from '../src/ai/quoteWriter';

describe('AI quotes', () => {
  it('become a card quote in the usual form', () => {
    expect(toQuote({ quote: ' “It hums,\nthen—” ', name: 'Odd Tam', trade: 'ferry keeper' }, 'gnome', 212)).toEqual({ text: '“It hums, then—”', by: '— Odd Tam, gnome ferry keeper, aged 212' });
    expect(toQuote({ quote: '"Rope?" "No." "Rope."', name: 'A', trade: 'b' }, 'elf', 200).text).toBe('“"Rope?" "No." "Rope."”');
  });
  it('are refused when they are missing something or too long for a card', () => {
    for (const bad of [null, 'hi', {}, { quote: '', name: 'A', trade: 'b' }, { quote: 'x', name: 3, trade: 'b' }, { quote: 'x '.repeat(200), name: 'A', trade: 'b' }]) {
      expect(() => toQuote(bad, 'elf', 200)).toThrow('could not be used');
    }
  });
});
