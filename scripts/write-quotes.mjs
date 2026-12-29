/**
 * Writes new card quotes with Claude Opus, as one batch, for review before they go into src/data/quotes.ts.
 * Usage:
 *   node --experimental-strip-types scripts/write-quotes.mjs --dry            show the plan, no calls, no cost
 *   ANTHROPIC_API_KEY=... node --experimental-strip-types scripts/write-quotes.mjs --only 3   one group, to check the voice
 *   ANTHROPIC_API_KEY=... node --experimental-strip-types scripts/write-quotes.mjs            every group
 * Output: scripts/out/new-quotes.json (not committed). Resume a stopped run with --resume.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { GEAR, GROUPS, MAGIC } from '../src/data/quotes.ts';

const out = resolve(import.meta.dirname, 'out');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const onlyAt = args.indexOf('--only');
const only = onlyAt >= 0 ? Number(args[onlyAt + 1]) : null;
const PER_GROUP = 12;
const MODEL = 'claude-opus-5-6';
const RACES = ['human', 'elf', 'half-elf', 'dwarf', 'halfling', 'gnome', 'half-orc', 'tiefling', 'dragonborn', 'goliath', 'goblin', 'kobold'];

// Every group, with the existing lines parsed the same way quotes.ts parses them
const parse = (block) => block.trim().split('\n').map((line) => {
  const [quote, name, who, age] = line.split('|');
  return { quote, name, who, age: Number(age) };
});
const groups = [
  ...GROUPS.map(([words, block]) => ({ label: words, existing: parse(block) })),
  { label: 'anything magical (no other group matched)', existing: parse(MAGIC) },
  { label: 'anything else (no other group matched)', existing: parse(GEAR) },
];

const SYSTEM = `You write short flavour quotes for item cards in a Dungeons & Dragons shop game. Each quote is something a past adventurer said about an item. You are adding to a collection that already exists: match its voice, but make each new quote clearly different from the examples and from the others.

Length: most quotes are 6 to 20 words, one or two sentences. Some are a single word or a fragment. Never more than 25 words.
Variety: mix a rambling aside, a one-word exclamation, an overheard argument, a letter home, a grumble, a boast, a sad memory, a sales pitch, a stern instruction, a question, a line of a tavern song, a bit of dialogue with a second speaker in quotation marks, a note in bad spelling, and a warning. Not every quote should be funny. Not every quote should mention the item's power.
Subject: each quote must be about this kind of item: how it is used, how it looks, its quirks, or what goes wrong with it. Avoid anything that could go on any item.
Rules: no game rules, no numbers that read like stats, and no powers the item does not have. Invent the speaker. Do not use famous characters or places from published books, games or films. Keep it suitable for teenagers. Do not use the | character.
Speakers: name, race (one of: ${RACES.join(', ')}), trade (one to three lowercase words, no race), age (a whole number from 9 to 800). Mix the races and ages widely.`;

const SCHEMA = {
  type: 'object',
  properties: {
    quotes: {
      type: 'array',
      items: {
        type: 'object',
        properties: { quote: { type: 'string' }, name: { type: 'string' }, race: { type: 'string' }, trade: { type: 'string' }, age: { type: 'integer' } },
        required: ['quote', 'name', 'race', 'trade', 'age'],
        additionalProperties: false,
      },
    },
  },
  required: ['quotes'],
  additionalProperties: false,
};

const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);
function requestFor(group, index) {
  const examples = shuffle(group.existing).slice(0, 25).map((e) => `- "${e.quote}" (${e.name}, ${e.who}, aged ${e.age})`).join('\n');
  return {
    custom_id: String(index),
    params: {
      model: MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { format: { type: 'json_schema', schema: SCHEMA }, effort: 'medium' },
      messages: [{
        role: 'user',
        content: `Item group: ${group.label}\nWrite ${PER_GROUP} new quotes for this group.\n\nExisting quotes, for voice only. Do not copy their openings or their speakers:\n${examples}`,
      }],
    },
  };
}

const plan = groups.map((g, i) => ({ i, label: g.label, existing: g.existing.length })).filter((g) => only === null || g.i === only);
if (flag('--dry') || (!process.env.ANTHROPIC_API_KEY && !flag('--resume'))) {
  console.log(`${plan.length} groups, ${PER_GROUP} new quotes each, model ${MODEL}, all in one batch.`);
  console.log(plan.map((g) => `${String(g.i).padStart(2)}  ${String(g.existing).padStart(2)} existing  ${g.label}`).join('\n'));
  console.log('\nExample request:\n' + JSON.stringify(requestFor(groups[plan[0].i], plan[0].i), null, 2).slice(0, 1500));
  if (!flag('--dry')) console.log('\nNo ANTHROPIC_API_KEY set, so nothing was sent.');
  process.exit(0);
}

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const idFile = resolve(out, 'batch-id.txt');
let batchId = flag('--resume') && existsSync(idFile) ? readFileSync(idFile, 'utf8').trim() : null;
if (!batchId) {
  const batch = await client.beta.messages.batches.create({ requests: plan.map((g) => requestFor(groups[g.i], g.i)) });
  batchId = batch.id;
  writeFileSync(idFile, batchId);
  console.log(`Batch ${batchId} submitted.`);
}
let batch;
do {
  await new Promise((r) => setTimeout(r, 30_000));
  batch = await client.beta.messages.batches.retrieve(batchId);
  console.log(`${new Date().toISOString()} ${batch.processing_status}`, JSON.stringify(batch.request_counts));
} while (batch.processing_status !== 'ended');

// Check every answer before it is kept
const existingText = new Set(groups.flatMap((g) => g.existing.map((e) => e.quote.toLowerCase().replace(/[^a-z]/g, ''))));
const kept = [];
const rejected = [];
for await (const result of await client.beta.messages.batches.results(batchId)) {
  const g = groups[Number(result.custom_id)];
  if (result.result.type !== 'succeeded' || result.result.message.stop_reason !== 'end_turn') {
    rejected.push({ group: g.label, why: result.result.type });
    continue;
  }
  let answer;
  try {
    answer = JSON.parse(result.result.message.content.map((b) => (b.type === 'text' ? b.text : '')).join(''));
  } catch {
    rejected.push({ group: g.label, why: 'not JSON' });
    continue;
  }
  for (const q of answer.quotes ?? []) {
    const quote = q.quote.replace(/\s+/g, ' ').trim();
    const why =
      quote.split(' ').length > 25 ? 'too long'
      : quote.length > 160 ? 'too long'
      : quote.includes('|') || quote.includes('\n') ? 'bad character'
      : !RACES.includes(q.race) ? 'unknown race'
      : !(q.age >= 9 && q.age <= 800) ? 'age out of range'
      : !q.name.trim() || !q.trade.trim() ? 'missing name or trade'
      : existingText.has(quote.toLowerCase().replace(/[^a-z]/g, '')) ? 'already in the library'
      : null;
    if (why) rejected.push({ group: g.label, why, quote });
    else {
      existingText.add(quote.toLowerCase().replace(/[^a-z]/g, ''));
      kept.push({ group: g.label, quote, name: q.name.trim(), race: q.race, trade: q.trade.trim(), age: q.age });
    }
  }
}
writeFileSync(resolve(out, 'new-quotes.json'), JSON.stringify({ kept, rejected }, null, 2));
const why = rejected.reduce((n, r) => ({ ...n, [r.why]: (n[r.why] ?? 0) + 1 }), {});
console.log(`Kept ${kept.length} new quotes. Rejected ${rejected.length}:`, JSON.stringify(why));
console.log(`Written to ${resolve(out, 'new-quotes.json')}`);
