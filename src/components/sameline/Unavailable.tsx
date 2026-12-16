import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';

export function NoConnection() {
  return (
    <Screen title="Same line">
      <Card>
        <h2 style={{ fontSize: 'var(--fs-22)', margin: 0 }}>Needs a live connection</h2>
        <p style={{ color: 'var(--muted)', fontSize: 'var(--fs-15)' }}>
          This mode needs a live connection that isn&apos;t set up on this copy yet.
          You can still play next to someone or on one phone.
        </p>
      </Card>
      <BottomBar>
        <Button href="/host">Play with someone next to me</Button>
        <Button variant="secondary" href="/solo">Play on one phone</Button>
        <Button variant="quiet" href="/">Back home</Button>
      </BottomBar>
    </Screen>
  );
}

export function Blocked() {
  return (
    <Screen title="Same line">
      <Card>
        <h2 style={{ fontSize: 'var(--fs-22)', margin: 0 }}>Not available</h2>
        <p style={{ color: 'var(--muted)', fontSize: 'var(--fs-15)' }}>
          Same line mode is unavailable for this device. You can still play on one phone.
        </p>
      </Card>
      <BottomBar>
        <Button href="/solo">Play on one phone</Button>
        <Button variant="quiet" href="/">Back home</Button>
      </BottomBar>
    </Screen>
  );
}
