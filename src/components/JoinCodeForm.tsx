'use client';

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from './Button';
import { blip } from '@/lib/sound';
import s from './JoinCodeForm.module.css';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LEN = 5;

function clean(raw: string): string {
  return [...raw.toUpperCase()].filter((c) => ALPHABET.includes(c)).join('');
}

/** Accepts a bare code or a full invite link (…/r/CODE). */
function extract(raw: string): string {
  const m = raw.match(/\/r\/([A-Za-z0-9]+)/);
  return clean(m ? m[1] : raw).slice(0, LEN);
}

export function JoinCodeForm({ autoFocus }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [chars, setChars] = useState<string[]>(() => Array(LEN).fill(''));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const code = chars.join('');
  const complete = code.length === LEN;

  const focus = (i: number) => {
    const el = refs.current[Math.max(0, Math.min(LEN - 1, i))];
    el?.focus();
    el?.select();
  };

  const fill = (from: number, text: string) => {
    const next = [...chars];
    let i = from;
    for (const c of text) {
      if (i >= LEN) break;
      next[i++] = c;
    }
    setChars(next);
    focus(Math.min(i, LEN - 1));
  };

  const onChange = (i: number, value: string) => {
    let c = clean(value);
    if (!c) {
      const next = [...chars];
      next[i] = '';
      setChars(next);
      return;
    }
    if (c.length === 2 && chars[i]) c = c[0] === chars[i] ? c[1] : c[0];
    fill(i, c);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !chars[i] && i > 0) {
      e.preventDefault();
      const next = [...chars];
      next[i - 1] = '';
      setChars(next);
      focus(i - 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focus(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = extract(e.clipboardData.getData('text'));
    if (!text) return;
    const next = Array(LEN).fill('') as string[];
    [...text].forEach((c, k) => (next[k] = c));
    setChars(next);
    focus(Math.min(text.length, LEN - 1));
  };

  const submit = () => {
    if (!complete) return;
    blip('join');
    router.push(`/r/${code}`);
  };

  return (
    <form
      className={s.form}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className={s.boxes} role="group" aria-label="Room code, 5 characters">
        {chars.map((c, i) => (
          <input
            key={i}
            ref={(el) => void (refs.current[i] = el)}
            className={s.box}
            value={c}
            inputMode="text"
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            autoFocus={autoFocus && i === 0}
            aria-label={`Character ${i + 1} of ${LEN}`}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => onChange(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            onPaste={onPaste}
          />
        ))}
      </div>
      <Button type="submit" disabled={!complete}>
        Join
      </Button>
    </form>
  );
}
