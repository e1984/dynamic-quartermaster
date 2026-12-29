import type { Ruleset, Source } from '../types/quartermaster';

/** Items are stored in the room as short keys: "24e:longsword" (equipment) or "14m:bag-of-holding" (magic). */
export const makeKey = (ruleset: Ruleset, source: Source, index: string) =>
  `${ruleset.slice(2)}${source === 'equipment' ? 'e' : 'm'}:${index}`;

export function parseKey(key: string): { ruleset: Ruleset; source: Source; index: string } {
  const m = /^(14|24)([em]):([a-z0-9()-]+)$/.exec(key);
  if (!m) throw new Error(`Bad item key: ${key}`);
  return { ruleset: `20${m[1]}` as Ruleset, source: m[2] === 'e' ? 'equipment' : 'magic-items', index: m[3] };
}

/** Items the GM brought in from a file: "hb:moonpetal-tea". Their details are in the room, not the item library. */
export const isHomebrew = (key: unknown): key is string => typeof key === 'string' && key.length < 100 && /^hb:[\p{L}\p{N}]+(-[\p{L}\p{N}]+)*$/u.test(key);

/** Readable stand-in until the item has loaded. */
export const nameFromKey = (key: string) =>
  key.slice(key.indexOf(':') + 1).split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
