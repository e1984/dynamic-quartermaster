import type Anthropic from '@anthropic-ai/sdk';
import type { Quote } from '../data/quotes';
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

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

// Chosen here, not by the model, which left alone drifts back to the same few voices
const RACES: [race: string, from: number, to: number][] = [
  ['human', 15, 85], ['elf', 110, 740], ['half-elf', 20, 175], ['dwarf', 50, 340], ['halfling', 20, 140], ['gnome', 40, 480],
  ['half-orc', 14, 70], ['tiefling', 17, 95], ['dragonborn', 15, 78], ['goliath', 16, 78], ['goblin', 9, 45], ['kobold', 7, 90],
];
const SHAPES = [
  'one to four words', 'a single short sentence', 'a question', 'trails off before the important part', 'cut off mid-word by whatever happened next',
  'one long breathless run-on sentence', 'a scrap of overheard argument between two people', 'a line from a letter home', 'a grumble muttered to nobody',
  'a stern warning', 'an outrageous boast', 'a terrible sales pitch', 'a confession', 'a quiet memory, two or three sentences', 'a line of a tavern song', 'instructions to an apprentice', 'an official report, trying to stay dignified',
];
const MOODS = ['silly', 'deadpan', 'tender', 'grieving', 'proud', 'furious', 'baffled', 'smug', 'frightened', 'wistful', 'delighted', 'exhausted'];
const recent: string[] = [];

const SYSTEM = `You write the flavor quote at the bottom of item cards for a Dungeons & Dragons game. Each quote is something a past adventurer said about owning or meeting that item.

Write one quote that could only be about this item: use what it does, what it looks like or what goes wrong with it. Follow the requested shape and mood closely, since variety from card to card matters most. The speaker's race and age should color how they talk without being mentioned. Keep it under 40 words, in plain readable English, suitable for a table with teenagers. Invent the speaker; don't use characters or places from published books, games or films. Don't state rules or numbers, and don't invent powers the item lacks. Leave out quotation marks around the quote.

"name" is the speaker's name. "trade" is what they do, in one to three lowercase words, without their race.`;
const SCHEMA = {
  type: 'object',
  properties: { quote: { type: 'string' }, name: { type: 'string' }, trade: { type: 'string' } },
  required: ['quote', 'name', 'trade'],
  additionalProperties: false,
};

/** One line of ordinary text, or a failure: this goes on a card everyone sees. */
export function toQuote(raw: unknown, race: string, age: number): Quote {
  const { quote, name, trade } = (raw ?? {}) as Record<string, unknown>;
  const tidy = (v: unknown, max: number) => {
    const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
    if (!s || s.length > max) throw new Error('The answer could not be used.');
    return s;
  };
  const words = tidy(quote, 320).replace(/^["“]([^"“”]*)["”]$/, '$1');
  return { text: `“${words}”`, by: `— ${tidy(name, 50)}, ${race} ${tidy(trade, 40)}, aged ${age}` };
}

export async function writeQuote(item: SrdItem, { key, writer }: AiSettings): Promise<Quote> {
  const { client, explain } = await connect(key);
  const [race, from, to] = pick(RACES);
  const age = from + Math.floor(Math.random() * (to - from + 1));
  const request = [
    `Item: ${item.name} (${item.category})`,
    cardDescription(item).slice(0, 1500),
    `Speaker: ${race}, aged ${age}`,
    `Shape: ${pick(SHAPES)}`,
    `Mood: ${pick(MOODS)}`,
    recent.length ? `Already used, so do something different:\n${recent.join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
  let reply: Anthropic.Beta.BetaMessage;
  try {
    reply = await client.beta.messages.create({
      model: writer.id,
      max_tokens: 4000,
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
  const quote = toQuote(answer, race, age);
  recent.push(quote.text);
  if (recent.length > 6) recent.shift();
  return quote;
}
