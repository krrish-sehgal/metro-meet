'use client';

import { DisplayPanel } from './DisplayPanel';
import { LedText } from './LedText';
import { Button } from './Button';
import s from './PassPhone.module.css';

export function PassPhone({ to, onContinue }: { to: string; onContinue(): void }) {
  return (
    <div className={s.wrap}>
      <DisplayPanel label={`Pass the phone to ${to}`}>
        <div className={s.inner}>
          <LedText size="lg">Pass the phone to {to}</LedText>
        </div>
      </DisplayPanel>
      <Button onClick={onContinue}>I am {to}, show me</Button>
    </div>
  );
}
