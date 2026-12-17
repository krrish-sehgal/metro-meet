'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { blip } from '@/lib/sound';
import s from './Button.module.css';

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'quiet';
  href?: string;
  onClick?(): void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  full?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  href,
  onClick,
  disabled,
  type = 'button',
  full = true,
  children,
}: ButtonProps) {
  const click = () => {
    blip('tap');
    onClick?.();
  };
  const cls = [s.btn, s[variant], full ? s.full : ''].join(' ');
  if (href && !disabled) {
    return (
      <Link href={href} className={cls} onClick={click}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} onClick={click} disabled={disabled}>
      {children}
    </button>
  );
}
