/** No 0/O, 1/I/L: easy to read off a screen and type. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 5;

export function makeCode(): string {
  const buf = new Uint32Array(CODE_LENGTH);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => CODE_ALPHABET[n % CODE_ALPHABET.length]).join('');
}

export function normalizeCode(raw: string): string | null {
  const c = raw.trim().toUpperCase();
  if (c.length !== CODE_LENGTH) return null;
  return [...c].every((ch) => CODE_ALPHABET.includes(ch)) ? c : null;
}
