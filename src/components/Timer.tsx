import { LedText } from './LedText';

export function Timer({ ms }: { ms: number }) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return (
    <span role="timer" aria-label={`${Math.floor(total / 60)} minutes ${total % 60} seconds left`}>
      <LedText size="lg">
        {mm}:{ss}
      </LedText>
    </span>
  );
}
