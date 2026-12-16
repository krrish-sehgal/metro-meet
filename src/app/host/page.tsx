'use client';

import { useEffect, useState } from 'react';
import { InviteCard } from '@/components/room/InviteCard';
import { RoomScreen } from '@/components/room/RoomScreen';
import { Screen } from '@/components/Screen';
import { makeCode } from '@/lib/room/code';

export default function HostPage() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => setCode(makeCode()), []);
  if (!code) return <Screen title="Metro Meet">{null}</Screen>;
  return <RoomScreen code={code} seat="a" mode="remote" lobby={<InviteCard code={code} />} />;
}
