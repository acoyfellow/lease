import { describe, expect, test, beforeEach } from 'bun:test';
import {
  createLease,
  expireLease,
  MAX_TTL_MS,
  MIN_TTL_MS,
  mintOutbox,
  poll,
  post,
  putRecipe,
  resetLeases,
  resetOutboxes,
  resetPantry,
} from '../src/index.ts';

const SUMMARIZE = `function summarize(items) { return { n: items.length, last: items[items.length - 1].body }; }`;

beforeEach(() => {
  resetOutboxes();
  resetLeases();
  resetPantry();
});

describe('lease', () => {
  test('create fails without a recipe name', () => {
    const mine = mintOutbox();
    const hers = mintOutbox();
    expect(() => createLease({ recipe: '', peerOutbox: hers.id, ownerOutbox: mine.id })).toThrow('unnamed recipe');
  });

  test('create fails without a peer outbox', () => {
    const mine = mintOutbox();
    expect(() => createLease({ recipe: 'summarize', peerOutbox: '', ownerOutbox: mine.id })).toThrow('peer outbox required');
  });

  test('stranger url is denied', () => {
    putRecipe('summarize', SUMMARIZE);
    const mine = mintOutbox();
    const lease = createLease({
      recipe: 'summarize',
      peerOutbox: crypto.randomUUID(),
      ownerOutbox: mine.id,
    });
    expect(poll(lease.id)).toEqual({ status: 'denied', reason: 'stranger url' });
  });

  test('ttl can be 1s or 100 years', () => {
    const mine = mintOutbox();
    const hers = mintOutbox();
    const now = 1_000_000;
    const short = createLease({
      recipe: 'summarize',
      peerOutbox: hers.id,
      ownerOutbox: mine.id,
      ttlMs: MIN_TTL_MS,
      now,
    });
    const long = createLease({
      recipe: 'summarize',
      peerOutbox: hers.id,
      ownerOutbox: mine.id,
      ttlMs: MAX_TTL_MS,
      now,
    });
    expect(short.expiresAt - now).toBe(1_000);
    expect(long.expiresAt - now).toBe(MAX_TTL_MS);
  });

  test('ttl below 1s or above 100 years is rejected', () => {
    const mine = mintOutbox();
    const hers = mintOutbox();
    expect(() =>
      createLease({ recipe: 'summarize', peerOutbox: hers.id, ownerOutbox: mine.id, ttlMs: 999 }),
    ).toThrow('ttl must be between 1s and 100 years');
    expect(() =>
      createLease({
        recipe: 'summarize',
        peerOutbox: hers.id,
        ownerOutbox: mine.id,
        ttlMs: MAX_TTL_MS + 1,
      }),
    ).toThrow('ttl must be between 1s and 100 years');
  });

  test('unnamed pantry recipe is denied', () => {
    const mine = mintOutbox();
    const hers = mintOutbox();
    const lease = createLease({ recipe: 'missing', peerOutbox: hers.id, ownerOutbox: mine.id });
    expect(poll(lease.id)).toEqual({ status: 'denied', reason: 'unnamed recipe' });
  });
});
