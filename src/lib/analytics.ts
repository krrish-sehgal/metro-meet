import posthog from 'posthog-js';
import { getVisitorId } from './visitor';

export type EventName =
  | 'site_opened'
  | 'line_picked'
  | 'room_created'
  | 'qr_joined'
  | 'game_started'
  | 'game_finished'
  | 'play_again'
  | 'fell_back_to_one_phone'
  | 'up_for_game_on'
  | 'same_line_paired'
  | 'meetup_answer'
  | 'meetup_confirmed'
  | 'report_sent'
  | 'chat_opened';

type Props = Record<string, string | number | boolean>;

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';
const QUEUE = 'mm_event_queue';
const MAX_QUEUE = 200;

let ready = false;

export function initAnalytics(): void {
  if (ready || typeof window === 'undefined' || !KEY) return;
  try {
    posthog.init(KEY, {
      api_host: HOST,
      bootstrap: { distinctID: getVisitorId() },
      autocapture: false,
      // Page views feed PostHog's built-in web analytics and active-user counts.
      // Autocapture stays off: clicked elements can contain text people typed in games.
      capture_pageview: 'history_change',
      capture_pageleave: true,
      disable_session_recording: true,
      disable_surveys: true,
      persistence: 'memory',
    });
    ready = true;
    window.addEventListener('online', flush);
    flush();
  } catch {
    /* analytics must never break the app */
  }
}

type Queued = { event: EventName; props?: Props; t: number };

function readQueue(): Queued[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE) || '[]') as Queued[];
  } catch {
    return [];
  }
}
function writeQueue(q: Queued[]) {
  try {
    localStorage.setItem(QUEUE, JSON.stringify(q.slice(-MAX_QUEUE)));
  } catch {
    /* storage full or blocked */
  }
}

function send(e: Queued) {
  posthog.capture(e.event, e.props ?? {}, { timestamp: new Date(e.t) });
}

function flush() {
  if (!ready || typeof navigator === 'undefined' || !navigator.onLine) return;
  const q = readQueue();
  if (!q.length) return;
  writeQueue([]);
  q.forEach(send);
}

export function track(event: EventName, props?: Props): void {
  if (typeof window === 'undefined' || !KEY) return;
  initAnalytics();
  const e: Queued = { event, props, t: Date.now() };
  if (ready && navigator.onLine) {
    try {
      send(e);
    } catch {
      writeQueue([...readQueue(), e]);
    }
  } else {
    writeQueue([...readQueue(), e]);
  }
}
