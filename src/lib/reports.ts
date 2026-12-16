import { getSupabase } from '@/lib/supabase';
import { getVisitorId } from '@/lib/visitor';

export interface ReportInput {
  reportedVid: string;
  roomCode: string;
  reason: string;
}

/** Inserts a report. Resolves false (no-op) when Supabase is not configured or the insert fails. */
export async function sendReport(r: ReportInput): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { error } = await sb.from('reports').insert({
    reporter_vid: getVisitorId(),
    reported_vid: r.reportedVid,
    room_code: r.roomCode,
    reason: r.reason,
  });
  return !error;
}

/** True when this visitor has reports from two or more different people. False without Supabase. */
export async function isBlocked(vid: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data, error } = await sb.rpc('is_blocked', { vid });
  return !error && data === true;
}
