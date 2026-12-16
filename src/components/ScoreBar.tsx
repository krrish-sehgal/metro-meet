import s from './ScoreBar.module.css';

export function ScoreBar({
  a,
  b,
  labelA = 'Player 1',
  labelB = 'Player 2',
  target,
}: {
  a: number;
  b: number;
  labelA?: string;
  labelB?: string;
  target?: number;
}) {
  const max = target ?? Math.max(a, b, 1);
  const pct = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
  return (
    <div className={s.wrap} role="group" aria-label={`${labelA} ${a}, ${labelB} ${b}`}>
      <div className={s.row}>
        <span className={s.name}>{labelA}</span>
        <div className={s.track}>
          <div className={s.fill} style={{ width: pct(a) }} />
        </div>
        <span className={s.num}>{a}</span>
      </div>
      <div className={s.row}>
        <span className={s.name}>{labelB}</span>
        <div className={s.track}>
          <div className={s.fillB} style={{ width: pct(b) }} />
        </div>
        <span className={s.num}>{b}</span>
      </div>
    </div>
  );
}
