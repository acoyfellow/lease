export type Lease = {
  id: string;
  recipe: string;
  peerOutbox: string;
  ownerOutbox: string;
  expiresAt: number;
  cursor: string | null;
};

export const MIN_TTL_MS = 1_000;
export const MAX_TTL_MS = 100 * 365 * 24 * 3600_000;
export const DEFAULT_TTL_MS = 24 * 3600_000;

const leases = new Map<string, Lease>();

export function createLease(input: {
  recipe: string;
  peerOutbox: string;
  ownerOutbox: string;
  ttlMs?: number;
  now?: number;
}): Lease {
  if (!input.recipe) throw new Error('unnamed recipe');
  if (!input.peerOutbox) throw new Error('peer outbox required');
  const ttl = input.ttlMs ?? DEFAULT_TTL_MS;
  if (!Number.isFinite(ttl) || ttl < MIN_TTL_MS || ttl > MAX_TTL_MS) {
    throw new Error('ttl must be between 1s and 100 years');
  }
  const now = input.now ?? Date.now();
  const lease: Lease = {
    id: crypto.randomUUID(),
    recipe: input.recipe,
    peerOutbox: input.peerOutbox,
    ownerOutbox: input.ownerOutbox,
    expiresAt: now + ttl,
    cursor: null,
  };
  leases.set(lease.id, lease);
  return lease;
}

export function getLease(id: string): Lease | null {
  return leases.get(id) ?? null;
}

export function expireLease(id: string, now = Date.now()): void {
  const lease = leases.get(id);
  if (!lease) throw new Error(`unknown lease: ${id}`);
  lease.expiresAt = now - 1;
}

export function isLive(lease: Lease, now = Date.now()): boolean {
  return lease.expiresAt > now;
}

export function resetLeases(): void {
  leases.clear();
}
