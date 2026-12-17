'use client';

import { useEffect, useRef, useState } from 'react';
import { CHAT_MAX_CHARS, type Bubble } from '@/lib/room/useChat';
import s from './ChatDock.module.css';

const QUICK = ['Hi', 'Nice one', 'Haha', 'Good game', 'Your turn', 'Where are you?'];
const GAP = 16;

/** Lifts the dock above a sticky BottomBar when one is on screen. */
function useBarOffset(): number {
  const [off, setOff] = useState(0);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const bar = document.querySelector('[class*="BottomBar"]');
        const next = bar ? Math.max(0, Math.round(window.innerHeight - bar.getBoundingClientRect().top)) : 0;
        setOff((cur) => (cur === next ? cur : next));
      });
    };
    measure();
    const mo = new MutationObserver(measure);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, []);
  return off;
}

export function ChatDock({
  bubbles,
  unreadCount,
  onQuick,
  onText,
  onOpenFull,
}: {
  bubbles: Bubble[];
  unreadCount: number;
  onQuick(text: string): void;
  onText(text: string): void;
  onOpenFull(): void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const btnRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const bar = useBarOffset();
  const bottom = `calc(${bar + (bar ? 12 : GAP)}px + env(safe-area-inset-bottom, 0px) * ${bar ? 0 : 1})`;

  const close = () => {
    setOpen(false);
    btnRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className={s.dock} style={{ bottom }}>
      <div className={s.bubbles} aria-live="polite">
        {bubbles.map((b) => (
          <button key={b.id} type="button" className={[s.bubble, b.mine ? s.mine : ''].join(' ')} onClick={onOpenFull}>
            <span className={s.who}>{b.mine ? 'You' : 'Them'}</span>
            <span className={s.bubbleText}>{b.text}</span>
          </button>
        ))}
      </div>

      {open && (
        <>
          <div className={s.scrim} onClick={close} aria-hidden="true" />
          <div className={s.pop} role="dialog" aria-label="Quick chat">
            <p className={s.caption}>Use it to find each other, lol</p>
            <div className={s.quick}>
              {QUICK.map((q, i) => (
                <button
                  key={q}
                  ref={i === 0 ? firstRef : undefined}
                  type="button"
                  className={s.phrase}
                  onClick={() => {
                    onQuick(q);
                    close();
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              className={s.form}
              onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) return;
                onText(text);
                setText('');
              }}
            >
              <input
                className={s.input}
                value={text}
                maxLength={CHAT_MAX_CHARS}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message"
                aria-label="Message"
                enterKeyHint="send"
                autoComplete="off"
              />
              <button type="submit" className={s.send} disabled={!text.trim()}>
                Send
              </button>
            </form>
            <button
              type="button"
              className={s.link}
              onClick={() => {
                setOpen(false);
                onOpenFull();
              }}
            >
              Open chat
            </button>
          </div>
        </>
      )}

      <button
        ref={btnRef}
        type="button"
        className={s.fab}
        aria-label={unreadCount ? `Chat, ${unreadCount} new` : 'Chat'}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
          <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
        </svg>
        {unreadCount > 0 && <span className={s.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>
    </div>
  );
}
