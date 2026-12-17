'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import coordsData from '@/content/station-coords.json';
import type { LineId } from '@/lib/lines';

/**
 * Opt-in location -> station index. Coordinates never leave this module:
 * no logging, no analytics, no network. Only the station index is exposed.
 */

const COORDS = coordsData as unknown as Record<string, ([number, number] | null)[]>;
const LS_KEY = 'mm_geo';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLng = (lng2 - lng1) * r;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Index into the line's main `stations` array of the closest station within maxKm, else null. */
export function nearestStation(lineId: LineId, lat: number, lng: number, maxKm = 1.2): number | null {
  const arr = COORDS[lineId];
  if (!arr || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  let best: number | null = null;
  let bestD = Infinity;
  for (let i = 0; i < arr.length; i++) {
    const c = arr[i];
    if (!c) continue;
    const d = haversineKm(lat, lng, c[0], c[1]);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best !== null && bestD <= maxKm ? best : null;
}

export interface LineHit { lineId: LineId; station: number; km: number }

/**
 * Nearest station on every line within maxKm. Only stations within 300 m of the closest
 * one are kept, so an interchange returns each of its lines and nothing else. Sorted by distance.
 */
export function nearestAcrossLines(lat: number, lng: number, maxKm = 1.5): LineHit[] {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
  const hits: (LineHit & { c: [number, number] })[] = [];
  for (const [lineId, arr] of Object.entries(COORDS)) {
    let best = -1;
    let bestD = Infinity;
    arr.forEach((c, i) => {
      if (!c) return;
      const d = haversineKm(lat, lng, c[0], c[1]);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best >= 0 && bestD <= maxKm) hits.push({ lineId: lineId as LineId, station: best, km: bestD, c: arr[best]! });
  }
  hits.sort((a, b) => a.km - b.km);
  if (!hits.length) return [];
  const top = hits[0].c;
  return hits
    .filter((h) => haversineKm(top[0], top[1], h.c[0], h.c[1]) <= 0.3)
    .map(({ lineId, station, km }) => ({ lineId, station, km }));
}

export type LocateResult =
  | { ok: true; lat: number; lng: number }
  | { ok: false; reason: 'denied' | 'unavailable' | 'timeout' };

/** One-shot position lookup. Coordinates are returned to the caller only to be matched, never stored or sent. */
export function locateOnce(): Promise<LocateResult> {
  return new Promise((resolve) => {
    if (!hasGeo()) return resolve({ ok: false, reason: 'unavailable' });
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ ok: true, lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => resolve({ ok: false, reason: e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable' }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
    );
  });
}

export type AutoStationStatus = 'off' | 'asking' | 'on' | 'denied' | 'unavailable';

export interface AutoStation {
  supported: boolean;
  status: AutoStationStatus;
  station: number | null;
  enable(): void;
  disable(): void;
}

function hasGeo(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

function readFlag(): boolean {
  try { return localStorage.getItem(LS_KEY) === 'on'; } catch { return false; }
}
function writeFlag(on: boolean) {
  try { localStorage.setItem(LS_KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
}

export function useAutoStation(lineId: LineId | null): AutoStation {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<AutoStationStatus>('off');
  const [station, setStation] = useState<number | null>(null);
  const watchRef = useRef<number | null>(null);
  const lineRef = useRef<LineId | null>(lineId);
  const lastFix = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => { lineRef.current = lineId; }, [lineId]);

  const stop = useCallback(() => {
    if (watchRef.current !== null && hasGeo()) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
  }, []);

  const start = useCallback(() => {
    if (!hasGeo()) { setStatus('unavailable'); return; }
    stop();
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        lastFix.current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setStatus('on');
        const l = lineRef.current;
        if (!l) return;
        const idx = nearestStation(l, pos.coords.latitude, pos.coords.longitude);
        if (idx !== null) setStation(idx); // out of range: keep last known
      },
      (err) => {
        if (err.code === 1) { // PERMISSION_DENIED
          stop();
          writeFlag(false);
          setStatus('denied');
          setStation(null);
        } else {
          // timeout / position unavailable: tunnels are normal, keep last station
          setStatus('on');
        }
      },
      { enableHighAccuracy: false, maximumAge: 30000, timeout: 20000 },
    );
  }, [stop]);

  // re-evaluate the last fix when the line changes
  useEffect(() => {
    const f = lastFix.current;
    if (!f || !lineId) { setStation(null); return; }
    const idx = nearestStation(lineId, f.lat, f.lng);
    if (idx !== null) setStation(idx);
  }, [lineId]);

  useEffect(() => {
    const ok = hasGeo();
    setSupported(ok);
    if (!ok || !readFlag()) return;
    let cancelled = false;
    // only resume silently when permission is already granted; never prompt without a tap
    (async () => {
      try {
        const p = await navigator.permissions?.query({ name: 'geolocation' as PermissionName });
        if (cancelled || !p) return;
        if (p.state === 'granted') { setStatus('on'); start(); }
        else if (p.state === 'denied') { setStatus('denied'); writeFlag(false); }
      } catch { /* Permissions API missing: stay off until the user taps */ }
    })();
    return () => { cancelled = true; stop(); };
  }, [start, stop]);

  const enable = useCallback(() => {
    if (!hasGeo()) { setStatus('unavailable'); return; }
    writeFlag(true);
    setStatus('asking');
    start();
  }, [start]);

  const disable = useCallback(() => {
    stop();
    writeFlag(false);
    lastFix.current = null;
    setStatus('off');
    setStation(null);
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { supported, status, station, enable, disable };
}

