import type { ReactNode } from 'react';
import s from './Screen.module.css';

export function Screen({ title, tagline, right, children }: { title?: string; tagline?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <main className={s.screen}>
      {(title || right) && (
        <header className={s.header}>
          {title ? (
            <div className={s.heading}>
              <h1 className={title.length > 14 ? `${s.title} ${s.titleLong}` : s.title}>{title}</h1>
              {tagline && <p className={s.tagline}>{tagline}</p>}
            </div>
          ) : (
            <span />
          )}
          {right}
        </header>
      )}
      {children}
    </main>
  );
}
