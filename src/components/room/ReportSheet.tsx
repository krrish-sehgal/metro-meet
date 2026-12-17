'use client';

import { useState } from 'react';
import { Button } from '@/components/Button';
import { ChoiceGrid } from '@/components/ChoiceGrid';
import { Sheet } from '@/components/Sheet';
import { track } from '@/lib/analytics';
import { sendReport } from '@/lib/reports';
import r from './room.module.css';

const REASONS = [
  { id: 'uncomfortable', label: 'Made me uncomfortable' },
  { id: 'inappropriate', label: 'Said something inappropriate' },
  { id: 'spam', label: 'Fake or spam' },
  { id: 'other', label: 'Something else' },
];

function Body({ code, reportedVid, onClose }: { code: string; reportedVid: string; onClose(): void }) {
  const [reason, setReason] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className={r.reasons}>
        <p className={r.statusLine}>Thanks. We got your report.</p>
        <Button onClick={onClose}>Back to the game</Button>
      </div>
    );
  }
  return (
    <div className={r.reasons}>
      <p>Why are you reporting this person? We only keep the reason and the room code.</p>
      <ChoiceGrid options={REASONS} selected={reason} onPick={setReason} />
      <Button
        disabled={!reason || busy}
        onClick={async () => {
          if (!reason) return;
          setBusy(true);
          await sendReport({ reportedVid, roomCode: code, reason });
          track('report_sent', { room_id: code });
          setBusy(false);
          setSent(true);
        }}
      >
        Send report
      </Button>
      <Button variant="quiet" onClick={onClose}>
        Cancel
      </Button>
    </div>
  );
}

export function ReportSheet({
  open,
  onClose,
  code,
  reportedVid,
}: {
  open: boolean;
  onClose(): void;
  code: string;
  reportedVid?: string;
}) {
  return (
    <Sheet open={open && !!reportedVid} onClose={onClose} title="Report this person">
      {reportedVid && <Body code={code} reportedVid={reportedVid} onClose={onClose} />}
    </Sheet>
  );
}
