export interface Product {
  id: string;
  name: string;
  priceMinor: number;
  description?: string;
  badge?: string;
}

// Prices chosen so float arithmetic would expose drift (e.g. 49.10 * 3).
export const PRODUCTS: Product[] = [
  {
    id: 'widget-a',
    name: 'Synthetic Widget A',
    priceMinor: 19999,
    description: 'High-precision industrial synthetic component with calibrated sensors and titanium alloy core.',
    badge: 'Best Seller',
  },
  {
    id: 'cable-b',
    name: 'Synthetic Cable B',
    priceMinor: 4910,
    description: 'Reinforced ultra-low resistance braided connecting cable with gold-plated terminal connectors.',
    badge: 'Essential Accessory',
  },
];

export const priceOf = (id: string) => PRODUCTS.find((p) => p.id === id)!.priceMinor;
