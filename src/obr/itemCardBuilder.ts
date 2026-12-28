import OBR, { buildImage, buildLabel, buildText, type Item } from '@owlbear-rodeo/sdk';
import type { SrdItem } from '../types/quartermaster';
import { CARD, CARD_FONT, CARD_WEIGHT, layoutCard, LINE_HEIGHT, TEXT_AREA, TITLE_GAP } from './cardText';
import { viewCenter } from './stall';

interface Place { position: { x: number; y: number }; /** Size of a map square in scene units */ dpi: number; textLayer: 'TEXT' | 'NOTE' }

/** `cardUrl` is the parchment art; without it the card is a plain label. */
export function buildItemCard(item: SrdItem, cardUrl: string | null, { position, dpi, textLayer }: Place): Item[] {
  const { title, body } = layoutCard(item);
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
    { dpi: CARD.dpi, offset: { x: CARD.width / 2, y: CARD.height / 2 } },
  )
    .name(item.name)
    .description(body.text)
    .position(position)
    .layer('NOTE')
    .build();

  // Text inside an image item came out blank in Owlbear. Separate plain text with a fixed box, attached to the card, draws reliably.
  const write = (part: { text: string; size: number; height: number }, top: number, color: string, z: number) =>
    buildText()
      .name(`${item.name} text`)
      .position({ x: position.x + TEXT_AREA.left * dpi, y: position.y + top * dpi })
      .width(TEXT_AREA.width * dpi)
      .height(part.height * dpi)
      .plainText(part.text)
      .textType('PLAIN')
      .textAlign('CENTER')
      .textAlignVertical('TOP')
      .fontFamily(CARD_FONT)
      .fontSize(part.size * dpi)
      .fontWeight(CARD_WEIGHT)
      .lineHeight(LINE_HEIGHT)
      .padding(0)
      .fillColor(color)
      .fillOpacity(1)
      .strokeWidth(0)
      .layer(textLayer)
      .zIndex(card.zIndex + z)
      .attachedTo(card.id)
      .locked(true)
      .disableHit(true) // Clicks and drags go to the card underneath
      .build();
  return [
    card,
    write(title, TEXT_AREA.top, '#5A2A1E', 1),
    write(body, TEXT_AREA.top + title.height + TITLE_GAP, '#2B231D', 2),
  ];
}

export async function dropItemCard(item: SrdItem, cardUrl: string | null) {
  if (!(await OBR.scene.isReady())) throw new Error('The GM needs to open a scene first.');
  const [notes, text] = await Promise.all([OBR.player.hasPermission('NOTE_CREATE'), OBR.player.hasPermission('TEXT_CREATE')]);
  if (!notes) throw new Error("The GM hasn't given players permission to add notes.");
  const [position, dpi] = await Promise.all([viewCenter(), OBR.scene.grid.getDpi()]);
  await OBR.scene.items.addItems(buildItemCard(item, cardUrl, { position, dpi, textLayer: text ? 'TEXT' : 'NOTE' }));
}
