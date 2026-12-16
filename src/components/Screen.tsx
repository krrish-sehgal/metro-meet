import type { ReactNode } from 'react';
import s from './Screen.module.css';

export function Screen({ title, right, children }: { title?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <main className={s.screen}>
      {(title || right) && (
        <header className={s.header}>
          {title ? <h1 className={title.length > 14 ? `${s.title} ${s.titleLong}` : s.title}>{title}</h1> : <span />}
          {right}
        </header>
      )}
      {children}
    </main>
  );
}
