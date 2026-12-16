import { LedText } from './LedText';
import s from './LedCount.module.css';

export function LedCount({ value, caption }: { value: number | string; caption: string }) {
  return (
    <div className={s.wrap}>
      <LedText size="lg">{value}</LedText>
      <span className={s.caption}>{caption}</span>
    </div>
  );
}
