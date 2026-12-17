'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { blip } from '@/lib/sound';
import s from './IconButton.module.css';

export interface IconButtonProps {
  label: string;
  onClick?(): void;
  href?: string;
  children: ReactNode;
}

export function IconButton({ label, onClick, href, children }: IconButtonProps) {
  const click = () => {
    blip('tap');
    onClick?.();
  };
  if (href) {
    return (
      <Link href={href} className={s.btn} aria-label={label} onClick={click}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={s.btn} aria-label={label} onClick={click}>
      {children}
    </button>
  );
}
