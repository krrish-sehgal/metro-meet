'use client';

import { blip } from '@/lib/sound';
import s from './ChoiceGrid.module.css';

export interface ChoiceGridProps {
  options: { id: string; label: string; hint?: string }[];
  selected?: string;
  onPick(id: string): void;
  columns?: 1 | 2;
  disabled?: boolean;
}

export function ChoiceGrid({ options, selected, onPick, columns = 1, disabled }: ChoiceGridProps) {
  return (
    <div className={[s.grid, columns === 2 ? s.two : ''].join(' ')} role="group">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className={[s.opt, selected === o.id ? s.sel : ''].join(' ')}
          aria-pressed={selected === o.id}
          disabled={disabled}
          onClick={() => {
            blip('select');
            onPick(o.id);
          }}
        >
          <span className={s.label}>{o.label}</span>
          {o.hint && <span className={s.hint}>{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}
