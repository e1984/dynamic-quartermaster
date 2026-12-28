import OBR, { buildLabel } from '@owlbear-rodeo/sdk';
import type { SrdItem } from '../types/quartermaster';
import { viewCenter } from './stall';

export function buildItemCard(item: SrdItem, position: { x: number; y: number }) {
  return buildLabel()
    .name(item.name)
    .plainText([item.name, item.summary, item.weight ? `Weight: ${item.weight} lb` : ''].filter(Boolean).join('\n'))
    .position(position)
    .layer('NOTE')
    .maxViewScale(2)
    .backgroundColor('#2B231D')
    .backgroundOpacity(0.92)
    .fillColor('#F4EFE6')
    .build();
}

export async function dropItemCard(item: SrdItem) {
  if (!(await OBR.scene.isReady())) throw new Error('The GM needs to open a scene first.');
  if (!(await OBR.player.hasPermission('NOTE_CREATE'))) throw new Error("The GM hasn't given players permission to add notes.");
  await OBR.scene.items.addItems([buildItemCard(item, await viewCenter())]);
}
