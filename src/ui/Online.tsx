import { Icon } from './icons';
import { AnswerGrid, AnswerTile } from './kit';
import { tileCols } from './answerFit';
import { shareOut } from '../engine/shareLinks';
import { G2Head } from './Flight';
import { useStudioFrame } from './GameCover';
import { GameDebrief } from './session/GameDebrief';
import { PlayerSafety, QuickMessages } from './Community';
import { effectivePrivacy } from '../engine/privacy';
import { BingoHost } from './BingoHost';
import { BingoCard } from './BingoCard';
import { bingoCalls, bingoCard, bingoPool, bingoResult, firstValidClaim, type BingoSet } from '../engine/bingo';
import type { LessonResult } from '../storage/progress';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cloudConfigured, signInWithGoogle, type CloudUser } from '../cloud/cloud';
import { isBingoKind, normaliseCode, ROOM_CODE_RE, RoomError, supabaseRooms, type BingoRoomKind, type RoomBackend, type RoomSnapshot } from '../cloud/rooms';
import { CHOIR_SEED, isChoirSeed, tournamentSet, type SetKind } from '../engine/tournament';
import { startTier, tierSeed, type DynName, type TierInfo } from '../engine/gameTiers';
import { TierChips } from './TierChips';
import { firstKind, forCourse } from '../engine/courseSocial';
import { displayNote, type PitchClass } from '../engine/pitch';
import { createRoom, RoomController, type RoomStanding } from '../game/roomController';
import { askTemplate, choiceLabel } from '../game/content';
import { realClock } from '../game/adapters';
import type { Strings } from '../i18n/strings';
import { namingFor, type Settings } from '../storage/progress';
import { withNote } from './bits';
import { params, piano, tts } from './services';
import { TimeBar } from './Tournament';
import { RoomQr } from './RoomQr';
import { BrowserPitchCapture } from '../speech/pitchCapture';
import { gradeTake, synthHold, VOCAL_LEVELS, DEFAULT_RANGE } from '../engine/vocal';
import type { SungFrame } from '../engine/sing';
import { SIMULATED } from './services';
import { factSeed, SILENT_TOPICS, type FactLevel, type FactTopic } from '../engine/theoryFacts';
import { FactPicker } from './TrueFalse';
import { intlTag } from '../i18n/translate';

/** Dev/E2E only: an in-page room server with bot opponents (never in production builds). */
const FAKE_ROOMS = import.meta.env.DEV && params.has('fakeRooms');
let fakeServer: import('../game/roomFake').FakeRoomServer | null = null;
async function fakeBackend(): Promise<RoomBackend> {
  const { FakeRoomServer } = await import('../game/roomFake');
  fakeServer ??= new FakeRoomServer();
  return fakeServer.client('me');
}

import { BINGO_HOST_KEY, PENDING_ONLINE_KEY } from './onlineKeys';
export { PENDING_ONLINE_KEY };

const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

function errorText(t: Strings, e: unknown) {
  const code = e instanceof RoomError ? e.code : 'other';
  return code === 'not-found' ? t.roomNotFound : code === 'started' ? t.roomStarted : code === 'full' ? t.roomFull : code === 'sign-in' ? t.signInToPlay : t.roomError;
}

/** Ear Bingo in a room (SPEC-SOCIAL §3.8, C4): the three sets, one round per call. */
const BINGO_ENTRIES: [BingoRoomKind, { en: string; he: string }][] = [
  ['bingo-chords', { en: 'Ear Bingo · chords', he: 'בינגו שמיעה · אקורדים' }],
  ['bingo-intervals', { en: 'Ear Bingo · intervals', he: 'בינגו שמיעה · מרווחים' }],
  ['bingo-progressions', { en: 'Ear Bingo · progressions', he: 'בינגו שמיעה · מהלכים' }],
];
const bingoSetOf = (k: BingoRoomKind): BingoSet => k.slice('bingo-'.length) as BingoSet;
/** The Class tab's "Start Ear Bingo" asks for a big-screen Bingo room once (sessionStorage). */
function takeBingoHost(): boolean {
  try {
    const v = sessionStorage.getItem(BINGO_HOST_KEY);
    sessionStorage.removeItem(BINGO_HOST_KEY);
    return v === '1';
  } catch {
    return false;
  }
}

