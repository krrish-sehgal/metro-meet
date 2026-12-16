'use client';

import { useEffect } from 'react';
import { initAnalytics } from '@/lib/analytics';
import { applyLineTheme, getLine } from '@/lib/prefs';

/** Runs once on load: themes the page with the saved line and starts analytics. */
export function Boot() {
  useEffect(() => {
    applyLineTheme(getLine());
    initAnalytics();
  }, []);
  return null;
}
