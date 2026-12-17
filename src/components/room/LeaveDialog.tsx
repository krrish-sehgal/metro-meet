'use client';

import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import r from './room.module.css';

export function LeaveDialog({
  open,
  title,
  onStay,
  onLeave,
}: {
  open: boolean;
  title: string;
  onStay(): void;
  onLeave(): void;
}) {
  return (
    <Sheet open={open} onClose={onStay} title={title}>
      <div className={r.reasons}>
        <Button onClick={onLeave}>Leave</Button>
        <Button variant="secondary" onClick={onStay}>
          Stay
        </Button>
      </div>
    </Sheet>
  );
}
