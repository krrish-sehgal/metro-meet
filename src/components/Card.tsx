import type { ReactNode } from 'react';
import s from './Card.module.css';

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={[s.card, className ?? ''].join(' ')}>{children}</div>;
}
