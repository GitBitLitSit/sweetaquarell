// One place for the price: the pages show it, worker.js charges it.
// The first card in the cart costs PRICE, every further one NEXT: 1 = € 10, 2 = € 18, 3 = € 26.
export const PRICE = 10;
export const NEXT = 8;
export const total = n => (n > 0 ? PRICE + (n - 1) * NEXT : 0);
export const eur = n => `€ ${n}`;
