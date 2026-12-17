'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BottomBar } from '@/components/BottomBar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { SoundToggle } from '@/components/SoundToggle';
import { gameById } from '@/games/registry';
import type { Seat } from '@/games/types';
import { track } from '@/lib/analytics';
import { useRoom } from '@/lib/room/useRoom';
import { useChat } from '@/lib/room/useChat';
import type { LineId } from '@/lib/lines';
import { getLine } from '@/lib/prefs';
import type { RoomAction } from '@/lib/room/types';
import { blip } from '@/lib/sound';
import { isDemoTransport } from '@/lib/transport';
import { ChatSheet } from './Chat';
import { ChatDock } from './ChatDock';
import { EndScreen } from './EndScreen';
import { LeaveDialog } from './LeaveDialog';
import { Picker } from './Picker';
import { PlayFrame } from './PlayFrame';
import { ReportSheet } from './ReportSheet';
import r from './room.module.css';

export interface RoomScreenProps {
  code: string;
  seat: Seat;
  mode: 'remote' | 'local';
  lineId?: LineId;
  /** Rendered under the end-screen summary (e.g. a meet-up question). */
  endExtra?: ReactNode;
  /** Host only: shown while waiting for the guest (the invite card). */
  lobby?: ReactNode;
  /** Defaults to going back to the home page. */
  onLeave?(): void;
}

