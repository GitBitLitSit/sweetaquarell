// The cart lives in localStorage, so it survives reloads and is shared by all tabs.
import { useEffect, useState } from 'react';

const KEY = 'sweetaquarell-cart';
const subs = new Set();
const read = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; }
};
const write = items => {
  try { localStorage.setItem(KEY, JSON.stringify(items.filter(i => i.qty > 0))); } catch { /* private mode: cart lasts for this page only */ }
  subs.forEach(f => f());
};
const same = (a, b) => a.card === b.card && a.color === b.color && a.lang === b.lang;

export const cart = {
  add: (item, qty) => {
    const items = read();
    const hit = items.find(i => same(i, item));
    if (hit) hit.qty += qty; else items.push({ ...item, qty });
    write(items);
  },
  setQty: (item, qty) => write(read().map(i => (same(i, item) ? { ...i, qty } : i))),
  keep: ok => write(read().filter(ok)),
  clear: () => write([]),
};

// Starts empty, like the prerendered HTML, and fills in after hydration.
export function useCart() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const update = () => setItems(read());
    const onStorage = e => e.key === KEY && update();
    update();
    subs.add(update);
    addEventListener('storage', onStorage);
    return () => { subs.delete(update); removeEventListener('storage', onStorage); };
  }, []);
  return items;
}
export const countOf = items => items.reduce((n, i) => n + i.qty, 0);
