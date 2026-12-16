import type { ReactNode } from 'react';
import s from './DisplayPanel.module.css';

export function DisplayPanel({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <section className={[s.panel, className ?? ''].join(' ')} aria-label={label}>
      <div className={s.grid} aria-hidden="true" />
      <div className={s.content}>{children}</div>
    </section>
  );
}