export function RoomScreen({ code, seat, mode, lineId, endExtra, lobby, onLeave }: RoomScreenProps) {
  const router = useRouter();
  const { room, status, peers, peerVids, dispatch, goLocal, local, sendChat, onChat } = useRoom({ code, seat, mode });
  const [report, setReport] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const chatSrc = useMemo(() => ({ sendChat, onChat }), [sendChat, onChat]);
  const chat = useChat(chatSrc, !local, chatOpen);
  const openChat = () => {
    setChatOpen(true);
    track('chat_opened', { room_id: code });
  };
  const [lostLong, setLostLong] = useState(false);
  const [hostMissing, setHostMissing] = useState(false);

  const others = !local && peers > 0;
  const inGame = room.phase === 'playing';
  const needsConfirm = others || inGame;

  // Sounds: only on the event, never per render.
  const snd = useRef({ peers: 0, start: 0, phase: room.phase });
  useEffect(() => {
    if (peers > 0 && snd.current.peers === 0) blip('join');
    snd.current.peers = peers;
  }, [peers]);
  useEffect(() => {
    if (room.startCount > snd.current.start) blip('start');
    snd.current.start = room.startCount;
  }, [room.startCount]);
  useEffect(() => {
    if (snd.current.phase === 'playing' && room.phase === 'ended') blip(room.endReason === 'over' ? 'win' : 'reveal');
    snd.current.phase = room.phase;
  }, [room.phase, room.endReason]);

  const effSeat: Seat = local ? 'a' : seat;
  const canChoose = effSeat === 'a';
  const leave = () => (onLeave ? onLeave() : router.push('/'));
  const requestLeave = () => (needsConfirm ? setLeaveAsk(true) : leave());

  const lineRef = useRef<string>(lineId ?? 'none');
  const modeName = local ? 'one_phone' : lineId ? 'same_line' : 'side_by_side';
  const modeRef = useRef(modeName);
  modeRef.current = modeName;

  // Analytics. Only the host (or the one phone) reports game events so they are not counted twice.
  const sent = useRef({ created: false, joined: false, start: 0, phase: room.phase });
  useEffect(() => {
    if (!lineId) lineRef.current = getLine() ?? 'none';
    if (seat === 'a' && !sent.current.created) {
      sent.current.created = true;
      track('room_created', { mode: mode === 'local' ? 'one_phone' : lineId ? 'same_line' : 'side_by_side', line: lineRef.current });
    }
    if (seat === 'b' && mode === 'remote' && !sent.current.joined) {
      sent.current.joined = true;
      track('qr_joined', { room_id: code, line: lineRef.current });
    }
  }, [seat, mode, lineId, code]);

  useEffect(() => {
    if (seat !== 'a') return;
    if (room.startCount > sent.current.start && room.gameId && room.lengthMin) {
      sent.current.start = room.startCount;
      track('game_started', { game: room.gameId, length_min: room.lengthMin, mode: modeRef.current, room_id: code });
      if (room.startKind === 'again') track('play_again', { game: room.gameId, room_id: code });
    }
  }, [seat, room.startCount, room.startKind, room.gameId, room.lengthMin, code]);

  useEffect(() => {
    const prev = sent.current.phase;
    sent.current.phase = room.phase;
    if (seat === 'a' && prev === 'playing' && room.phase === 'ended' && room.gameId && room.lengthMin) {
      track('game_finished', {
        game: room.gameId,
        length_min: room.lengthMin,
        completed: room.endReason !== 'left',
        room_id: code,
      });
    }
  }, [seat, room.phase, room.gameId, room.lengthMin, room.endReason, code]);

  // Lost for more than 5 seconds: offer one-phone mode.
  useEffect(() => {
    if (local || status !== 'lost') {
      setLostLong(false);
      return;
    }
    const id = setTimeout(() => setLostLong(true), 5000);
    return () => clearTimeout(id);
  }, [status, local]);

  // Guest: no host after a few seconds.
  useEffect(() => {
    if (seat !== 'b' || room.phase !== 'lobby' || peers > 0) {
      setHostMissing(false);
      return;
    }
    const id = setTimeout(() => setHostMissing(true), 6000);
    return () => clearTimeout(id);
  }, [seat, room.phase, peers]);

  const fallBack = () => {
    track('fell_back_to_one_phone', { game: room.gameId ?? 'none', room_id: code });
    goLocal();
  };

  const gameDispatch = (action: unknown, as?: Seat) => dispatch({ type: 'game', action }, as);
  const roomDispatch = (a: RoomAction) => dispatch(a, 'a');

  const game = room.gameId ? gameById(room.gameId) : undefined;
  const title = room.phase === 'playing' && game ? game.name : 'Metro Meet';

  let body: ReactNode;
  if (room.phase === 'lobby') {
    body =
      seat === 'a' ? (
        (lobby ?? (
          <Card>
            <p className={r.statusLine}>Waiting for Player 2 to join.</p>
          </Card>
        ))
      ) : hostMissing ? (
        <>
          <Card className={r.centerCard}>
            <p className={r.statusLine}>Nobody is here yet</p>
            <p className={r.sub}>
              This room may be closed, or Player 1 left. Ask them to show a fresh code.
              {isDemoTransport() ? ' Demo links only work in the same browser.' : ''}
            </p>
          </Card>
          <BottomBar>
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <Button variant="quiet" onClick={leave}>
              Back to home
            </Button>
          </BottomBar>
        </>
      ) : (
        <Card>
          <p className={r.statusLine}>Joining the room</p>
          <p className={r.sub}>Hold on a moment.</p>
        </Card>
      );
  } else if (room.phase === 'picking') {
    body = <Picker room={room} canChoose={canChoose} dispatch={roomDispatch} />;
  } else if (room.phase === 'playing') {
    body = (
      <PlayFrame room={room} seat={effSeat} onePhone={local} dispatch={gameDispatch} roomDispatch={roomDispatch} />
    );
  } else {
    body = <EndScreen room={room} dispatch={roomDispatch} onDone={leave} extra={endExtra} />;
  }

  return (
    <Screen
      title={title}
      back={{ label: 'Leave', onClick: requestLeave }}
      right={
        <div className={r.headerActions}>
          {others && (
            <IconButton label="Report this person" onClick={() => setReport(true)}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 21V4" />
                <path d="M5 4h11l-2 4 2 4H5" />
              </svg>
            </IconButton>
          )}
          <SoundToggle />
        </div>
      }
    >
      {lostLong && (
        <Card className={r.lost}>
          <p className={r.statusLine}>Connection lost</p>
          <p className={r.sub}>You can keep playing on this phone and pass it back and forth.</p>
          <Button onClick={fallBack}>Continue on one phone</Button>
        </Card>
      )}
      {body}
      {others && <div className={r.spacer} aria-hidden="true" />}
      {others && (
        <>
          <ChatDock
            bubbles={chat.bubbles}
            unreadCount={chat.unreadCount}
            onQuick={(text) => chat.send(text, true)}
            onText={(text) => chat.send(text)}
            onOpenFull={openChat}
          />
          <ChatSheet
            open={chatOpen}
            onClose={() => setChatOpen(false)}
            messages={chat.messages}
            onSend={chat.send}
            onReport={
              peerVids[0]
                ? () => {
                    setChatOpen(false);
                    setReport(true);
                  }
                : undefined
            }
          />
        </>
      )}
      <ReportSheet open={report} onClose={() => setReport(false)} code={code} reportedVid={local ? undefined : peerVids[0]} />
      <LeaveDialog
        open={leaveAsk}
        title={inGame ? 'Leave the game?' : 'Leave this room?'}
        onStay={() => setLeaveAsk(false)}
        onLeave={() => {
          setLeaveAsk(false);
          leave();
        }}
      />
    </Screen>
  );
}
