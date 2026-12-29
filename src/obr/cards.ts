import OBR, { type Item } from '@owlbear-rodeo/sdk';
import { fetchItem } from '../api/dnd5eClient';
import { isHomebrew } from '../api/keys';
import { chosenUrl } from '../art';
import { randomQuote } from '../data/quotes';
import { homebrewItem } from '../homebrew';
import { CARD_KEY, ShopError, type RoomData } from '../state';
import type { CardCommand, Command } from '../types/quartermaster';
import { buildItemCard, findTitle } from './itemCardBuilder';

/** Kept on every part of a card: the pack entry it shows, and the player who placed it. */
interface CardTag { entry: string; owner: string }
export interface PlacedCard extends CardTag { id: string; visible: boolean }

export const isCardCommand = (c: Command | CardCommand): c is CardCommand => c.type.startsWith('card-');

const tagOf = (item: Item) => item.metadata[CARD_KEY] as CardTag | undefined;
const cardsIn = (items: Item[]): PlacedCard[] =>
  items.flatMap((i) => {
    const tag = tagOf(i);
    return tag?.entry && !i.attachedTo ? [{ ...tag, id: i.id, visible: i.visible }] : [];
  });

/** Someone may change a card if they placed it, are a GM, or have the GM's permission for notes. */
export const mayChange = (card: Pick<CardTag, 'owner'>, who: { id: string; isGM: boolean }, permitted: boolean) =>
  who.isGM || permitted || card.owner === who.id;

async function remove(cards: PlacedCard[]) {
  const ids = new Set(cards.map((c) => c.id));
  if (!ids.size) return;
  const parts = await OBR.scene.items.getItems((i) => ids.has(i.id) || (tagOf(i) !== undefined && ids.has(i.attachedTo ?? '')));
  await OBR.scene.items.deleteItems(parts.map((i) => i.id));
}

/**
 * Runs only in the keeper GM's browser, because Owlbear lets only GMs hide and show things.
 * It builds the card itself, so a player can't use this to put anything else on the map.
 */
export async function applyCard(cmd: CardCommand, { shop, loot, homebrew }: RoomData, who: { id: string; isGM: boolean }) {
  if (!(await OBR.scene.isReady())) throw new ShopError('The GM needs to open a scene first.');
  const [permissions, items] = await Promise.all([OBR.room.getPermissions(), OBR.scene.items.getItems()]);
  const cards = cardsIn(items).filter((c) => c.entry === cmd.id);

  if (cmd.type === 'card-drop') {
    if (!who.isGM && !permissions.includes('NOTE_CREATE')) throw new ShopError("The GM hasn't given players permission to add notes.");
    const entry = loot.find((e) => e.id === cmd.id);
    if (!entry) throw new ShopError('That item is no longer in the pack.');
    const position = { x: Number(cmd.position?.x), y: Number(cmd.position?.y) };
    if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) throw new ShopError("The card couldn't be placed. Try again.");
    const item = isHomebrew(entry.key) ? homebrewItem(entry.key, homebrew) : await fetchItem(entry.key).catch(() => {
      throw new ShopError("That item's details didn't load. Try again.");
    });
    const [dpi, titleUrl] = await Promise.all([OBR.scene.grid.getDpi(), findTitle(item.name)]);
    const parts = buildItemCard(item, chosenUrl(shop, 'card', 'blacksmith'), { position, dpi, titleUrl, quote: randomQuote(item) });
    const tag: CardTag = { entry: cmd.id, owner: who.id };
    // Replaces this person's last card for the item if they never showed it
    await remove(cards.filter((c) => !c.visible && c.owner === who.id));
    await OBR.scene.items.addItems(parts.map((i) => ({ ...i, visible: false, metadata: { [CARD_KEY]: tag } })));
    return;
  }

  const permitted = permissions.includes(cmd.type === 'card-remove' ? 'NOTE_DELETE' : 'NOTE_UPDATE');
  const mine = cards.filter((c) => mayChange(c, who, permitted));
  if (!mine.length) throw new ShopError(cards.length ? 'Only the person who placed that card, or the GM, can change it.' : 'That card is gone. Drop it again.');
  if (cmd.type === 'card-remove') return remove(currentCards(mine));
  const ids = new Set(mine.map((c) => c.id));
  await setVisible((i) => ids.has(i.id) || (tagOf(i) !== undefined && ids.has(i.attachedTo ?? '')), () => cmd.type === 'card-show');
}

const setVisible = (which: (i: Item) => boolean, to: (i: Item) => boolean) =>
  OBR.scene.items.updateItems(which, (items) => {
    for (const i of items) i.visible = to(i);
  });

/** What the buttons act on: cards still hidden, or else the ones on show. */
export const currentCards = <T extends { visible: boolean }>(cards: T[]) => (cards.some((c) => !c.visible) ? cards.filter((c) => !c.visible) : cards);

/** A hidden card has no buttons once its item leaves the pack, so it goes too. */
export async function dropOrphans(kept: Set<string>) {
  if (await OBR.scene.isReady()) await remove(cardsIn(await OBR.scene.items.getItems()).filter((c) => !c.visible && !kept.has(c.entry)));
}

/** Parts whose card was hidden or shown with Owlbear's own button, leaving its words behind. */
function strays(items: Item[]) {
  const shown = new Map(cardsIn(items).map((c) => [c.id, c.visible]));
  return new Map(items.flatMap((i) => {
    const to = tagOf(i) && i.attachedTo ? shown.get(i.attachedTo) : undefined;
    return to !== undefined && to !== i.visible ? [[i.id, to] as const] : [];
  }));
}
export const hasStrays = (items: Item[]) => strays(items).size > 0;
export async function matchParts(items: Item[]) {
  const to = strays(items);
  if (to.size) await setVisible((i) => to.has(i.id), (i) => to.get(i.id)!);
}

/** Cards on the map. Calls back now and on every change. */
export function watchCards(callback: (cards: PlacedCard[]) => void) {
  const tell = (items: Item[]) => callback(cardsIn(items));
  const look = (ready: boolean) => (ready ? OBR.scene.items.getItems().then(tell, () => callback([])) : callback([]));
  const stops = [OBR.scene.items.onChange(tell), OBR.scene.onReadyChange(look)];
  void OBR.scene.isReady().then(look);
  return () => stops.forEach((stop) => stop());
}
