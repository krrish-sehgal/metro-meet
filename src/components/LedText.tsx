import type { ReactNode } from 'react';
import s from './LedText.module.css';

export function LedText({ children, size = 'md' }: { children: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  return <span className={[s.led, s[size]].join(' ')}>{children}</span>;
}
