import type Anthropic from '@anthropic-ai/sdk';
import { quotesFor, type Quote } from '../data/quotes';
import { cardDescription } from '../obr/cardText';
import type { SrdItem } from '../types/quartermaster';

/**
 * Quotes written on the spot by Claude, paid for with the GM's own key.
 * The key stays in this browser and is sent only to Anthropic: never put it in room data, which every player can read.
 */
export interface Writer { id: string; name: string; effort: boolean; fallback: boolean }
export interface AiSettings { key: string; writer: Writer; writers: Writer[] }

const STORE = 'quartermaster-ai';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';
export const KEY_PAGE = 'https://platform.claude.com/settings/keys';

export function aiSettings(): AiSettings | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? 'null') as AiSettings | null;
    return s?.key && s.writer?.id && Array.isArray(s.writers) ? s : null;
  } catch {
    return null;
  }
}
export const saveAiSettings = (s: AiSettings | null) => (s ? localStorage.setItem(STORE, JSON.stringify(s)) : localStorage.removeItem(STORE));

// Loaded only when used, so players never download it
async function connect(key: string) {
  const { default: Sdk } = await import('@anthropic-ai/sdk');
  const client = new Sdk({ apiKey: key, authToken: null, dangerouslyAllowBrowser: true, timeout: 30_000, maxRetries: 1 });
  const explain = (e: unknown): Error => {
    if (e instanceof Sdk.AuthenticationError) return new Error("Anthropic doesn't accept that key. It may have been deleted or copied only in part.");
    if (e instanceof Sdk.PermissionDeniedError) return new Error("That key isn't allowed to do this. Make a new one in the Claude Console.");
    if (e instanceof Sdk.RateLimitError) return new Error('Your Anthropic account has reached its limit for now.');
    if (e instanceof Sdk.APIConnectionError) return new Error("Couldn't reach Anthropic.");
    if (e instanceof Sdk.APIError) return new Error(e.status === 402 || /credit balance/i.test(e.message) ? 'Your Anthropic account is out of credit.' : `Anthropic had a problem (error ${e.status ?? 'unknown'}).`);
    return e instanceof Error ? e : new Error('Something went wrong.');
  };
  return { client, explain };
}

/** Check a key and list the models it can use, newest first. This costs nothing. */
export async function checkKey(key: string): Promise<AiSettings> {
  const { client, explain } = await connect(key);
  const writers: Writer[] = [];
  try {
    for await (const m of client.beta.models.list({ betas: [FALLBACK_BETA], limit: 100 })) {
      if (!m.capabilities?.structured_outputs?.supported || !m.capabilities.thinking?.types?.adaptive?.supported) continue;
      writers.push({ id: m.id, name: m.display_name, effort: !!m.capabilities.effort?.supported, fallback: !!m.allowed_fallback_models?.length });
    }
  } catch (e) {
    throw explain(e);
  }
  if (!writers.length) throw new Error("That key can't use any suitable model.");
  return { key, writers, writer: writers.find((w) => /opus/i.test(w.id)) ?? writers[0] };
}

// Chosen here, not by the model, which left alone drifts back to the same few voices
const RACES: [race: string, from: number, to: number][] = [
  ['human', 15, 85], ['elf', 110, 740], ['half-elf', 20, 175], ['dwarf', 50, 340], ['halfling', 20, 140], ['gnome', 40, 480],
  ['half-orc', 14, 70], ['tiefling', 17, 95], ['dragonborn', 15, 78], ['goliath', 16, 78], ['goblin', 9, 45], ['kobold', 7, 90],
];
// Each with the most words it may take. A card has room for about 25 before its text shrinks
const SHAPES: [shape: string, words: number][] = [
  ['one to four words', 4], ['a single short sentence', 9], ['a question', 12], ['trails off before the important part', 14], ['cut off mid-word by whatever happened next', 14],
  ['a scrap of overheard argument between two people', 18], ['a grumble muttered to nobody', 12], ['a stern warning', 12], ['an outrageous boast', 14], ['a terrible sales pitch', 14],
  ['a confession', 16], ['a quiet, sincere memory', 20], ['a scrap of a letter home', 18], ['instructions to an apprentice', 14], ['a note in bad spelling', 10], ['one breathless run-on sentence', 25], ['dry understatement', 12],
];
export const MAX_WORDS = 25;
const BATCH = 6;

