'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { blip } from '@/lib/sound';

export interface ChatMessage {
  id: string;
  text: string;
  mine: boolean;
}

export const CHAT_MAX_CHARS = 200;
const KEEP = 100;

interface Source {
  sendChat(id: string, text: string): void;
  onChat(cb: (id: string, text: string, fromVid: string) => void): () => void;
}

export interface Bubble {
  id: string;
  text: string;
  mine: boolean;
}

const BUBBLE_MS = 4000;
const MAX_BUBBLES = 2;

/** In-memory chat for the life of the room. Never stored, never tracked. */
export function useChat(src: Source, enabled: boolean, sheetOpen: boolean) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const openRef = useRef(sheetOpen);
  openRef.current = sheetOpen;
  const seen = useRef(new Set<string>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const set = timers.current;
    return () => set.forEach(clearTimeout);
  }, []);

  const flash = useCallback((b: Bubble) => {
    setBubbles((cur) => [...cur, b].slice(-MAX_BUBBLES));
    const id = setTimeout(() => {
      timers.current.delete(id);
      setBubbles((cur) => cur.filter((x) => x.id !== b.id));
    }, BUBBLE_MS);
    timers.current.add(id);
  }, []);

  const add = useCallback((m: ChatMessage) => {
    if (seen.current.has(m.id)) return false;
    seen.current.add(m.id);
    setMessages((cur) => [...cur, m].slice(-KEEP));
    return true;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    return src.onChat((id, text) => {
      const clean = text.slice(0, CHAT_MAX_CHARS);
      if (!clean.trim()) return;
      if (!add({ id, text: clean, mine: false })) return;
      if (!openRef.current) {
        setUnreadCount((n) => n + 1);
        blip('message');
        flash({ id, text: clean, mine: false });
      }
    });
  }, [src, enabled, add, flash]);

  useEffect(() => {
    if (sheetOpen) {
      setUnreadCount(0);
      setBubbles([]);
    }
  }, [sheetOpen]);

  /** `quick` flashes your own message as a short "You" bubble. */
  const send = useCallback(
    (raw: string, quick = false) => {
      const text = raw.trim().slice(0, CHAT_MAX_CHARS);
      if (!text || !enabled) return;
      const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      add({ id, text, mine: true });
      src.sendChat(id, text);
      if (quick) flash({ id, text, mine: true });
    },
    [src, enabled, add, flash],
  );

  return { messages, unreadCount, bubbles, send };
}
