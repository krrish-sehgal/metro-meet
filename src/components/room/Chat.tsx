'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { CHAT_MAX_CHARS, type ChatMessage } from '@/lib/room/useChat';
import s from './Chat.module.css';

function Body({
  messages,
  onSend,
  onReport,
}: {
  messages: ChatMessage[];
  onSend(text: string): void;
  onReport?(): void;
}) {
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  const submit = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <div className={s.wrap}>
      <p className={s.note}>Use it to find each other, lol</p>
      <div className={s.list} aria-live="polite">
        {messages.length === 0 && <p className={s.empty}>No messages yet.</p>}
        {messages.map((m) => (
          <div key={m.id} className={[s.msg, m.mine ? s.mine : s.theirs].join(' ')}>
            <span className={s.who}>{m.mine ? 'You' : 'Them'}</span>
            <span className={s.text}>{m.text}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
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
        <Button type="submit" full={false} disabled={!text.trim()}>
          Send
        </Button>
      </form>
      {onReport && (
        <Button variant="quiet" onClick={onReport}>
          Report this person
        </Button>
      )}
    </div>
  );
}

export function ChatSheet(props: {
  open: boolean;
  onClose(): void;
  messages: ChatMessage[];
  onSend(text: string): void;
  onReport?(): void;
}) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title="Chat">
      <Body messages={props.messages} onSend={props.onSend} onReport={props.onReport} />
    </Sheet>
  );
}

export function ChatToast({ text, onOpen }: { text: string | null; onOpen(): void }) {
  if (!text) return null;
  return (
    <button type="button" className={s.toast} onClick={onOpen} role="status">
      <span className={s.who}>Them</span>
      <span className={s.toastText}>{text}</span>
    </button>
  );
}