const some = <T,>(list: readonly T[], n: number) => {
  const left = [...list];
  return Array.from({ length: Math.min(n, left.length) }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
};

const SYSTEM = `You write the flavor quotes at the bottom of item cards for a Dungeons & Dragons game. Each quote is something a past adventurer said about owning or meeting that item.

You are adding to a collection. The examples you get are from it: match how short, plain and particular they are, but don't reuse their jokes, wording or names.

Write one quote for each numbered speaker. Follow that speaker's shape, and never go over their word limit: shorter is better, and most of the collection is about ten words. The speaker's race and age should color how they talk without being mentioned. Make the quotes differ from each other in subject and feeling as well as shape: some funny, some tender, some matter-of-fact.

Each quote should suit this item: what it does, what it looks like or what goes wrong with it. Use plain readable English, suitable for a table with teenagers. Invent the speakers; don't use characters or places from published books, games or films. Don't state rules or numbers from the rules, and don't invent powers the item lacks. Leave out quotation marks around the quote.

"speaker" is the speaker's number. "name" is their name. "trade" is what they do, in one to three lowercase words, without their race.`;
const SCHEMA = {
  type: 'object',
  properties: {
    quotes: {
      type: 'array',
      items: {
        type: 'object',
        properties: { speaker: { type: 'integer' }, quote: { type: 'string' }, name: { type: 'string' }, trade: { type: 'string' } },
        required: ['speaker', 'quote', 'name', 'trade'],
        additionalProperties: false,
      },
    },
  },
  required: ['quotes'],
  additionalProperties: false,
};

export interface Speaker { race: string; age: number }
/** The usable quotes in an answer, each one short line of ordinary text: they go on cards everyone sees. */
export function toQuotes(raw: unknown, speakers: Speaker[]): Quote[] {
  const list = (raw as { quotes?: unknown } | null)?.quotes;
  const tidy = (v: unknown, max: number) => {
    const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
    return s.length <= max ? s : '';
  };
  const waiting = new Map(speakers.map((s, i) => [i + 1, s]));
  return (Array.isArray(list) ? list : []).flatMap((entry) => {
    const { speaker, quote, name, trade } = (entry ?? {}) as Record<string, unknown>;
    const who = waiting.get(speaker as number);
    const words = tidy(quote, 180).replace(/^["“]([^"“”]*)["”]$/, '$1');
    const by = [tidy(name, 50), tidy(trade, 40)];
    if (!who || !words || words.split(' ').length > MAX_WORDS || by.includes('')) return [];
    waiting.delete(speaker as number);
    return [{ text: `“${words}”`, by: `— ${by[0]}, ${who.race} ${by[1]}, aged ${who.age}` }];
  });
}

/** What each item's paid-for quotes came to: those still to use, and the text of those used. Kept in this browser. */
type Shelf = Record<string, { spare: Quote[]; used: string[] }>;
const SHELF = 'quartermaster-ai-quotes';
function readShelf(): Shelf {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SHELF) ?? '{}');
    return saved && typeof saved === 'object' ? (saved as Shelf) : {};
  } catch {
    return {};
  }
}
/** Take the next quote for an item off the shelf, after adding any new ones. */
function take(key: string, added: Quote[] = []): Quote | undefined {
  const shelf = readShelf();
  const { spare = [], used = [] } = shelf[key] ?? {};
  const [next, ...rest] = [...spare, ...added];
  if (!next) return undefined;
  try {
    localStorage.setItem(SHELF, JSON.stringify({ ...shelf, [key]: { spare: rest, used: [...used, next.text].slice(-12) } }));
  } catch { /* Full or blocked storage loses only the spares */ }
  return next;
}

/** One new quote. Each request brings several, and the rest wait for the item's next cards, which then cost nothing. */
export async function writeQuote(item: SrdItem, { key, writer }: AiSettings): Promise<Quote> {
  const waiting = take(item.key);
  if (waiting) return waiting;
  const { client, explain } = await connect(key);
  const speakers = some(RACES, BATCH).map(([race, from, to]) => ({ race, age: from + Math.floor(Math.random() * (to - from + 1)) }));
  const shapes = some(SHAPES, BATCH);
  const used = readShelf()[item.key]?.used ?? [];
  const request = [
    `Item: ${item.name} (${item.category})`,
    cardDescription(item).slice(0, 1500),
    `Examples from the collection:\n${some(quotesFor(item), 10).map((q) => `${q.text} ${q.by}`).join('\n')}`,
    `Speakers:\n${speakers.map(({ race, age }, i) => `${i + 1}. ${race}, aged ${age}. Shape: ${shapes[i][0]}. At most ${shapes[i][1]} words.`).join('\n')}`,
    used.length ? `Already used for this item, so do something different:\n${used.join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
  let reply: Anthropic.Beta.BetaMessage;
  try {
    reply = await client.beta.messages.create({
      model: writer.id,
      max_tokens: 6000,
      system: SYSTEM,
      messages: [{ role: 'user', content: request }],
      output_config: { format: { type: 'json_schema', schema: SCHEMA }, ...(writer.effort && { effort: 'low' as const }) },
      // If a safety check stops the request by mistake, another model takes over
      ...(writer.fallback && { betas: [FALLBACK_BETA], fallbacks: 'default' as const }),
    });
  } catch (e) {
    throw explain(e);
  }
  if (reply.stop_reason !== 'end_turn') throw new Error('No quote came back.');
  let answer: unknown;
  try {
    answer = JSON.parse(reply.content.map((b) => (b.type === 'text' ? b.text : '')).join(''));
  } catch {
    throw new Error('The answer could not be used.');
  }
  const quote = take(item.key, toQuotes(answer, speakers));
  if (!quote) throw new Error('The answer could not be used.');
  return quote;
}
