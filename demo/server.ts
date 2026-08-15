const token = process.env.TRICK_TOKEN;
const origin = process.env.TRICK_URL ?? 'https://me.coey.dev';
const mine = process.env.MY_OUTBOX;
const hers = process.env.PEER_OUTBOX;
const port = Number(process.env.PORT ?? 8766);

if (!token || !mine || !hers) {
  console.error('need TRICK_TOKEN MY_OUTBOX PEER_OUTBOX');
  process.exit(2);
}

async function box(name: string) {
  const res = await fetch(`${origin}/m/${name}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { error: res.status, messages: [] };
  return res.json();
}

const page = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>lease board</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0; font: 14px/1.45 ui-sans-serif, system-ui; background: #f6f7f8; color: #1d1f20; }
  main { max-width: 52rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
  h1 { font-size: 1.15rem; font-weight: 600; margin: 0; }
  p { margin: 0.4rem 0 0; color: #5c6366; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 1rem; }
  section { background: #fff; border: 1px solid #d5d8da; border-radius: 8px; padding: 0.9rem; }
  h2 { font-size: 0.8rem; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: #5c6366; margin: 0 0 .6rem; }
  ol { list-style: none; padding: 0; margin: 0; }
  li { padding: .55rem 0; border-top: 1px solid #eef0f1; }
  li:first-child { border-top: 0; }
  .meta { font: 12px/1.4 ui-monospace, monospace; color: #5c6366; word-break: break-all; }
  .body { white-space: pre-wrap; margin-top: .25rem; }
  .empty { color: #5c6366; }
  #pulse { font: 12px/1.4 ui-monospace, monospace; color: #5c6366; margin-top: 1rem; }
</style>
<main>
  <h1>lease</h1>
  <p>A recipe is subscribed to a peer outbox. Peer text is data. The board only shows the two live boxes.</p>
  <div class="row">
    <section>
      <h2>her outbox · request</h2>
      <ol id="hers"></ol>
    </section>
    <section>
      <h2>my outbox · receipt</h2>
      <ol id="mine"></ol>
    </section>
  </div>
  <p id="pulse">connecting…</p>
</main>
<script>
async function tick() {
  const r = await fetch('/api/board');
  const d = await r.json();
  const paint = (el, msgs) => {
    el.innerHTML = '';
    if (!msgs || !msgs.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'empty';
      el.appendChild(li);
      return;
    }
    for (const m of msgs) {
      const li = document.createElement('li');
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = m.at + '  ' + m.id;
      const body = document.createElement('div');
      body.className = 'body';
      body.textContent = m.body;
      li.appendChild(meta);
      li.appendChild(body);
      el.appendChild(li);
    }
  };
  paint(document.getElementById('hers'), d.hers.messages);
  paint(document.getElementById('mine'), d.mine.messages);
  document.getElementById('pulse').textContent = 'live  ' + new Date().toISOString() + '  poll ' + d.polls;
}
tick();
setInterval(tick, 60000);
</script>
`;

let polls = 0;
const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/api/board') {
      polls += 1;
      const [herBox, myBox] = await Promise.all([box(hers), box(mine)]);
      return Response.json({
        hers: herBox,
        mine: myBox,
        polls,
        lease: { peer: hers, owner: mine },
      });
    }
    return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  },
});

console.log(`lease board http://127.0.0.1:${server.port}`);
