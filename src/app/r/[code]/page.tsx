'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { RoomScreen } from '@/components/room/RoomScreen';
import { Screen } from '@/components/Screen';
import { isAdult, setAdult } from '@/lib/prefs';
import { normalizeCode } from '@/lib/room/code';

export default function JoinPage() {
  const params = useParams<{ code: string }>();
  const code = normalizeCode(String(params?.code ?? ''));
  const [adult, setAdultState] = useState<boolean | null>(null);
  useEffect(() => setAdultState(isAdult()), []);

  if (!code) {
    return (
      <Screen title="Metro Meet">
        <Card>
          <p>That code does not look right. Ask for the code or QR again.</p>
        </Card>
        <BottomBar>
          <Button href="/">Back to home</Button>
        </BottomBar>
      </Screen>
    );
  }
  if (adult === null) return <Screen title="Metro Meet">{null}</Screen>;
  if (!adult) {
    return (
      <Screen title="Join the game">
        <Card>
          <p>Someone nearby invited you to a quick game. You need to be 18 or older.</p>
          <p style={{ color: 'var(--muted)', marginTop: 'var(--sp-3)' }}>
            We use one cookie to remember this device. No name, no number.
          </p>
        </Card>
        <BottomBar>
          <Button
            onClick={() => {
              setAdult(true);
              setAdultState(true);
            }}
          >
            I am 18 or older
          </Button>
          <Button variant="quiet" href="/">
            No, take me home
          </Button>
        </BottomBar>
      </Screen>
    );
  }
  return <RoomScreen code={code} seat="b" mode="remote" />;
}