export function OnlineScreen({ t, settings, user, initialCode, facts, onBack, onResult, tier: tierInfo }: { t: Strings; settings: Settings; user: CloudUser | null; initialCode: string; facts?: { topics: FactTopic[]; level: FactLevel } | null; onBack: () => void; /** Ear Bingo writes one Ear result row when a card ends. */ onResult?: (r: LessonResult) => void; /** The host's level tier (rides in the room seed). */ tier?: TierInfo }) {
  const [bingoAsked] = useState(takeBingoHost);
  const [tier, setTier] = useState<DynName>(() => (tierInfo ? startTier(tierInfo) : 'pp'));
  const [backend, setBackend] = useState<RoomBackend | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [nick, setNick] = useState(() => (user?.name ?? '').split(' ')[0].slice(0, 16));
  const [code, setCode] = useState(normaliseCode(initialCode));
  const kinds: [SetKind | 'choir', string][] = forCourse(facts ? 'ear' : (settings.activeCourse ?? 'ear'), [
    ['mixed', t.setMixed],
    ['degrees', t.skillNames.degrees],
    ['chords', t.skillNames.chords],
    ['intervals', t.skillNames.intervals],
    ['modes', t.skillNames.modes],
    ['wrong-notes', t.wrongNotesTitle],
    ['truefalse', t.trueFalse],
    ['echo', t.echoChain],
    ['beat', t.skillNames['rhythm-dictation']],
    ['vocal-hold', t.vocalHoldGame],
    ['choir', t.choirGame],
    ['jazz', settings.uiLang === 'he' ? 'הרמוניית ג׳אז' : 'Jazz harmony'],
  ]);
  const [kind, setKind] = useState<SetKind | 'choir' | BingoRoomKind>(bingoAsked ? 'bingo-chords' : facts ? 'truefalse' : firstKind(kinds));
  const [factTopics, setFactTopics] = useState<FactTopic[]>(facts?.topics ?? SILENT_TOPICS.filter((x) => x !== 'trio'));
  const [factLevel, setFactLevel] = useState<FactLevel>(facts?.level ?? 1);
  const [rounds, setRounds] = useState(10);
  const [bigScreen, setBigScreen] = useState(bingoAsked);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (FAKE_ROOMS) void fakeBackend().then(setBackend);
    else if (user) setBackend(supabaseRooms());
  }, [user]);

  if (roomId && backend) return <RoomGate t={t} settings={settings} backend={backend} roomId={roomId} onExit={onBack} onResult={onResult} />;

  const ready = FAKE_ROOMS || (cloudConfigured && user);
  const name = nick.trim() || t.you;
  const run = async (f: (b: RoomBackend) => Promise<string>) => {
    if (!backend) return;
    setBusy(true);
    setErr(null);
    try {
      void piano.unlock();
      setRoomId(await f(backend));
    } catch (e) {
      setErr(errorText(t, e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="panel-screen online" data-game="online" data-phase="setup">
      <G2Head title={t.online} backLabel={t.back} onBack={onBack} game="online" />
      <p className="field-hint gs-how">{t.onlineHint}</p>
      {!FAKE_ROOMS && !cloudConfigured ? (
        <p className="set-card">{t.onlineUnavailable}</p>
      ) : !ready ? (
        <section className="set-card online-signin">
          <p>{t.signInToPlay}</p>
          <button
            className="btn google"
            onClick={() => {
              try {
                sessionStorage.setItem(PENDING_ONLINE_KEY, code || '-');
              } catch {
                /* private mode */
              }
              void signInWithGoogle();
            }}
          >
            {t.signInGoogle}
          </button>
        </section>
      ) : (
        <>
          <label className="inline-field set-card">
            <small>{t.nickname}</small>
            <input value={nick} maxLength={16} onChange={(e) => setNick(e.target.value)} placeholder={t.you} />
          </label>
          <section className="set-card">
            <h2>{t.joinRoom}</h2>
            <div className="join-row">
              <input
                className="code-input"
                dir="ltr"
                value={code}
                aria-label={t.roomCode}
                placeholder="ABC234"
                autoCapitalize="characters"
                autoComplete="off"
                onChange={(e) => setCode(normaliseCode(e.target.value))}
              />
              <button className="btn primary" disabled={busy || !backend || !ROOM_CODE_RE.test(code)} onClick={() => run((b) => b.join(code, name))}>
                {t.join}
              </button>
            </div>
          </section>
          <section className="set-card">
            <h2>{t.createRoom}</h2>
            <fieldset className="seg-field">
              <legend>{t.questionsOn}</legend>
              <div className="seg" role="radiogroup" aria-label={t.questionsOn}>
                {kinds.map(([v, l]) => (
                  <button key={v} type="button" role="radio" aria-checked={kind === v} className={kind === v ? 'on' : ''} onClick={() => setKind(v)}>
                    {l}
                  </button>
                ))}
                {!FAKE_ROOMS &&
                  BINGO_ENTRIES.map(([v, l]) => (
                    <button key={v} type="button" role="radio" aria-checked={kind === v} className={kind === v ? 'on' : ''} onClick={() => setKind(v)} data-room-kind={v}>
                      {l[settings.uiLang]}
                    </button>
                  ))}
              </div>
            </fieldset>
            {kind === 'truefalse' && <FactPicker t={t} lang={settings.uiLang} topics={factTopics} onTopics={setFactTopics} level={factLevel} onLevel={setFactLevel} />}
            {tierInfo && kind !== 'truefalse' && kind !== 'choir' && kind !== 'vocal-hold' && !isBingoKind(kind) && <TierChips lang={settings.uiLang} info={tierInfo} value={tier} onChange={setTier} game="online" />}
            {!isBingoKind(kind) && <fieldset className="seg-field">
              <legend>{t.roundsLabel}</legend>
              <div className="seg" role="radiogroup" aria-label={t.roundsLabel}>
                {[5, 10, 15].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={rounds === n} className={rounds === n ? 'on' : ''} onClick={() => setRounds(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>}
            <label className="toggle-row">
              <input type="checkbox" checked={bigScreen} onChange={(e) => setBigScreen(e.target.checked)} />
              <span>
                {t.bigScreen}
                <small className="field-hint">{t.bigScreenHint}</small>
              </span>
            </label>
            <button
              className="k-take k-take-lg k-take-go k-block"
              disabled={busy || !backend}
              onClick={() =>
                run(async (b) => {
                  if (isBingoKind(kind)) {
                    // One round per call: the whole pool, in the seeded call order (§3.8).
                    const set = bingoSetOf(kind);
                    const seed = (Math.random() * 2 ** 31) >>> 0;
                    const r = await b.create(kind, bingoPool(set).length, seed, bingoCalls(set, seed), name, { hostScreen: bigScreen, windowMs: 3000 });
                    return r.id;
                  }
                  const r = kind === 'choir' ? await createRoom(b, 'vocal-hold', rounds, name, CHOIR_SEED + ((Math.random() * 2 ** 31) >>> 0), { hostScreen: bigScreen }) : await createRoom(b, kind, rounds, name, kind === 'truefalse' ? factSeed((Math.random() * 2 ** 32) >>> 0, factTopics, factLevel) : tierSeed((Math.random() * 2 ** 32) >>> 0, tier), { hostScreen: bigScreen });
                  if (FAKE_ROOMS && fakeServer) {
                    const room = fakeServer.rooms.get(r.id)!;
                    const items = tournamentSet(room.kind, room.rounds, room.seed);
                    fakeServer.addBots(r.code, ['Ada', 'Ravi'], {
                      choices: (i) => (room.kind === 'vocal-hold' ? ['v:72', 'v:88'] : room.kind === 'echo' ? [String(items[i].answer), '1-1-1'] : items[i].choices.map(String)),
                      delayMs: [400, 1600],
                    });
                  }
                  return r.id;
                })
              }
            >
              {t.create}
            </button>
          </section>
        </>
      )}
      {err && (
        <p className="form-error" role="alert">
          {err}
        </p>
      )}
    </main>
  );
}

function Arrow({ s }: { s: RoomStanding }) {
  if (s.prevRank === null || s.prevRank === s.rank) return <span className="move same" aria-hidden="true" />;
  return s.prevRank > s.rank ? <span className="move up">▲</span> : <span className="move down">▼</span>;
}

function Board({ t, standings, me, limit, lang }: { t: Strings; standings: RoomStanding[]; me: string; limit?: number; lang: 'he' | 'en' }) {
  const top = limit ? standings.slice(0, limit) : standings;
  const mine = standings.find((s) => s.userId === me);
  const rows = mine && !top.includes(mine) ? [...top, mine] : top;
  return (
    <ol className="board room-board">
      {rows.map((s) => (
        <li key={s.userId} className={`${s.userId === me ? 'me' : ''} ${s.rank === 1 ? 'win' : ''}`}>
          <span className="rank">{s.rank}</span>
          <Arrow s={s} />
          <span className="pname">
            {s.nickname}
          </span>
          <span className="pbest" dir="ltr">
            {s.points.toLocaleString(intlTag(lang))} <small>{t.points}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Reads the room once: Bingo rooms get their own screen (no question rounds), every other kind the round screen. */
function RoomGate({ t, settings, backend, roomId, onExit, onResult }: { t: Strings; settings: Settings; backend: RoomBackend; roomId: string; onExit: () => void; onResult?: (r: LessonResult) => void }) {
  const [kind, setKind] = useState<string | null>(null);
  const [fail, setFail] = useState(false);
  useEffect(() => {
    let live = true;
    void backend.state(roomId).then(
      (s) => live && setKind(s.kind),
      () => live && setFail(true),
    );
    return () => {
      live = false;
    };
  }, [backend, roomId]);
  if (fail) return <RoomScreen t={t} settings={settings} backend={backend} roomId={roomId} onExit={onExit} />;
  if (kind === null)
    return (
      <main className="panel-screen">
        <p className="field-hint">{t.connecting}</p>
      </main>
    );
  return isBingoKind(kind) ? <BingoRoom t={t} settings={settings} backend={backend} roomId={roomId} onExit={onExit} onResult={onResult} /> : <RoomScreen t={t} settings={settings} backend={backend} roomId={roomId} onExit={onExit} />;
}

const BX = {
  title: { en: 'Ear Bingo', he: 'בינגו שמיעה' },
  start: { en: 'Start', he: 'התחלה' },
  wait: { en: 'Waiting for the host to start.', he: 'ממתינים שהמנחה יתחיל.' },
  listen: { en: 'Listen to the big screen.', he: 'הקשיבו למסך הגדול.' },
  leave: { en: 'Leave', he: 'יציאה' },
};

/**
 * An Ear Bingo room (SPEC-SOCIAL §3.8): the host plays the calls (each call is one room round, advanced by
 * `room_close` + `room_start_round`); every player marks a card derived from (seed, their id); a claim goes through
 * `toneturn_bingo_claim`; every device finds the first valid claim from the seed and the claims, so the room agrees on
 * the winner. When the card ends (win, loss, over, or leaving after a call) the player's device writes one Ear row.
 */
function BingoRoom({ t, settings, backend, roomId, onExit, onResult }: { t: Strings; settings: Settings; backend: RoomBackend; roomId: string; onExit: () => void; onResult?: (r: LessonResult) => void }) {
  const lang = settings.uiLang;
  const [s, setS] = useState<RoomSnapshot | null>(null);
  const [marks, setMarks] = useState<number[]>([]);
  const [claimed, setClaimed] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const startedAt = useRef<number | null>(null);
  const wrote = useRef(false);
  const refresh = useRef(() => {});
  refresh.current = () =>
    void backend.state(roomId).then(
      (x) => setS(x),
      () => {},
    );
  useEffect(() => {
    refresh.current();
    const off = backend.subscribe(roomId, () => refresh.current());
    // claims do not touch the room row (no Realtime event): a light poll keeps them fresh
    const id = setInterval(() => refresh.current(), 3000);
    return () => {
      off();
      clearInterval(id);
    };
  }, [backend, roomId]);

  const kind = s && isBingoKind(s.kind) ? s.kind : null;
  const set = kind ? bingoSetOf(kind) : null;
  const allCalls = s && set ? bingoCalls(set, s.seed) : [];
  const called = s ? Math.max(0, Math.min(allCalls.length, s.round + 1)) : 0;
  const calls = allCalls.slice(0, called);
  const isHost = !!s && s.host === s.me;
  const spectator = !!s && !!s.players.find((p) => p.userId === s.me)?.spectator;
  const plays = !!s && !spectator;
  const card = s && set ? bingoCard(set, s.seed, s.me) : null;
  const winner = s && set ? firstValidClaim(set, s.seed, allCalls, (s.claims ?? []).map((c) => ({ user_id: c.userId, marks: c.marks, called: c.called }))) : null;
  const winnerName = winner ? (s?.players.find((p) => p.userId === winner)?.nickname ?? '') : null;
  const status: 'playing' | 'claimed' | 'won' | 'lost' | 'over' = winner ? (winner === s?.me ? 'won' : 'lost') : s?.state === 'over' ? 'over' : claimed ? 'claimed' : 'playing';
  if (called > 0 && startedAt.current === null) startedAt.current = Date.now();

  const writeResult = () => {
    if (wrote.current || !plays || !card || !s || startedAt.current === null) return;
    const row = bingoResult({ code: s.code }, card, calls, startedAt.current, marks);
    if (!row) return;
    wrote.current = true;
    onResult?.(row);
  };
  useEffect(() => {
    if (status === 'won' || status === 'lost' || status === 'over') writeResult();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
  const leave = () => {
    writeResult();
    onExit();
  };

  if (!s || !set || !card) {
    return (
      <main className="panel-screen">
        <p className="field-hint">{t.connecting}</p>
        <button className="btn ghost" onClick={onExit}>
          {t.leave}
        </button>
      </main>
    );
  }
  const call = async (next: number) => {
    setErr(null);
    try {
      if (called > 0) await backend.close(roomId, called - 1, true);
      await backend.startRound(roomId, next - 1);
    } catch {
      setErr(t.roomError);
    }
    refresh.current();
  };
  const link = `${location.origin}${location.pathname}#/online/${s.code}`;
  return (
    <main className="panel-screen online bingo-room" data-game="online" data-phase={s.state} data-bingo-room={s.kind}>
      <G2Head title={BX.title[lang]} backLabel={BX.leave[lang]} onBack={leave} game="online" />
      {s.state === 'lobby' && (
        <section className="set-card room-code-card">
          <small>{t.roomCode}</small>
          <b className="room-code" dir="ltr" data-code={s.code}>
            {s.code}
          </b>
          <RoomQr link={link} label={`${t.roomCode} ${s.code}`} size={s.hostScreen ? 260 : 180} />
          <p className="field-hint">
            {t.roomPlayers} <bdi dir="ltr">({s.players.filter((p) => !p.spectator).length})</bdi>
          </p>
        </section>
      )}
      {isHost ? (
        <BingoHost lang={lang} game={{ set, seed: s.seed, calls: allCalls }} called={called} onCall={(n) => void call(n)} winners={winnerName ? [winnerName] : []} onEnd={leave} />
      ) : s.state === 'lobby' ? (
        <p className="field-hint">{BX.wait[lang]}</p>
      ) : s.hostScreen ? (
        <p className="field-hint big-hint">{BX.listen[lang]}</p>
      ) : null}
      {plays && (
        <BingoCard
          lang={lang}
          card={card}
          called={calls}
          marks={marks}
          onMarksChange={setMarks}
          status={status}
          winner={winnerName}
          onClaim={(c) => {
            if (!backend.claim) return;
            setClaimed(true);
            void backend.claim(roomId, c.encoded.replace(/^bingo:/, '')).catch(() => {
              setClaimed(false);
              setErr(t.roomError);
            });
          }}
        />
      )}
      {err && (
        <p className="form-error" role="alert">
          {err}
        </p>
      )}
    </main>
  );
}

function RoomScreen({ t, settings, backend, roomId, onExit }: { t: Strings; settings: Settings; backend: RoomBackend; roomId: string; onExit: () => void }) {
  // Quick messages (preset phrases) and report / block, outside the answering screens (SPEC-SOCIAL §8).
  const canMessage = effectivePrivacy(settings.privacy, settings.birthYear).canMessage && !FAKE_ROOMS;
  const ref = useRef<RoomController | null>(null);
  ref.current ??= new RoomController(backend, roomId, { audio: piano, tts, clock: realClock });
  const c = ref.current;
  const v = useSyncExternalStore(c.subscribe, c.getView);
  const [shared, setShared] = useState(false);
  useEffect(() => {
    c.start();
    return () => c.dispose();
  }, [c]);

  const topRef = useRef<HTMLDivElement | null>(null);
  useStudioFrame(topRef);
  const lang = settings.uiLang;
  const nm = namingFor(settings.naming, lang);
  const s = v.snap;
  if (!s) {
    return (
      <main className="panel-screen">
        <p className="field-hint">{v.offline ? t.reconnecting : t.connecting}</p>
        <button className="btn ghost" onClick={onExit}>
          {t.leave}
        </button>
      </main>
    );
  }

  if (v.phase === 'lobby' || v.phase === 'connecting') {
    const link = `${location.origin}${location.pathname}#/online/${s.code}`;
    return (
      <main className="panel-screen room-lobby" data-game="online" data-phase="lobby">
        <G2Head title={t.online} backLabel={t.leave} onBack={onExit} game="online" />
        <section className="set-card room-code-card">
          <small>{t.roomCode}</small>
          <b className="room-code" dir="ltr" data-code={s.code}>
            {s.code}
          </b>
          <RoomQr link={link} label={`${t.roomCode} ${s.code}`} size={s.hostScreen ? 260 : 180} />
          <button
            className="btn primary"
            onClick={async () => {
              const text = fmt(t.inviteText, { c: s.code });
              if ((await shareOut(text, link)) !== 'cancelled') setShared(true);
            }}
          >
            {shared ? `✓ ${t.copied}` : t.invite}
          </button>
        </section>
        <section className="set-card">
          <h2>
            {t.roomPlayers} <small dir="ltr">({s.players.length})</small>
          </h2>
          <ul className="room-players">
            {s.players.map((p) => (
              <li key={p.userId} className={p.userId === s.me ? 'me' : ''}>
                {p.nickname}
                {p.userId === s.host && <small className="host-tag">{s.hostScreen ? t.bigScreen : t.hostTag}</small>}
                {p.userId !== s.me && !FAKE_ROOMS && <PlayerSafety lang={lang} user={{ id: p.userId, name: p.nickname }} />}
              </li>
            ))}
          </ul>
          <QuickMessages lang={lang} ctx="room" id={s.id} stage="before" canMessage={canMessage} compact />
        </section>
        {v.isHost ? (
          <>
            <button className="k-take k-take-lg k-take-go k-block" disabled={s.players.filter((p) => !p.spectator).length < (s.hostScreen ? 1 : 2)} onClick={() => void c.startGame()}>
              {t.startGame}
            </button>
            {s.players.filter((p) => !p.spectator).length < (s.hostScreen ? 1 : 2) && <p className="field-hint">{t.needTwo}</p>}
          </>
        ) : (
          <p className="field-hint">{t.waitingForHost}</p>
        )}
      </main>
    );
  }

  if (v.phase === 'over') {
    const top = v.standings.slice(0, 3);
    const me = v.standings.find((x) => x.userId === s.me);
    return (
      <GameDebrief
        key="over"
        lang={lang}
        title={t.online}
        heading={t.finalStandings}
        score={me?.points ?? 0}
        stats={me ? [{ label: lang === 'he' ? 'מקום' : 'Place', value: me.rank, key: 'rank' }] : []}
        backLabel={t.home}
        onBack={onExit}
        data={{ 'data-scoreboard': '1', 'data-room-over': '1' }}
        extra={
          <section className="sf-card sf-block">
        <div className="podium">
          {[top[1], top[0], top[2]].map((p, i) =>
            p ? (
              <div key={p.userId} className={`step s${p.rank}`} style={{ order: i }}>
                <b>{p.nickname}</b>
                <span dir="ltr">{p.points.toLocaleString(intlTag(lang))}</span>
                <i>{p.rank}</i>
              </div>
            ) : null,
          )}
        </div>
        <Board t={t} standings={v.standings} me={s.me} lang={lang} />
        <QuickMessages lang={lang} ctx="room" id={s.id} stage="after" canMessage={canMessage} compact />
          </section>
        }
      />
    );
  }

  const q = v.item!;
  const target = q.kind === 'degree' ? displayNote(q.target, nm, lang) : '';
  const reveal = v.phase === 'reveal';
  const mine = v.last?.answers.find((a) => a.userId === s.me);
  const players = s.players.filter((p) => !p.spectator);

  // Big screen (spec R): the host device shows the question, the time, the answer count and the board.
  if (s.hostScreen && v.isHost) {
    const key = v.last?.key;
    return (
      <main className={`tournament big-screen stage-${v.phase}`}>
        <div className="t-top">
          <button className="icon-btn" onClick={onExit} aria-label={t.leave}>
            <Icon k="close" />
          </button>
          <span className="room-code small" dir="ltr">
            {s.code}
          </span>
          <span className="t-round" dir="ltr">
            {v.round + 1}/{s.rounds}
          </span>
        </div>
        {v.phase === 'countdown' ? (
          <div className="t-countdown" key={v.countdown}>
            {v.countdown}
          </div>
        ) : (
          <h2 className="ask big">{withNote(askTemplate(q, lang, nm), target, 'key' in q ? displayNote(q.key as PitchClass, nm, lang) : '')}</h2>
        )}
        <TimeBar endsAt={v.phase === 'answering' ? v.windowEndsAt : null} />
        {!reveal && <p className="big-count">{fmt(t.answeredN, { n: s.answered, m: players.length })}</p>}
        {reveal && key !== undefined && s.kind !== 'vocal-hold' && (
          <p className="big-key">
            ✓ {s.kind === 'echo' ? key.split('-').join(' ') : choiceLabel(q, q.choices.find((ch) => String(ch) === key) ?? key, lang, nm).small || key}
          </p>
        )}
        {(reveal || v.phase === 'waiting') && <Board t={t} standings={v.standings} me={s.me} limit={8} lang={lang} />}
      </main>
    );
  }
  return (
    <main className={`tournament single online-play stage-${v.phase}`} data-game="online" data-phase="play">
      <section className="t-center">
        <div className="t-top" ref={topRef}>
          <button className="icon-btn" onClick={onExit} aria-label={t.leave}>
            <Icon k="close" />
          </button>
          <span className="t-answered" dir="auto">
            {!reveal && fmt(t.answeredN, { n: s.answered, m: s.players.length })}
          </span>
          <span className="t-round" dir="ltr">
            {v.round + 1}/{s.rounds}
          </span>
        </div>
        {v.offline && <p className="offline-chip">{t.reconnecting}</p>}
        {v.phase === 'countdown' ? (
          <div className="t-countdown" key={v.countdown}>
            {v.countdown}
          </div>
        ) : (
          <h2 className="ask">{withNote(askTemplate(q, lang, nm), target, 'key' in q ? displayNote(q.key as PitchClass, nm, lang) : '')}</h2>
        )}
        <TimeBar endsAt={v.phase === 'answering' ? v.windowEndsAt : null} />
      </section>
      {s.hostScreen && (v.phase === 'playing' || v.phase === 'countdown') && <p className="field-hint big-hint">{t.listenBigScreen}</p>}
      <section className="duel-half p0">
        {s.kind === 'echo' && q.kind === 'degree-seq' ? (
          <SeqInput t={t} disabled={v.phase !== 'answering'} onSubmit={(seq) => c.answer(seq)} />
        ) : s.kind === 'vocal-hold' && q.kind === 'sing' ? (
          isChoirSeed(s.seed) ? (
            <ChoirRound t={t} settings={settings} chord={q.stimulus[0]?.kind === 'chord' ? q.stimulus[0].midis : [q.targetMidi]} index={Math.max(0, players.findIndex((p) => p.userId === s.me))} disabled={v.phase !== 'answering'} onScore={(score) => c.answer(`v:${score}`)} />
          ) : (
          <VocalRound t={t} settings={settings} midi={q.targetMidi} disabled={v.phase !== 'answering'} onScore={(score) => c.answer(`v:${score}`)} />
          )
        ) : (
        <AnswerGrid cols={tileCols(q.choices.length)} className="game-ans">
          {q.choices.map((ch) => {
            const lb = choiceLabel(q, ch, lang, nm);
            const picked = reveal ? mine?.answer === String(ch) : v.myAnswer === ch;
            const verdict = reveal ? (String(ch) === v.last?.key ? 'right' : picked ? 'wrong' : null) : null;
            return (
              <AnswerTile
                key={String(ch)}
                state={verdict ?? (v.phase !== 'answering' ? 'dim' : 'idle')}
                className={!reveal && picked ? 'locked' : undefined}
                disabled={v.phase !== 'answering'}
                data-answer={String(ch)}
                sub={lb.small || undefined}
                onPointerDown={(e) => {
                  e.preventDefault();
                  c.answer(ch);
                }}
              >
                {lb.big}
              </AnswerTile>
            );
          })}
        </AnswerGrid>
        )}
        {v.phase === 'waiting' && <p className="half-result">{t.waitingOthers}</p>}
        {reveal && (
          <p className={`half-result ${mine?.correct ? 'good' : ''}`} dir="ltr">
            {mine?.correct ? `+${mine.points}` : mine?.answer == null ? t.timeUp : '0'}
            {mine?.correct && mine.timeMs !== null && ` · ${(mine.timeMs / 1000).toFixed(2)}s`}
          </p>
        )}
      </section>
      {reveal && <Board t={t} standings={v.standings} me={s.me} limit={5} lang={lang} />}
    </main>
  );
}

/** Echo Chain together: tap the degrees you heard in order, then send. */
function SeqInput({ t, disabled, onSubmit }: { t: Strings; disabled: boolean; onSubmit: (seq: string) => void }) {
  const [seq, setSeq] = useState<number[]>([]);
  useEffect(() => {
    if (disabled) setSeq([]);
  }, [disabled]);
  return (
    <div className="seq-input">
      <p className="seq-shown" dir="ltr" aria-live="polite">
        {seq.length ? seq.join(' – ') : '…'}
      </p>
      <AnswerGrid cols={2} className="game-ans">
        {[1, 2, 3, 5].map((d) => (
          <AnswerTile key={d} state={disabled ? 'dim' : 'idle'} disabled={disabled} data-answer={d} onPointerDown={(e) => (e.preventDefault(), setSeq((x) => [...x, d]))}>
            {d}
          </AnswerTile>
        ))}
      </AnswerGrid>
      <div className="seq-actions">
        <button className="btn ghost" disabled={disabled || !seq.length} onClick={() => setSeq((x) => x.slice(0, -1))} aria-label={t.backspace}>
          <Icon k="backspace" />
        </button>
        <button className="btn primary" disabled={disabled || !seq.length} data-send="1" onClick={() => onSubmit(seq.join('-'))}>
          ✓ {t.send}
        </button>
      </div>
    </div>
  );
}

/** Vocal hold together ("who holds steadiest"): sing the note; the score is measured on this device. */
/** The part a choir singer gets: chord note `index` (round-robin), moved to the octave nearest the middle of their range. */
export function choirPart(chord: number[], index: number, range: { low: number; high: number }): { midi: number; part: number } {
  const part = index % chord.length;
  const mid = (range.low + range.high) / 2;
  let m = chord[part];
  while (m - mid > 6) m -= 12;
  while (mid - m > 6) m += 12;
  return { midi: m, part };
}

/** Choir rooms (spec V.3): every phone gets a part of the chord; everyone sings at once; each part is scored on intonation. */
function ChoirRound({ t, settings, chord, index, disabled, onScore }: { t: Strings; settings: Settings; chord: number[]; index: number; disabled: boolean; onScore: (score: number) => void }) {
  const range = settings.voiceRange ?? DEFAULT_RANGE;
  const { midi, part } = choirPart(chord, index, range);
  const lang = settings.uiLang;
  const name = displayNote(spellPc(midi), namingFor(settings.naming, lang), lang);
  return (
    <div className="choir-round">
      <p className="choir-part">
        {fmt(t.choirYourPart, { part: t.choirParts[part] ?? String(part + 1), note: name })}
      </p>
      <button className="btn ghost" onClick={() => void piano.play([{ midi, start: 0, duration: 1.2, velocity: 0.7 }], 1.3, new AbortController().signal)}>
        <Icon k="speaker" /> {t.choirHearPart}
      </button>
      <button className="btn ghost" onClick={() => void piano.play(chord.map((m) => ({ midi: m, start: 0, duration: 1.6, velocity: 0.5 })), 1.7, new AbortController().signal)}>
        {t.choirHearChord}
      </button>
      <p className="field-hint">{t.choirHint}</p>
      <VocalRound t={t} settings={settings} midi={midi} disabled={disabled} onScore={onScore} />
    </div>
  );
}

function VocalRound({ t, settings, midi, disabled, onScore }: { t: Strings; settings: Settings; midi: number; disabled: boolean; onScore: (score: number) => void }) {
  const [state, setState] = useState<'idle' | 'singing' | 'done'>('idle');
  const [score, setScore] = useState<number | null>(null);
  useEffect(() => {
    if (disabled) setState('idle');
  }, [disabled]);
  const item = VOCAL_LEVELS[0].items[0];
  const sing = async () => {
    setState('singing');
    let frames: SungFrame[] = [];
    if (SIMULATED) {
      frames = synthHold(midi, { seconds: 3.3, jitter: 3 });
      await new Promise((r) => setTimeout(r, 600));
    } else {
      const ctl = new AbortController();
      const r = await new BrowserPitchCapture().sing({ signal: ctl.signal, maxMs: 6500, silenceMs: 5000, endSilenceMs: 700, hopMs: 20 });
      if (r.kind === 'frames') frames = r.frames;
    }
    const g = gradeTake({ ...item, seconds: 3 }, frames, settings.voiceRange ?? DEFAULT_RANGE, settings.vibratoStyle ?? 'pop');
    const s = g.unclear ? 0 : Math.round(g.score * 100);
    setScore(s);
    setState('done');
    onScore(s);
  };
  return (
    <div className="vocal-round">
      <p>{t.vocalHoldPrompt}</p>
      {state === 'done' ? (
        <p className="big-score small">{score}%</p>
      ) : (
        <button className="k-take k-take-lg k-take-go k-block" disabled={disabled || state === 'singing'} onClick={() => void sing()}>
          <Icon k="mic" /> {state === 'singing' ? '…' : t.vocalSing}
        </button>
      )}
    </div>
  );
}

const SHARP_NAMES: PitchClass[] = (['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const).map((n) => ({ letter: n[0] as PitchClass['letter'], acc: (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0) as PitchClass['acc'] }));
const spellPc = (midi: number): PitchClass => SHARP_NAMES[((Math.round(midi) % 12) + 12) % 12];
