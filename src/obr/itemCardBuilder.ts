import OBR, { buildImage, buildLabel } from '@owlbear-rodeo/sdk';
import type { SrdItem } from '../types/quartermaster';
import { viewCenter } from './stall';

type Point = { x: number; y: number };
const CARD = { width: 750, height: 1050 };
/** Makes the card two map squares wide. */
const CARD_DPI = 375;

/** `cardUrl` is the parchment art; without it the card is a plain label. */
export function buildItemCard(item: SrdItem, position: Point, cardUrl: string | null) {
  const weight = item.weight ? `Weight: ${item.weight} lb` : '';
  if (!cardUrl) {
    return buildLabel()
      .name(item.name)
      .plainText([item.name, item.summary, weight].filter(Boolean).join('\n'))
      .position(position)
      .layer('NOTE')
      .maxViewScale(2)
      .backgroundColor('#2B231D')
      .backgroundOpacity(0.92)
      .fillColor('#F4EFE6')
      .build();
  }
  const paragraph = (text: string, bold = false) => ({ type: 'paragraph' as const, children: [{ text, ...(bold && { bold }) }] });
  const facts = item.stats.filter(([label]) => label !== 'Contents').slice(0, 5).map(([label, value]) => `${label}: ${value}`);
  const body = [...(facts.length ? facts : [item.summary]), weight].filter(Boolean);
  return buildImage({ ...CARD, url: cardUrl, mime: 'image/webp' }, { dpi: CARD_DPI, offset: { x: CARD.width / 2, y: CARD.height / 2 } })
    .name(item.name)
    .description(body.join('. '))
    .position(position)
    .layer('NOTE')
    .textItemType('TEXT')
    .textType('RICH')
    .richText([{ type: 'heading-two', children: [{ text: item.name, bold: true }] }, ...body.map((t) => paragraph(t))])
    .textAlign('CENTER')
    .textAlignVertical('MIDDLE')
    .textPadding(36)
    .fontSize(18)
    .textFillColor('#2B231D')
    .build();
}

export async function dropItemCard(item: SrdItem, cardUrl: string | null) {
  if (!(await OBR.scene.isReady())) throw new Error('The GM needs to open a scene first.');
  if (!(await OBR.player.hasPermission('NOTE_CREATE'))) throw new Error("The GM hasn't given players permission to add notes.");
  await OBR.scene.items.addItems([buildItemCard(item, await viewCenter(), cardUrl)]);
}
