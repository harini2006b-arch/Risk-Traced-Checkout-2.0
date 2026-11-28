/** All amounts are integer paise. Formatting happens only at the UI edge. */
export const formatINR = (paise: number): string =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
