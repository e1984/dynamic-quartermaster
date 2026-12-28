import OBR, { buildImage, buildLabel, buildText, type Item } from '@owlbear-rodeo/sdk';
import { randomQuote, type Quote } from '../data/quotes';
import type { SrdItem } from '../types/quartermaster';
import { BODY_FONT, CARD, layoutCard, LINE_HEIGHT, TEXT_AREA, TITLE_FONT, TITLE_GAP, titleFile } from './cardText';
import { CARD_KEY } from '../state';
import { viewCenter } from './stall';

interface Place {
  position: { x: number; y: number };
  /** Size of a map square in scene units */
  dpi: number;
  textLayer: 'TEXT' | 'NOTE';
  /** Picture of the item's name in script, if there is one */
  titleUrl: string | null;
  quote?: Quote;
}

/** `cardUrl` is the parchment art; without it the card is a plain label. */
export function buildItemCard(item: SrdItem, cardUrl: string | null, { position, dpi, textLayer, titleUrl, quote: said }: Place): Item[] {
  const { title, body, quote, scale } = layoutCard(item, said);
  const unit = dpi * scale;
  if (!cardUrl) {
    return [
      buildLabel()
        .name(item.name)
        .plainText([item.name, item.summary, item.weight ? `Weight: ${item.weight} lb` : ''].filter(Boolean).join('\n'))
        .position(position)
        .layer('NOTE')
        .maxViewScale(2)
        .backgroundColor('#2B231D')
        .backgroundOpacity(0.92)
        .fillColor('#F4EFE6')
        .build(),
    ];
  }
  const card = buildImage(
    { width: CARD.width, height: CARD.height, url: cardUrl, mime: 'image/webp' },
    { dpi: CARD.dpi / scale, offset: { x: CARD.width / 2, y: CARD.height / 2 } },
  )
    .name(item.name)
    .description([body.text, quote?.text].filter(Boolean).join('\n\n'))
    .position(position)
    .layer('NOTE')
    .build();
  const at = (top: number) => ({ x: position.x + TEXT_AREA.left * unit, y: position.y + top * unit });

  // Text inside an image item came out blank in Owlbear. Separate plain text with a fixed box, attached to the card, draws reliably.
  const write = (part: { text: string; size: number; height: number }, top: number, font: typeof BODY_FONT, color: string, align: 'LEFT' | 'CENTER') =>
    buildText()
      .name(`${item.name} text`)
      .position(at(top))
      .width(TEXT_AREA.width * unit)
      .height(part.height * unit)
      .plainText(part.text)
      .textType('PLAIN')
      .textAlign(align)
      .textAlignVertical('TOP')
      .fontFamily(font.name)
      .fontSize(part.size * unit)
      .fontWeight(font.weight)
      .lineHeight(LINE_HEIGHT)
      .padding(0)
      .fillColor(color)
      .fillOpacity(1)
      .strokeWidth(0)
      .layer(textLayer)
      .zIndex(card.zIndex + 2)
      .attachedTo(card.id)
      .locked(true)
      .disableHit(true) // Clicks and drags go to the card underneath
      .build();

  // Owlbear can't be relied on to draw a script font, so the name is a picture
  const heading = titleUrl
    ? buildImage(
        { width: Math.round(TEXT_AREA.width * CARD.dpi), height: Math.round(title.height * CARD.dpi), url: titleUrl, mime: 'image/webp' },
        { dpi: CARD.dpi / scale, offset: { x: 0, y: 0 } },
      )
        .name(`${item.name} title`)
        .position(at(TEXT_AREA.top))
        .layer('NOTE')
        .zIndex(card.zIndex + 1)
        .attachedTo(card.id)
        .locked(true)
        .disableHit(true)
        .build()
    : write(title, TEXT_AREA.top, TITLE_FONT, '#5A2A1E', 'CENTER');
  return [
    card,
    heading,
    write(body, TEXT_AREA.top + title.height + TITLE_GAP, BODY_FONT, '#2B231D', body.align),
    ...(quote ? [write(quote, TEXT_AREA.top + TEXT_AREA.height - quote.height, BODY_FONT, '#7A3B2A', 'CENTER')] : []),
  ];
}

async function findTitle(name: string): Promise<string | null> {
  const url = new URL(`${import.meta.env.BASE_URL}assets/title/${titleFile(name)}`, location.href).href;
  const found = await fetch(url).catch(() => null);
  return found?.ok && found.headers.get('content-type')?.startsWith('image/') ? url : null;
}

const sceneReady = async () => {
  if (!(await OBR.scene.isReady())) throw new Error('The GM needs to open a scene first.');
};
const privateItems = (id: string) => OBR.scene.local.getItems((i) => i.metadata[CARD_KEY] === id);

/**
 * Drop a card that only this person can see. `id` is the pack entry it belongs to; a card already out for it is replaced.
 * `quote` takes the place of the written one, such as one from the AI.
 */
export async function dropItemCard(id: string, item: SrdItem, cardUrl: string | null, quote = randomQuote(item)) {
  await sceneReady();
  const [position, dpi, titleUrl] = await Promise.all([viewCenter(), OBR.scene.grid.getDpi(), findTitle(item.name)]);
  const card = buildItemCard(item, cardUrl, { position, dpi, titleUrl, quote, textLayer: 'TEXT' });
  await putCardAway(id);
  await OBR.scene.local.addItems(card.map((i) => ({ ...i, metadata: { [CARD_KEY]: id } })));
}

export async function putCardAway(id: string) {
  const old = await privateItems(id);
  if (old.length) await OBR.scene.local.deleteItems(old.map((i) => i.id));
}

/** Turn a private card into an ordinary one on the map, in the middle of this person's view. */
export async function shareCard(id: string) {
  await sceneReady();
  const [notes, text] = await Promise.all([OBR.player.hasPermission('NOTE_CREATE'), OBR.player.hasPermission('TEXT_CREATE')]);
  if (!notes) throw new Error("The GM hasn't given players permission to add notes.");
  const [items, center] = await Promise.all([privateItems(id), viewCenter()]);
  const card = items.find((i) => !i.attachedTo);
  if (!card) throw new Error('That card is gone. Drop it again.');
  const [dx, dy] = [center.x - card.position.x, center.y - card.position.y];
  const shared = items.map((i) => ({
    ...i,
    metadata: {},
    position: { x: i.position.x + dx, y: i.position.y + dy },
    layer: i.layer === 'TEXT' && !text ? ('NOTE' as const) : i.layer,
  }));
  // Taken away first, as both would have the same IDs
  await OBR.scene.local.deleteItems(items.map((i) => i.id));
  try {
    await OBR.scene.items.addItems(shared);
  } catch (e) {
    await OBR.scene.local.addItems(items);
    throw e;
  }
}

/** Pack entries with a private card out. Calls back now and on every change. */
export function watchPrivateCards(callback: (ids: string[]) => void) {
  const tell = (items: Item[]) => callback([...new Set(items.flatMap((i) => (typeof i.metadata[CARD_KEY] === 'string' ? [i.metadata[CARD_KEY] as string] : [])))]);
  const look = (ready: boolean) => (ready ? OBR.scene.local.getItems().then(tell, () => callback([])) : callback([]));
  const stops = [OBR.scene.local.onChange(tell), OBR.scene.onReadyChange(look)];
  void OBR.scene.isReady().then(look);
  return () => stops.forEach((stop) => stop());
}
