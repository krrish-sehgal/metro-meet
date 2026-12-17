'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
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
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [host, setHost] = useState('metromeet.site');

  useEffect(() => {
    setDemo(isDemoTransport());
    setHost(window.location.host);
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

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(id);
  }, [copied]);

  const share = async () => {
    const url = `${window.location.origin}/r/${code}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Metro Meet', text: 'Play a quick game with me', url });
        return;
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className={s.wrap}>
      <DisplayPanel label="Invite">
        <LedText size="lg">Are you on Metro Meet?</LedText>
      </DisplayPanel>
      <div className={s.tile}>
        {svg ? (
          <div className={s.qr} role="img" aria-label="QR code to join this room" dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <div className={s.qr} />
        )}
      </div>
      <div className={s.actions}>
        <Button variant="quiet" full={false} onClick={() => setShowCode((v) => !v)}>
          {showCode ? 'Hide code' : 'Show code instead'}
        </Button>
        <Button variant="quiet" full={false} onClick={share}>
          Share link
        </Button>
      </div>
      <p className={s.copied} role="status">
        {copied ? 'Link copied' : ''}
      </p>
      {showCode && (
        <div className={s.codeBlock}>
          <p className={s.code} aria-label={`Room code ${code.split('').join(' ')}`}>
            {code}
          </p>
          <p className={s.hint}>They open {host}, tap Have a code, and type this.</p>
        </div>
      )}
      <DisplayPanel label="Opener lines">
        <LedTicker lines={lines} />
      </DisplayPanel>
      {demo && <p className={s.note}>Demo link: works in this browser only</p>}
    </div>
  );
}
