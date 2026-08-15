const origin = process.env.TRICK_URL ?? 'https://me.coey.dev';
const token = process.env.TRICK_TOKEN;
const peer = process.env.PEER_OUTBOX;
const mine = process.env.MY_OUTBOX;
const after = process.env.AFTER || '';

if (!token || !peer || !mine) {
  console.error('need TRICK_TOKEN PEER_OUTBOX MY_OUTBOX');
  process.exit(2);
}

const headers = {
  authorization: `Bearer ${token}`,
  'content-type': 'application/json',
};

const url = after ? `${origin}/m/${peer}?after=${after}` : `${origin}/m/${peer}`;
const seen = await fetch(url, { headers });
if (!seen.ok) {
  console.error('read failed', seen.status, await seen.text());
  process.exit(1);
}
const env = (await seen.json()) as { messages: Array<{ id: string; at: string; body: string }> };
const fresh = env.messages;
if (fresh.length === 0) {
  console.log(JSON.stringify({ status: 'noop', reason: 'empty', after: after || null }));
  process.exit(0);
}

const output = {
  n: fresh.length,
  last: fresh[fresh.length - 1].body,
};
const receipt = crypto.randomUUID();
const write = await fetch(`${origin}/m/${mine}`, {
  method: 'POST',
  headers,
  body: JSON.stringify({
    id: receipt,
    body: JSON.stringify({ recipe: 'summarize', input: fresh.map((m) => m.id), output }),
  }),
});
if (!write.ok) {
  console.error('write failed', write.status, await write.text());
  process.exit(1);
}

console.log(
  JSON.stringify({
    status: 'ran',
    processed: fresh.length,
    cursor: fresh[fresh.length - 1].id,
    receipt,
    output,
  }),
);
