/**
 * Runs in every client for as long as the room is open, even with the popover closed.
 * Exactly one GM client (the "keeper") applies commands, one at a time, so two
 * purchases can never overwrite each other.
 */
import OBR from '@owlbear-rodeo/sdk';
import { fetchItem } from './api/dnd5eClient';
import { nameFromKey } from './api/keys';
import { applyCard, dropOrphans, hasStrays, isCardCommand, matchParts } from './obr/cards';
import { sentByGM, type CommandMessage, type ReplyMessage } from './obr/commands';
import { syncStalls } from './obr/stall';
import { applyCommand, CHANNEL, LOOT_KEY, packLoot, packShop, readLoot, readShop, ROOM_LIMIT, SHOP_KEY, ShopError, STALL_KEY } from './state';

interface PurchaseNotice { connectionId: string; buyer: string; item: string }

async function roster() {
  const id = OBR.player.id;
  const [others, connectionId, role, name] = await Promise.all([
    OBR.party.getPlayers(), OBR.player.getConnectionId(), OBR.player.getRole(), OBR.player.getName(),
  ]);
  const everyone = [...others.map((p) => ({ id: p.id, connectionId: p.connectionId, role: p.role, name: p.name })), { id, connectionId, role, name }];
  const keeper = everyone.filter((p) => p.role === 'GM').map((p) => p.connectionId).sort()[0];
  return { everyone, isKeeper: keeper === connectionId };
}

async function handle({ id, command }: CommandMessage, connectionId: string) {
  // Ids are kept in the pack, so they have to be the kind `send` makes
  if (typeof id !== 'string' || !/^[\da-f-]{36}$/.test(id) || typeof command?.type !== 'string') return;
  const { everyone, isKeeper } = await roster();
  if (!isKeeper) return;
  const reply = (error?: string) =>
    OBR.broadcast.sendMessage(CHANNEL.reply, { id, error } satisfies ReplyMessage, { destination: 'ALL' });
  try {
    const sender = everyone.find((p) => p.connectionId === connectionId);
    if (!sender) throw new ShopError('You seem to have left the room. Try again.');

    if (isCardCommand(command)) {
      const metadata = await OBR.room.getMetadata();
      await applyCard(command, { shop: readShop(metadata), loot: readLoot(metadata) }, { id: sender.id, isGM: sender.role === 'GM' });
      return void (await reply());
    }

    let itemName = '';
    let baseCp: number | null = null;
    if (command.type === 'buy' && readShop(await OBR.room.getMetadata()).inventory.some((e) => e.key === command.key)) {
      const item = await fetchItem(command.key).catch(() => null);
      itemName = item?.name ?? nameFromKey(command.key);
      baseCp = item?.baseCp ?? null;
    }

    const metadata = await OBR.room.getMetadata();
    const before = { shop: readShop(metadata), loot: readLoot(metadata) };
    const after = applyCommand(before, command, { isGM: sender.role === 'GM', name: sender.name.slice(0, 60) }, id, baseCp);
    const update = { [SHOP_KEY]: packShop(after.shop), [LOOT_KEY]: packLoot(after.loot) };
    const size = new TextEncoder().encode(JSON.stringify({ ...metadata, ...update })).length;
    const shrinking = command.type === 'remove' || command.type.startsWith('loot-');
    if (size > ROOM_LIMIT && !shrinking) {
      throw new ShopError("The room's storage is full. The GM can export and clear the party's pack to make space.");
    }
    await OBR.room.setMetadata(update);
    await reply();
    if (command.type === 'buy') {
      const notice: PurchaseNotice = { connectionId, buyer: sender.name, item: itemName };
      await OBR.broadcast.sendMessage(CHANNEL.purchase, notice, { destination: 'ALL' });
    }
    if (command.type.startsWith('loot-')) await dropOrphans(new Set(after.loot.map((e) => e.id)));
    if (after.shop.isOpen !== before.shop.isOpen || after.shop.preset !== before.shop.preset || command.type === 'look') await syncStalls(after.shop);
  } catch (e) {
    if (!(e instanceof ShopError)) console.error('[Quartermaster]', e);
    await reply(e instanceof ShopError ? e.message : 'The shop could not save that. Try again.');
  }
}

OBR.onReady(async () => {
  let queue = Promise.resolve();
  OBR.broadcast.onMessage(CHANNEL.command, ({ data, connectionId }) => {
    queue = queue.then(() => handle(data as CommandMessage, connectionId)).catch((e) => console.error('[Quartermaster]', e));
  });

  const me = await OBR.player.getConnectionId();
  OBR.broadcast.onMessage(CHANNEL.purchase, async ({ data, connectionId: from }) => {
    if (!(await sentByGM(from))) return;
    const { connectionId, buyer, item } = data as PurchaseNotice;
    OBR.notification.show(connectionId === me ? `Added ${item} to the party's pack!` : `${buyer} bought ${item}`, 'SUCCESS');
  });

  await OBR.contextMenu.create({
    id: `${STALL_KEY}/browse`,
    icons: [
      {
        icon: `${import.meta.env.BASE_URL}toolbar.svg`,
        label: 'Browse shop',
        filter: { max: 1, every: [{ key: ['metadata', STALL_KEY], value: undefined, operator: '!=' }] },
      },
    ],
    onClick: () => void OBR.action.open(),
  });

  OBR.scene.items.onChange((items) => {
    if (!hasStrays(items)) return;
    void roster().then(({ isKeeper }) => (isKeeper ? matchParts(items) : undefined)).catch((e) => console.error('[Quartermaster]', e));
  });

  // Stalls already sitting in a scene the GM has just switched to
  const refresh = async (ready: boolean) => {
    if (ready && (await roster()).isKeeper) await syncStalls(readShop(await OBR.room.getMetadata()));
  };
  OBR.scene.onReadyChange((ready) => void refresh(ready));
  await refresh(await OBR.scene.isReady());
});
