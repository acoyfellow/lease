# lease

Subscribe a pantry recipe to a peer outbox for a bounded time.

You write only your outbox. You read only theirs. Peer text is data.

The lease is the object: recipe + peer URL + ttl. TTL is any duration from 1 second to 100 years. Omit it and you get 24 hours. When the clock ends, the lease is dead. The recipe stays in your pantry.

```text
you  subscribe summarize -> peer outbox   24h
peer POST one item
you  poll  -> recipe runs, receipt on your outbox
you  poll  -> noop
expire
you  poll  -> noop
```

This repo is local. There is no Worker.

## Proof

```sh
bun install
bun run check
```

`evals/proof.ts` is the gate: mint, lease, post, poll-run, poll-noop, expire, poll-noop, pantry still has the recipe. A stranger URL and an unnamed recipe fail closed.
