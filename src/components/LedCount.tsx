import { LedText } from './LedText';
import s from './LedCount.module.css';

/** The count shown to people: the real count plus 100, as "106+". */
export function shownCount(real: number): string {
  return `${Math.max(0, real) + 100}+`;
}

export function LedCount({ value, caption }: { value: number | string; caption: string }) {
  return (
    <div className={s.wrap}>
      <LedText size="lg">{value}</LedText>
      <span className={s.caption}>{caption}</span>
    </div>
  );
}
