import type { Cart } from './cart';
export interface Customer { name: string; email: string; address: string }
export type Errors = Partial<Record<'cart' | keyof Customer, string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateOrder(cart: Cart, c: Customer): Errors {
  const e: Errors = {};
  if (Object.keys(cart).length === 0) e.cart = 'Your cart is empty. Add at least one product.';
  if (!c.name.trim()) e.name = 'Full name is required.';
  if (!c.email.trim()) e.email = 'Email is required.';
  else if (!EMAIL.test(c.email.trim())) e.email = 'Enter a valid email address.';
  if (!c.address.trim()) e.address = 'Shipping address is required.';
  return e;
}
