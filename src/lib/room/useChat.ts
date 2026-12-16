'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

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

/** In-memory chat for the life of the room. Never stored, never tracked. */
export function useChat(src: Source, enabled: boolean, sheetOpen: boolean) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unread, setUnread] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const openRef = useRef(sheetOpen);
  openRef.current = sheetOpen;
  const seen = useRef(new Set<string>());

  const add = useCallback((m: ChatMessage) => {
    if (seen.current.has(m.id)) return;
    seen.current.add(m.id);
    setMessages((cur) => [...cur, m].slice(-KEEP));
  }, []);

  useEffect(() => {
    if (!enabled) return;
    return src.onChat((id, text) => {
      const clean = text.slice(0, CHAT_MAX_CHARS);
      if (!clean.trim()) return;
      add({ id, text: clean, mine: false });
      if (!openRef.current) {
        setUnread(true);
        setPreview(clean);
      }
    });
  }, [src, enabled, add]);

  useEffect(() => {
    if (sheetOpen) {
      setUnread(false);
      setPreview(null);
    }
  }, [sheetOpen]);

  useEffect(() => {
    if (!preview) return;
    const id = setTimeout(() => setPreview(null), 3500);
    return () => clearTimeout(id);
  }, [preview]);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim().slice(0, CHAT_MAX_CHARS);
      if (!text || !enabled) return;
      const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      add({ id, text, mine: true });
      src.sendChat(id, text);
    },
    [src, enabled, add],
  );

  return { messages, unread, preview, send, dismissPreview: () => setPreview(null) };
}
