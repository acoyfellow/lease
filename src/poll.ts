import { getLease, isLive, type Lease } from './lease.ts';
import { getOutbox, post, readAfter } from './outbox.ts';
import { getRecipe } from './pantry.ts';

export type PollResult =
  | { status: 'ran'; processed: number; receiptId: string }
  | { status: 'noop'; reason: 'empty' | 'expired' }
  | { status: 'denied'; reason: string };

function runRecipe(code: string, items: { id: string; at: string; body: string }[]): unknown {
  const fn = new Function('items', `${code}\n;return typeof summarize === 'function' ? summarize(items) : items.length;`);
  return fn(items.map((item) => ({ ...item })));
}

export function poll(leaseId: string, now = Date.now()): PollResult {
  const lease = getLease(leaseId);
  if (!lease) return { status: 'denied', reason: 'unknown lease' };
  if (!isLive(lease, now)) return { status: 'noop', reason: 'expired' };

  const recipe = getRecipe(lease.recipe);
  if (!recipe) return { status: 'denied', reason: 'unnamed recipe' };

  if (!getOutbox(lease.peerOutbox)) return { status: 'denied', reason: 'stranger url' };
  if (!getOutbox(lease.ownerOutbox)) return { status: 'denied', reason: 'missing owner outbox' };

  const fresh = readAfter(lease.peerOutbox, lease.cursor);
  if (fresh.length === 0) return { status: 'noop', reason: 'empty' };

  const output = runRecipe(recipe.code, fresh);
  const written = post(lease.ownerOutbox, JSON.stringify({ recipe: recipe.name, input: fresh.map((i) => i.id), output }));
  lease.cursor = fresh[fresh.length - 1].id;
  return { status: 'ran', processed: fresh.length, receiptId: written.id };
}

export function assertLease(lease: Lease): void {
  if (!lease.recipe) throw new Error('unnamed recipe');
  if (!lease.peerOutbox) throw new Error('stranger url');
}
