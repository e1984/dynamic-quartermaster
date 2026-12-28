import OBR from '@owlbear-rodeo/sdk';
import { CHANNEL } from '../state';
import type { CardCommand, Command } from '../types/quartermaster';

export interface CommandMessage { id: string; command: Command | CardCommand }
export interface ReplyMessage { id: string; error?: string }

const waiting = new Map<string, (r: ReplyMessage) => void>();

export function listenForReplies() {
  return OBR.broadcast.onMessage(CHANNEL.reply, ({ data }) => waiting.get((data as ReplyMessage).id)?.(data as ReplyMessage));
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
