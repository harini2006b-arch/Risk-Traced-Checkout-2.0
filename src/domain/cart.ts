import { priceOf } from './products';
export type Cart = Record<string, number>; // productId -> quantity
export const MIN_QTY = 1;
export const MAX_QTY = 99;
/** Returns an integer 1..99, or null for anything else (empty, 0, negative, decimal, text). */
export function parseQuantity(raw: string): number | null {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= MIN_QTY && n <= MAX_QTY ? n : null;
}
export const lineTotal = (id: string, qty: number) => priceOf(id) * qty;
export const orderTotal = (cart: Cart) =>
  Object.entries(cart).reduce((sum, [id, qty]) => sum + lineTotal(id, qty), 0);
