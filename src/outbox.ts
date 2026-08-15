export type OutboxItem = {
  id: string;
  at: string;
  body: string;
};

export type Outbox = {
  id: string;
  items: OutboxItem[];
};

const boxes = new Map<string, Outbox>();

export function mintOutbox(): Outbox {
  const box: Outbox = { id: crypto.randomUUID(), items: [] };
  boxes.set(box.id, box);
  return box;
}

export function getOutbox(id: string): Outbox | null {
  return boxes.get(id) ?? null;
}

export function post(id: string, body: string): OutboxItem {
  const box = boxes.get(id);
  if (!box) throw new Error(`unknown outbox: ${id}`);
  const item: OutboxItem = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    body,
  };
  box.items.push(item);
  return item;
}

export function readAfter(id: string, after: string | null): OutboxItem[] {
  const box = boxes.get(id);
  if (!box) throw new Error(`unknown outbox: ${id}`);
  if (!after) return [...box.items];
  const idx = box.items.findIndex((item) => item.id === after);
  if (idx === -1) return [...box.items];
  return box.items.slice(idx + 1);
}

export function resetOutboxes(): void {
  boxes.clear();
}
