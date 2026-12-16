'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { DisplayPanel } from '@/components/DisplayPanel';
import { LedText } from '@/components/LedText';
import { LedTicker } from '@/components/LedTicker';
import openers from '@/content/openers.json';
import { isDemoTransport } from '@/lib/transport';
import s from './InviteCard.module.css';

export function InviteCard({ code }: { code: string }) {
  const [svg, setSvg] = useState('');
  const [demo, setDemo] = useState(false);
  const [lines, setLines] = useState<string[]>(() => openers.slice(0, 1));

  useEffect(() => {
    setDemo(isDemoTransport());
    // Shuffle once on the client so server and client markup match on first paint.
    setLines([...openers].sort(() => Math.random() - 0.5));
    let live = true;
    QRCode.toString(`${window.location.origin}/r/${code}`, {
      type: 'svg',
      margin: 0,
      errorCorrectionLevel: 'M',
      color: { dark: '#14181F', light: '#FFFFFF' },
    }).then((out) => {
      if (live) setSvg(out);
    });
    return () => {
      live = false;
    };
  }, [code]);

  return (
    <div className={s.wrap}>
      <DisplayPanel label="Invite">
        <LedText size="lg">Are you on Metro Meet?</LedText>
      </DisplayPanel>
      <div className={s.tile}>
        {svg ? (
          <div className={s.qr} role="img" aria-label={`QR code to join room ${code}`} dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <div className={s.qr} />
        )}
      </div>
      <p className={s.hint}>Scan with your phone camera to join. Or type the code:</p>
      <p className={s.code} aria-label={`Room code ${code.split('').join(' ')}`}>
        {code}
      </p>
      <DisplayPanel label="Opener lines">
        <LedTicker lines={lines} />
      </DisplayPanel>
      {demo && <p className={s.note}>Demo link: works in this browser only</p>}
    </div>
  );
}
