'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LineLive } from '@/components/sameline/LineLive';
import { Blocked, NoConnection } from '@/components/sameline/Unavailable';
import { getLine as savedLine } from '@/lib/prefs';
import { getLine, applyLineTheme, type Line } from '@/lib/lines';
import { getSupabase } from '@/lib/supabase';
import { getVisitorId } from '@/lib/visitor';
import { isBlocked } from '@/lib/reports';

type View =
  | { kind: 'loading' }
  | { kind: 'offline' }
  | { kind: 'blocked' }
  | { kind: 'ok'; line: Line; vid: string };

export default function LinePage() {
  const router = useRouter();
  const [view, setView] = useState<View>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const line = getLine(savedLine());
    if (!line) { router.replace('/'); return; }
    applyLineTheme(line);
    if (!getSupabase()) { setView({ kind: 'offline' }); return; }
    const vid = getVisitorId();
    isBlocked(vid).then((blocked) => {
      if (cancelled) return;
      setView(blocked ? { kind: 'blocked' } : { kind: 'ok', line, vid });
    });
    return () => { cancelled = true; };
  }, [router]);

  if (view.kind === 'offline') return <NoConnection />;
  if (view.kind === 'blocked') return <Blocked />;
  if (view.kind === 'ok') return <LineLive line={view.line} vid={view.vid} />;
  return null;
}
