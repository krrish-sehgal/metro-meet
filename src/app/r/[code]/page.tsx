'use client';

import { useParams } from 'next/navigation';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { RoomScreen } from '@/components/room/RoomScreen';
import { Screen } from '@/components/Screen';
import { normalizeCode } from '@/lib/room/code';

export default function JoinPage() {
  const params = useParams<{ code: string }>();
  const code = normalizeCode(String(params?.code ?? ''));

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
  return <RoomScreen code={code} seat="b" mode="remote" />;
}
