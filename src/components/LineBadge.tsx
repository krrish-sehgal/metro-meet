import type { Line } from '@/lib/lines';
import s from './LineBadge.module.css';

export function LineBadge({ line, size = 'md' }: { line: Line; size?: 'sm' | 'md' }) {
  return (
    <span
      className={[s.badge, s[size]].join(' ')}
      style={{ background: line.color, color: line.ink }}
    >
      {line.name}
    </span>
  );
}
