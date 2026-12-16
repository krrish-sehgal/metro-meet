import Link from 'next/link';
import type { ReactNode } from 'react';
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
  const cls = [s.btn, s[variant], full ? s.full : ''].join(' ');
  if (href && !disabled) {
    return (
      <Link href={href} className={cls} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
