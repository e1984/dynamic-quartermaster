import { costToCp, rarityToCp } from '../pricing';
import type { ShopCost, SrdItem } from '../types/quartermaster';
import { makeKey, parseKey } from './keys';

interface Ref { index: string; name: string; url?: string }
interface Damage { damage_dice: string; damage_type?: Ref }
/** The parts of the 2014 and 2024 payloads we read. */
export interface RawItem {
  index: string;
  name: string;
  cost?: ShopCost;
  weight?: number;
  quantity?: number;
  desc?: string | string[];
  description?: string | string[];
  equipment_category?: Ref;
  equipment_categories?: Ref[];
  gear_category?: Ref;
  tool_category?: string;
  vehicle_category?: string;
  category_range?: string;
  armor_category?: string;
  damage?: Damage;
  two_handed_damage?: Damage;
  range?: { normal?: number; long?: number };
  throw_range?: { normal?: number; long?: number };
  properties?: Ref[];
  mastery?: Ref;
  ammunition?: Ref;
  armor_class?: { base: number; dex_bonus?: boolean; max_bonus?: number };
  str_minimum?: number;
  stealth_disadvantage?: boolean;
  speed?: { quantity: number; unit: string };
  capacity?: string;
  ability?: Ref;
  contents?: { item: Ref; quantity: number }[];
  rarity?: { name: string };
  attunement?: boolean;
  variants?: Ref[];
}

const lines = (d?: string | string[]) =>
  (Array.isArray(d) ? d : d ? [d] : []).flatMap((s) => s.split('\n')).map((s) => s.trim()).filter(Boolean);

const damageText = (d: Damage) => [d.damage_dice, d.damage_type?.name.toLowerCase()].filter(Boolean).join(' ');

function acText(raw: RawItem): string {
  const ac = raw.armor_class!;
  if (raw.index.includes('shield')) return `+${ac.base}`;
  const cap = ac.dex_bonus && ac.max_bonus ? ` (max ${ac.max_bonus})` : '';
  return `${ac.base}${ac.dex_bonus ? ` + Dex${cap}` : ''}`;
}

const reach = (r: { normal?: number; long?: number }) => (r.long ? `${r.normal}/${r.long} ft` : `${r.normal} ft`);

function categoryOf(raw: RawItem, magic: boolean): string {
  if (magic) return 'Magic';
  const all = [raw.equipment_category, ...(raw.equipment_categories ?? [])].map((c) => c?.index ?? '').join(' ');
  if (/weapon/.test(all)) return 'Weapons';
  if (/armor|shield/.test(all)) return 'Armor';
  if (/mounts|vehicle/.test(all)) return 'Mounts & Tack';
  if (/tools/.test(all)) return 'Tools';
  return 'Gear';
}

export function normalize(key: string, raw: RawItem): SrdItem {
  const { ruleset, source } = parseKey(key);
  const magic = source === 'magic-items';
  const description = lines(raw.description ?? raw.desc);
  const stats: [string, string][] = [];
  const add = (label: string, value: string | number | undefined | null | false) => {
    if (value || value === 0) stats.push([label, String(value)]);
  };

  const props = raw.properties?.map((p) => p.name) ?? [];
  const ranged = raw.range?.long ? raw.range : raw.throw_range;
  add('Damage', raw.damage && damageText(raw.damage));
  add('Two-handed', raw.two_handed_damage && damageText(raw.two_handed_damage));
  add('Range', ranged?.normal && reach(ranged));
  add('Properties', props.join(', '));
  add('Mastery', raw.mastery?.name);
  add('Ammunition', raw.ammunition?.name);
  add('Armor Class', raw.armor_class && acText(raw));
  add('Strength', !!raw.str_minimum && `${raw.str_minimum} required`);
  add('Stealth', raw.stealth_disadvantage && 'Disadvantage');
  add('Speed', raw.speed && `${raw.speed.quantity} ${raw.speed.unit}`);
  add('Capacity', raw.capacity);
  add('Ability', raw.ability?.name);
  add('Rarity', raw.rarity?.name);
  add('Attunement', (raw.attunement || (magic && /requires attunement/i.test(description[0] ?? ''))) && 'Required');
  add('Quantity', raw.quantity && raw.quantity > 1 && raw.quantity);
  add('Contents', raw.contents?.map((c) => (c.quantity > 1 ? `${c.item.name} ×${c.quantity}` : c.item.name)).join(', '));

  // 2014 opens magic items with "Potion, rare"; 2024 with "Potion (Rare)". The stats above already say that.
  const body = magic && description.length > 1 ? description.slice(1) : description;
  const summary =
    [
      raw.damage && damageText(raw.damage),
      raw.armor_class && `AC ${acText(raw)}`,
      raw.speed && `Speed ${raw.speed.quantity} ${raw.speed.unit}`,
      raw.rarity?.name,
      ...props,
    ].filter(Boolean).join(' • ') || (raw.contents?.length ? `${raw.contents.length} kinds of supplies` : clip(body[0] ?? '')) ||
    raw.tool_category || raw.vehicle_category || categoryOf(raw, magic);

  const kind = raw.equipment_category?.index ?? '';
  const consumable = /potion|scroll|ammunition/.test(kind) || /^(potion|oil|philter|ammunition|spell-scroll)/.test(raw.index);
  // A cost of 0 in the data means "not listed", not "free".
  const baseCp = raw.cost?.quantity ? costToCp(raw.cost) : raw.rarity ? rarityToCp(raw.rarity.name, consumable) : null;

  return {
    key,
    name: raw.name,
    source,
    ruleset,
    category: categoryOf(raw, magic),
    baseCp,
    weight: raw.weight,
    rarity: raw.rarity?.name,
    isArms: magic && /weapon|armor|ammunition/.test(kind),
    summary,
    stats,
    description: body,
    variantKeys: (raw.variants ?? []).map((v) => makeKey(ruleset, source, v.index)),
  };
}

export const clip = (s: string, max = 80) => (s.length > max ? `${s.slice(0, max - 2).replace(/\s+\S*$/, '')}…` : s);
