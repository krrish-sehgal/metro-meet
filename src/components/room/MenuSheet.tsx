'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { Sheet } from '@/components/Sheet';
import { track } from '@/lib/analytics';
import { sendReport } from '@/lib/reports';
import { isSoundOn, setSoundOn } from '@/lib/sound';
import r from './room.module.css';

const REASONS = [
  { id: 'uncomfortable', label: 'Made me uncomfortable' },
  { id: 'inappropriate', label: 'Said something inappropriate' },
  { id: 'spam', label: 'Fake or spam' },
  { id: 'other', label: 'Something else' },
];

function Body({
  code,
  reportedVid,
  onLeave,
  onClose,
}: {
  code: string;
  reportedVid?: string;
  onLeave(): void;
  onClose(): void;
}) {
  const [step, setStep] = useState<'menu' | 'report' | 'sent'>('menu');
  const [reason, setReason] = useState<string | undefined>();
  const [sound, setSound] = useState(() => isSoundOn());
  const [busy, setBusy] = useState(false);

  if (step === 'sent') {
    return (
      <div className={r.reasons}>
        <p className={r.statusLine}>Thanks. We got your report.</p>
        <Button onClick={onClose}>Back to the game</Button>
      </div>
    );
  }

  if (step === 'report') {
    return (
      <div className={r.reasons}>
        <p>Why are you reporting this player? We only keep the reason and the room code.</p>
        <ChoiceGrid options={REASONS} selected={reason} onPick={setReason} />
        <Button
          disabled={!reason || busy}
          onClick={async () => {
            if (!reason || !reportedVid) return;
            setBusy(true);
            await sendReport({ reportedVid, roomCode: code, reason });
            track('report_sent', { room_id: code });
            setBusy(false);
            setStep('sent');
          }}
        >
          Send report
        </Button>
        <Button variant="quiet" onClick={() => setStep('menu')}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className={r.reasons}>
      <Button
        variant="secondary"
        onClick={() => {
          setSoundOn(!sound);
          setSound(!sound);
        }}
      >
        {sound ? 'Sound is on. Turn off' : 'Sound is off. Turn on'}
      </Button>
      {reportedVid && (
        <Button variant="secondary" onClick={() => setStep('report')}>
          Report this player
        </Button>
      )}
      <Button onClick={onLeave}>Leave</Button>
    </div>
  );
}

export function MenuSheet({
  open,
  onClose,
  code,
  reportedVid,
  onLeave,
}: {
  open: boolean;
  onClose(): void;
  code: string;
  reportedVid?: string;
  onLeave(): void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Menu">
      <Body code={code} reportedVid={reportedVid} onLeave={onLeave} onClose={onClose} />
    </Sheet>
  );
}
