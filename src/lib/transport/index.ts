import { getSupabase } from '@/lib/supabase';
import { LocalTransport } from './local';
import { SupabaseTransport } from './supabase';
import { TabTransport } from './tab';
import type { Transport } from './types';

export type { Status, Transport } from './types';
export { LocalTransport, SupabaseTransport, TabTransport };

/** True when rooms fall back to the same-browser demo transport. */
export function isDemoTransport(): boolean {
  return getSupabase() === null;
}

export function createTransport(code: string, mode: 'remote' | 'local'): Transport {
  if (mode === 'local') return new LocalTransport();
  const sb = getSupabase();
  return sb ? new SupabaseTransport(code, sb) : new TabTransport(code);
}
