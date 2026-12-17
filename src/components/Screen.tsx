'use client';

import type { ReactNode } from 'react';
import { IconButton } from './IconButton';
import s from './Screen.module.css';

/**
 * Page wrapper. The element carries `data-frame`: it is the centred column that holds the app
 * (full width up to 719px, 560px from 720px, 1040px on `wide` screens from 1024px).
 * Fixed-position UI (e.g. a chat dock) should anchor to the frame instead of the monitor corner
 * with `right: var(--frame-right)`. That variable is defined in tokens.css as the gap between
 * the viewport's right edge and the frame's right edge for single-column screens.
 */
export interface ScreenProps {
  title?: string;
  tagline?: string;
  right?: ReactNode;
  back?: { label: string; href?: string; onClick?(): void };
  /** Allows the two-column layout at 1024px and up (Home only). */
  wide?: boolean;
  children: ReactNode;
}

export function Screen({ title, tagline, right, back, wide, children }: ScreenProps) {
  return (
    <main className={s.screen} data-frame data-wide={wide ? '' : undefined}>
      {(title || right || back) && (
        <header className={s.header}>
          {back && (
            <IconButton label={back.label} href={back.href} onClick={back.onClick}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5" />
                <path d="M11 6l-6 6 6 6" />
              </svg>
            </IconButton>
          )}
          {title ? (
            <div className={s.heading}>
              <h1 className={title.length > 14 ? `${s.title} ${s.titleLong}` : s.title}>{title}</h1>
              {tagline && <p className={s.tagline}>{tagline}</p>}
            </div>
          ) : (
            <span className={s.heading} />
          )}
          {right && <div className={s.right}>{right}</div>}
        </header>
      )}
      {children}
    </main>
  );
}
