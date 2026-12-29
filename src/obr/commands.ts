import OBR from '@owlbear-rodeo/sdk';
import { CHANNEL } from '../state';
import type { CardCommand, Command } from '../types/quartermaster';

export interface CommandMessage { id: string; command: Command | CardCommand }
export interface ReplyMessage { id: string; error?: string }

const waiting = new Map<string, (r: ReplyMessage) => void>();

/** Owlbear says who sent a message, so a player can't pass for the GM */
export async function sentByGM(connectionId: string) {
  const [me, role, others] = await Promise.all([OBR.player.getConnectionId(), OBR.player.getRole(), OBR.party.getPlayers()]);
  return connectionId === me ? role === 'GM' : others.some((p) => p.connectionId === connectionId && p.role === 'GM');
}

export function listenForReplies() {
  return OBR.broadcast.onMessage(CHANNEL.reply, async ({ data, connectionId }) => {
    const reply = data as ReplyMessage | undefined;
    // Everyone in the room sees the command's id, so another player could try to answer it
    if (reply && waiting.has(reply.id) && (await sentByGM(connectionId))) waiting.get(reply.id)?.(reply);
  });
}

/** Ask the GM's background page to apply a change. Rejects with a message fit for the user. */
export function send(command: Command | CardCommand): Promise<void> {
  const id = crypto.randomUUID();
  return new Promise<void>((resolve, reject) => {
    const finish = (error?: string) => {
      clearTimeout(timer);
      waiting.delete(id);
      if (error) reject(new Error(error));
      else resolve();
    };
    const timer = setTimeout(() => finish("No answer from the GM. They need to be in the room to run the shop."), 10_000);
    waiting.set(id, (r) => finish(r.error));
    OBR.broadcast.sendMessage(CHANNEL.command, { id, command } satisfies CommandMessage, { destination: 'ALL' })
      .catch(() => finish('That could not be sent. Try again.'));
  });
}

export const notifyError = (e: unknown) =>
  OBR.notification.show(e instanceof Error ? e.message : 'Something went wrong. Try again.', 'ERROR');
