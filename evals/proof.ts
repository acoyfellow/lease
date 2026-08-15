import {
  createLease,
  expireLease,
  getOutbox,
  hasRecipe,
  mintOutbox,
  poll,
  post,
  putRecipe,
  resetLeases,
  resetOutboxes,
  resetPantry,
} from '../src/index.ts';

const SUMMARIZE = `function summarize(items) { return { n: items.length, last: items[items.length - 1].body }; }`;

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(msg);
}

resetOutboxes();
resetLeases();
resetPantry();

putRecipe('summarize', SUMMARIZE);
const mine = mintOutbox();
const hers = mintOutbox();
assert(mine.id !== hers.id, 'two outboxes');

const lease = createLease({
  recipe: 'summarize',
  peerOutbox: hers.id,
  ownerOutbox: mine.id,
  ttlMs: 24 * 3600_000,
});
assert(lease.expiresAt > Date.now(), '24h lease');

post(hers.id, 'please review the spike');
const first = poll(lease.id);
assert(first.status === 'ran' && first.processed === 1, `poll-run ${JSON.stringify(first)}`);
assert(getOutbox(mine.id)?.items.length === 1, 'receipt on my outbox');

const second = poll(lease.id);
assert(second.status === 'noop' && second.reason === 'empty', `poll-noop ${JSON.stringify(second)}`);

expireLease(lease.id);
post(hers.id, 'another request after expiry');
const third = poll(lease.id);
assert(third.status === 'noop' && third.reason === 'expired', `expire ${JSON.stringify(third)}`);
assert(getOutbox(mine.id)?.items.length === 1, 'expired poll wrote nothing');

assert(hasRecipe('summarize'), 'recipe remains in pantry');

const stranger = poll(
  createLease({
    recipe: 'summarize',
    peerOutbox: crypto.randomUUID(),
    ownerOutbox: mine.id,
  }).id,
);
assert(stranger.status === 'denied' && stranger.reason === 'stranger url', 'stranger url fail closed');

let unnamed = false;
try {
  createLease({ recipe: '', peerOutbox: hers.id, ownerOutbox: mine.id });
} catch {
  unnamed = true;
}
assert(unnamed, 'unnamed recipe fail closed');

console.log(
  JSON.stringify(
    {
      ok: true,
      mine: mine.id,
      hers: hers.id,
      lease: lease.id,
      first,
      second,
      third,
      pantry: 'summarize',
    },
    null,
    2,
  ),
);
