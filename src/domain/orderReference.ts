export interface RefDeps { now: () => Date; entropy: () => number } // entropy: integer 0..1295
export const REFERENCE_PATTERN = /^ORD-\d{6}-\d{4}-[0-9A-Z]{2}$/;
/** Injectable so unit tests get exact values; the app injects real clock + crypto entropy. */
export function createReferenceGenerator({ now, entropy }: RefDeps) {
  let seq = 0;
  return () => {
    seq += 1;
    const day = now().toISOString().slice(2, 10).replace(/-/g, '');
    const tag = (entropy() % 1296).toString(36).toUpperCase().padStart(2, '0');
    return `ORD-${day}-${String(seq).padStart(4, '0')}-${tag}`;
  };
}
