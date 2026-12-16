/** Reads the server-set `mm_vid` cookie. Falls back to a localStorage id, then to an in-memory one. */
const COOKIE = 'mm_vid';
let memo: string | null = null;

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'v-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function getVisitorId(): string {
  if (memo) return memo;
  if (typeof document === 'undefined') return '';
  const m = document.cookie.match(new RegExp('(?:^|; )' + COOKIE + '=([^;]*)'));
  if (m) {
    memo = decodeURIComponent(m[1]);
    return memo;
  }
  try {
    let id = localStorage.getItem(COOKIE);
    if (!id) {
      id = uuid();
      localStorage.setItem(COOKIE, id);
    }
    memo = id;
    return id;
  } catch {
    memo = uuid();
    return memo;
  }
}
