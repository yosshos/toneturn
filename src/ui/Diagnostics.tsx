// Instruments & devices (SPEC-DESIGN-PASS §7.3, was Voice check): group Check holds one card per device (a Paper glyph,
// the name, a status dot with a word, one small action, and the technical details folded); the caller's My instruments
// group sits under it; a folded card For support holds the check log, the report, the guitar calibration log and the
// data recordings. Nothing technical shows until it is opened. It lives in Settings › Instruments & devices; the old
// #/diagnostics link opens that category.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { hzToMidi } from '../engine/pitch';
import type { AccessError } from '../game/adapters';
import { ERROR_TITLES, recoverySteps } from '../i18n/strings';
import { detectBrowser, gatherEnv, type EnvFacts } from '../speech/errors';
import { MicProbe, type ProbeReading } from '../speech/mic';
import { useNarratorStatus } from './TalkToggle';
import { getRecognitionCtor, WebSpeechTranscriber } from '../speech/webspeech';
import type { Settings } from '../storage/progress';
import { narrator, piano, recordings, tts } from './services';
import { previewText } from '../speech/voice/preview';
import { lastVoiceFailure } from '../speech/voice/files';
import { SoundCard } from './SoundQuality';
import { GT } from '../i18n/guitarText';
import { calibEnabled, calibJson, clearCalib, readCalib, setCalibEnabled } from '../engine/drills/guitarCalib';
import { APP_VERSION } from '../version';
import { captureStats, onCaptureState, type CaptureStats } from '../speech/practiceCapture';
import { LOCALES } from '../i18n/locales';
import { recognizerTag } from '../engine/speechLocale';
import { midi } from '../speech/midi';
import { voiceLog, voiceSummary, type VoiceLine } from '../speech/voiceLog';
import { heardLog } from '../engine/learnedVoice';
import { Button, GroupLabel, RowIcon } from './kit';
import { DeviceCard } from './DeviceCard';

/** Every language spoken answers can be recognised in (engine/speechLocale.ts). */
const REC_TAGS = LOCALES.map((l) => recognizerTag(l.code));

type Lang = 'he' | 'en';
type Status = 'idle' | 'running' | 'ok' | 'fail';
interface LogLine {
  t: number;
  msg: string;
}

const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export const DEV_TX = {
  en: { title: 'Instruments & devices', check: 'Check', mine: 'My instruments', tech: 'Technical details', support: 'For support: log, report, data recordings', mic: 'Microphone', micTest: 'Test, 8 s', micReady: 'Ready · hearing sound', micOpen: 'Open · no sound yet', micAllowed: 'Allowed', micBlocked: 'Blocked', micUntested: 'Not tested', midi: 'MIDI keyboard', midiNone: 'Not connected', midiOff: 'Not supported in this browser', midiHow: 'How to connect', midiSet: 'Settings', speech: 'Speech answers', speechOk: 'Available', speechNo: 'Not available in this browser', speechTest: 'Test', sayFive: 'Say “five”', heard: 'Heard', narr: 'Narrator', narrReady: 'English voice ready', narrRead: 'Lines are shown to read', narrLoad: 'Loads the first time it speaks', narrPlay: 'Play a line', copy: 'Copy report', log: 'Check log', voice: 'Narrator: the last lines', voiceNone: 'No lines yet', env: 'Environment', running: 'Listening…' },
  he: { title: 'כלים וציוד', check: 'בדיקה', mine: 'כלי הנגינה שלי', tech: 'פרטים טכניים', support: 'לתמיכה: יומן, דוח והקלטות נתונים', mic: 'מיקרופון', micTest: 'בדיקה, 8 שנ׳', micReady: 'מוכן · נשמע צליל', micOpen: 'פתוח · עוד לא נשמע צליל', micAllowed: 'מאושר', micBlocked: 'חסום', micUntested: 'לא נבדק', midi: 'מקלדת MIDI', midiNone: 'לא מחוברת', midiOff: 'לא נתמך בדפדפן הזה', midiHow: 'איך מחברים', midiSet: 'הגדרות', speech: 'זיהוי דיבור', speechOk: 'זמין', speechNo: 'לא זמין בדפדפן הזה', speechTest: 'בדיקה', sayFive: 'אמרו "חמש"', heard: 'נשמע', narr: 'קריינות', narrReady: 'הקול באנגלית מוכן', narrRead: 'השורות מוצגות לקריאה', narrLoad: 'נטען בפעם הראשונה שהוא מדבר', narrPlay: 'השמעת שורה', copy: 'העתקת דוח', log: 'יומן הבדיקה', voice: 'קריינות: השורות האחרונות', voiceNone: 'עוד אין שורות', env: 'סביבה', running: 'מקשיב…' },
} as const;

/** The device check (§7.3): Check cards, then `mine` (the caller's My instruments group), then the support card. */
export function DevicesPanel({ settings, mine }: { settings: Settings; mine?: ReactNode }) {
  const lang: Lang = settings.uiLang === 'he' ? 'he' : 'en';
  const T = DEV_TX[lang];
  const [env, setEnv] = useState<EnvFacts | null>(null);
  const kokoro = useNarratorStatus();
  const [local, setLocal] = useState<Record<string, string>>({});
  const [micStatus, setMicStatus] = useState<Status>('idle');
  const [micErr, setMicErr] = useState<AccessError | null>(null);
  const [reading, setReading] = useState<ProbeReading | null>(null);
  const [maxPeak, setMaxPeak] = useState(0);
  const [lastHz, setLastHz] = useState<number | null>(null);
  const [recStatus, setRecStatus] = useState<Status>('idle');
  const [recErr, setRecErr] = useState<AccessError | null>(null);
  const [recLang, setRecLang] = useState(recognizerTag(settings.inputLang));
  const [heard, setHeard] = useState<string[]>([]);
  const [log, setLog] = useState<LogLine[]>([]);
  const [devices, setDevices] = useState<string[]>(() => [...midi.devices]);
  const probe = useRef<MicProbe | null>(null);
  const t0 = useRef(performance.now());
  const b = detectBrowser();

  const add = (msg: string) => setLog((l) => [...l, { t: Math.round(performance.now() - t0.current), msg }]);

  useEffect(() => {
    void gatherEnv().then(setEnv);
    const off = midi.onState(() => setDevices([...midi.devices]));
    return () => {
      probe.current?.stop();
      off();
    };
  }, []);

  // Manual only: SpeechRecognition.available() crashed the renderer in headless Chromium (2026-11-04).
  const probeLocal = () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor?.available) return setLocal({ all: 'API not exposed' });
    add('SpeechRecognition.available({processLocally:true}) …');
    for (const l of REC_TAGS) {
      Ctor.available({ langs: [l], processLocally: true })
        .then((r) => {
          setLocal((m) => ({ ...m, [l]: r }));
          add(`on-device ${l}: ${r}`);
        })
        .catch((e) => setLocal((m) => ({ ...m, [l]: `error: ${e}` })));
    }
  };

  const testMic = async () => {
    probe.current?.stop();
    setMicStatus('running');
    setMicErr(null);
    setMaxPeak(0);
    add('getUserMedia({audio}) …');
    const p = new MicProbe();
    probe.current = p;
    const r = await p.start((rd) => {
      setReading(rd);
      setMaxPeak((m) => Math.max(m, rd.peak));
      if (rd.hz && rd.confidence > 0.85) setLastHz(rd.hz); // hold the last confident pitch
    });
    if (!r.ok) {
      setMicStatus('fail');
      setMicErr(r.error);
      add(`capture FAILED: ${r.error.code} (${r.error.raw})`);
    } else {
      add(`capture opened: "${p.trackLabel}" @ ${p.sampleRate} Hz`);
      setMicStatus('ok');
      setTimeout(() => {
        p.stop();
        add('capture released');
      }, 8000);
    }
    setEnv(await gatherEnv());
  };

  const testRec = async () => {
    probe.current?.stop();
    setRecStatus('running');
    setRecErr(null);
    setHeard([]);
    const stt = new WebSpeechTranscriber();
    if (!stt.isSupported()) {
      setRecErr({ stage: 'recognition', code: 'unsupported', raw: 'No SpeechRecognition constructor' });
      setRecStatus('fail');
      add('recognizer: unsupported');
      return;
    }
    add(`recognizer.start() lang=${recLang}`);
    const ac = new AbortController();
    const res = await stt.listen({
      lang: recLang,
      signal: ac.signal,
      onCapturing: () => add('recognizer: audiostart (capturing)'),
      onSpeech: () => add('recognizer: speechstart'),
      onInterim: (s) => setHeard([`… ${s}`]),
    });
    if (res.kind === 'result') {
      setHeard(res.alternatives);
      setRecStatus('ok');
      add(`recognizer: result ${JSON.stringify(res.alternatives)}`);
    } else if (res.kind === 'silence') {
      setRecStatus('fail');
      add('recognizer: no speech (silence), started OK, nothing heard');
      setRecErr({ stage: 'recognition', code: 'unknown', raw: 'no-speech (silence), the recognizer started fine' });
    } else if (res.kind === 'error') {
      setRecStatus('fail');
      setRecErr(res.error);
      add(`recognizer FAILED: ${res.error.code} (${res.error.raw})`);
    } else add('recognizer: aborted');
    setEnv(await gatherEnv());
  };

  const testVoice = (l: Lang) => {
    tts.unlock();
    const k = narrator.state;
    add(`tts ${l}: ${l === 'he' ? 'Hebrew is read (no voice)' : `Kokoro ${k.state}${k.state === 'downloading' ? ` ${k.pct}%` : ''}${k.rtf ? ` · RTF ${k.rtf.toFixed(2)}` : ''}${k.device ? ` · ${k.device}` : ''}`}`);
    if (l === 'en') void piano.unlock().catch(() => {});
    tts.force = true;
    // English: the Settings preview line, which is pre-recorded; this checks the recordings an Android phone plays.
    const line = l === 'he' ? 'סי במול הוא דרגה חמש במי במול מז׳ור' : previewText('letter');
    const started = performance.now();
    const done = tts.speak(line, l, new AbortController().signal);
    tts.force = false;
    if (l === 'en')
      void done.finally(() =>
        add(`recordings: ${recordings.loaded ? 'list loaded' : 'list NOT loaded'} · ${recordings.has(line) ? 'line recorded' : 'line not recorded'} · audio ${piano.context?.state ?? 'none'} · ${Math.round(performance.now() - started)} ms${lastVoiceFailure ? ` · last failure: ${lastVoiceFailure}` : ''}`),
      );
  };

  const report = () =>
    JSON.stringify(
      {
        when: new Date().toISOString(),
        app: APP_VERSION,
        origin: location.origin,
        browser: b,
        userAgent: navigator.userAgent,
        env,
        midi: { supported: midi.supported, enabled: midi.enabled, devices },
        capture: { status: micStatus, error: micErr, maxPeak: Number(maxPeak.toFixed(3)) },
        recognition: { status: recStatus, lang: recLang, error: recErr, heard, localProcessing: local, lastAnswers: heardLog() },
        narrator: kokoro,
        voice: { ...voiceSummary(), lines: voiceLog().slice(-40) },
        log,
      },
      null,
      2,
    );

  const pitch = lastHz ? `${NOTE[Math.round(hzToMidi(lastHz)) % 12]} · ${lastHz.toFixed(1)} Hz` : '—';
  const hearing = maxPeak >= 0.02;
  const micOk = micStatus === 'ok' ? hearing : micStatus === 'idle' && env?.micPermission === 'granted';
  const micWord = micStatus === 'running' ? T.running : micStatus === 'ok' ? (hearing ? T.micReady : T.micOpen) : micStatus === 'fail' && micErr ? ERROR_TITLES[lang][micErr.code] : env?.micPermission === 'granted' ? T.micAllowed : env?.micPermission === 'denied' ? T.micBlocked : T.micUntested;
  const recCtor = !!getRecognitionCtor();
  const narrWord = recordings.loaded || kokoro.state === 'ready' ? T.narrReady : kokoro.state === 'unavailable' ? T.narrRead : kokoro.state === 'downloading' ? `${kokoro.pct}%` : T.narrLoad;

  return (
    <div className="dv-panel" data-devices="1">
      <GroupLabel>{T.check}</GroupLabel>
      <DeviceCard
        id="mic"
        icon="mic"
        lang={lang}
        name={T.mic}
        ok={!!micOk}
        status={micWord}
        action={
          <Button size="sm" variant="tonal" onClick={testMic} disabled={micStatus === 'running'} data-test-mic="1">
            {T.micTest}
          </Button>
        }
        tech={
          <dl className="facts">
            <dt>mic permission</dt>
            <dd>{env?.micPermission ?? 'unknown'}</dd>
            <dt>secure context</dt>
            <dd>{String(env?.secure)}</dd>
            <dt>embedded (iframe)</dt>
            <dd>{String(env?.embedded)}</dd>
            <dt>policy allows mic</dt>
            <dd>{String(env?.policyAllowsMic ?? 'unknown')}</dd>
            <dt>peak</dt>
            <dd>{maxPeak.toFixed(3)}</dd>
            <dt>pitch</dt>
            <dd>{pitch}</dd>
          </dl>
        }
      >
        {micStatus === 'ok' && (
          <div className="meter-wrap">
            <div className="meter" aria-label="input volume">
              <span style={{ width: `${Math.min(100, (reading?.rms ?? 0) * 400)}%` }} />
            </div>
            <p className="k-note">
              {hearing ? T.micReady : T.micOpen} · <bdi dir="ltr">{pitch}</bdi>
            </p>
          </div>
        )}
        {micErr && <ErrorBox e={micErr} lang={lang} browser={b.browser} />}
      </DeviceCard>

      <DeviceCard
        id="midi"
        icon="keyboard"
        lang={lang}
        name={T.midi}
        ok={devices.length > 0}
        status={devices.length ? <>{lang === 'he' ? 'מחוברת: ' : 'Connected: '}<bdi>{devices[0]}</bdi></> : midi.supported ? T.midiNone : T.midiOff}
        action={
          <Button size="sm" variant="tonal" onClick={() => (location.hash = '#/settings/midi')} data-midi-how="1">
            {devices.length ? T.midiSet : T.midiHow}
          </Button>
        }
        tech={
          <dl className="facts">
            <dt>Web MIDI</dt>
            <dd>{midi.supported ? 'available' : 'missing'}</dd>
            <dt>access</dt>
            <dd>{midi.enabled ? 'granted' : 'not asked'}</dd>
            <dt>inputs</dt>
            <dd>{devices.join(', ') || '—'}</dd>
          </dl>
        }
      />

      <SoundCard lang={lang} sinkId={settings.audioOutput} onLog={add} />

      <DeviceCard
        id="speech"
        icon="speech"
        lang={lang}
        name={T.speech}
        ok={recCtor && recStatus !== 'fail'}
        status={recStatus === 'running' ? T.running : recStatus === 'fail' && recErr ? ERROR_TITLES[lang][recErr.code] : recCtor ? T.speechOk : T.speechNo}
        action={
          recCtor ? (
            <Button size="sm" variant="tonal" onClick={testRec} disabled={recStatus === 'running'} data-test-speech="1">
              {T.speechTest}
            </Button>
          ) : undefined
        }
        tech={
          <>
            <dl className="facts">
              <dt>SpeechRecognition</dt>
              <dd>{recCtor ? 'available' : 'missing'}</dd>
              <dt>on-device</dt>
              <dd>
                {Object.keys(local).length ? (
                  Object.entries(local).map(([k, v]) => `${k}: ${v}`).join(' · ')
                ) : getRecognitionCtor()?.available ? (
                  <Button size="sm" variant="ghost" onClick={probeLocal}>
                    Check
                  </Button>
                ) : (
                  'API not exposed'
                )}
              </dd>
            </dl>
            <label className="dv-select">
              <span>language</span>
              <select value={recLang} onChange={(e) => setRecLang(e.target.value)} aria-label="language">
                {REC_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
          </>
        }
      >
        {recStatus === 'running' && <p className="k-note">{T.sayFive}</p>}
        {heard.length > 0 && (
          <p className="k-note" dir="auto">
            {T.heard}: {heard.slice(0, 3).join(' · ')}
          </p>
        )}
        {recErr && <ErrorBox e={recErr} lang={lang} browser={b.browser} />}
      </DeviceCard>

      <DeviceCard
        id="narrator"
        icon="narrator"
        lang={lang}
        name={T.narr}
        ok={recordings.loaded || kokoro.state === 'ready'}
        status={narrWord}
        action={
          <Button size="sm" variant="tonal" onClick={() => testVoice('en')} data-test-narrator="1">
            {T.narrPlay}
          </Button>
        }
      />

      {mine}

      <details className="k-card dv-support" data-support="1">
        <summary>
          <RowIcon k="support" />
          <b>{T.support}</b>
        </summary>
        <div className="dv-support-b">
          <h4>{T.env}</h4>
          <dl className="facts" dir="ltr">
            <dt>app</dt>
            <dd>{APP_VERSION}</dd>
            <dt>origin</dt>
            <dd>{location.origin}</dd>
            <dt>browser</dt>
            <dd>
              {b.browser} {b.version} · {b.os}
            </dd>
            <dt>narrator</dt>
            <dd>
              Kokoro {kokoro.state}
              {kokoro.why ? ` (${kokoro.why})` : ''}
              {kokoro.rtf ? ` · RTF ${kokoro.rtf.toFixed(2)}` : ''}
              {kokoro.device ? ` · ${kokoro.device}` : ''} · he: read
            </dd>
          </dl>
          <h4>{T.voice}</h4>
          <VoiceLines none={T.voiceNone} />
          <h4>{T.log}</h4>
          <pre className="log" dir="ltr">
            {log.map((l) => `${String(l.t).padStart(6)} ms  ${l.msg}`).join('\n') || '—'}
          </pre>
          <Button size="sm" variant="tonal" onClick={() => void navigator.clipboard?.writeText(report())} data-copy-report="1">
            {T.copy}
          </Button>
          <GuitarCalibCard lang={lang} />
          <CaptureDiag lang={lang} />
        </div>
      </details>
    </div>
  );
}

/** Each line Toni was asked to say, newest first: when, the ms to its first sound, or why it was not heard (speech/voiceLog.ts). */
function VoiceLines({ none }: { none: string }) {
  const s = voiceSummary();
  const row = (l: VoiceLine) => `${new Date(l.at).toTimeString().slice(0, 8)}  ${(l.source === 'read' ? (l.why ?? 'read') : `${l.start} ms`).padStart(14)}  ${l.source.padEnd(8)}  ${l.cut ? '(cut) ' : ''}${l.said ?? l.line}${l.said ? `  <-  ${l.line}` : ''}`;
  return (
    <pre className="log" dir="ltr" data-voice-log={s.wanted}>
      {s.wanted ? `heard ${s.heard} of ${s.wanted} · first sound: median ${s.median ?? '-'} ms, 90 % within ${s.p90 ?? '-'} ms, worst ${s.worst ?? '-'} ms · late or silent ${s.faults}\n\n` : ''}
      {voiceLog().slice(-40).reverse().map(row).join('\n') || none}
    </pre>
  );
}

/**
 * GUITAR-AUDIT B10: the opt-in guitar calibration log: on / off, how many takes are kept, export as a JSON file, clear.
 * Kept on this device only (guitarCalib.ts); nothing is uploaded.
 */
function GuitarCalibCard({ lang }: { lang: Lang }) {
  const [on, setOn] = useState(calibEnabled);
  const [n, setN] = useState(() => readCalib().length);
  const save = () => {
    const blob = new Blob([calibJson(readCalib(), { app: APP_VERSION })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `guitar-calibration-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <section className="dv-sub" data-guitar-calib={on ? 'on' : 'off'}>
      <h4>{GT.calibTitle[lang]}</h4>
      <p className="k-note">{GT.calibHint[lang]}</p>
      <label className="toggle-row">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => {
            setCalibEnabled(e.target.checked);
            setOn(e.target.checked);
          }}
          data-guitar-calib-toggle="1"
        />
        <span>{GT.calibOn[lang]}</span>
      </label>
      <div className="dv-act">
        <span data-guitar-calib-count={n}>{GT.calibCount(n)[lang]}</span>
        <Button size="sm" variant="tonal" onClick={save} disabled={!n} data-guitar-calib-export="1">
          {GT.calibExport[lang]}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            clearCalib();
            setN(0);
          }}
          disabled={!n}
        >
          {GT.calibClear[lang]}
        </Button>
      </div>
    </section>
  );
}

/**
 * SPEC-PRACTICE-CAPTURE §6: the data capture's line: its state, the MIDI delay at the last listener (p95, the budget
 * is +0.2 ms against the switch off), main-thread time per audio block, the last take's gaps and alignment.
 */
function CaptureDiag({ lang }: { lang: Lang }) {
  const [st, setSt] = useState<CaptureStats>(captureStats);
  useEffect(() => {
    const off = onCaptureState(() => setSt(captureStats()));
    const t = window.setInterval(() => setSt(captureStats()), 1000);
    return () => {
      off();
      window.clearInterval(t);
    };
  }, []);
  const l = st.last;
  return (
    <section className="dv-sub" data-capture-diag={st.state}>
      <h4>{lang === 'he' ? 'הקלטות נתונים' : 'Data recordings'}</h4>
      <p className="k-note" dir="ltr" data-capture-diag-line="1">
        capture {st.on ? 'on' : 'off'} · {st.state}
        {st.paused ? ` · paused (${st.paused})` : ''}
        {st.sr ? ` · ${st.sr} Hz` : ''} · MIDI p95 {st.midiP95 === null ? '—' : `${st.midiP95} ms`} · block {st.blockMs} ms
        {l ? ` · last take ${(l.durationMs / 1000).toFixed(1)} s, ${l.gaps} gaps, ${l.ended}${l.lagMs !== undefined ? `, lag ${l.lagMs} ms${l.aligned ? ', aligned' : ''}` : ''}` : ''}
        {st.error ? ` · ${st.error}` : ''}
      </p>
    </section>
  );
}

function ErrorBox({ e, lang, browser }: { e: AccessError; lang: Lang; browser: string }) {
  return (
    <div className="err-box" role="alert">
      <b>{ERROR_TITLES[lang][e.code]}</b>{' '}
      <code dir="ltr">
        {e.stage}/{e.code}
      </code>
      <p dir="ltr">
        <code>{e.raw}</code>
      </p>
      <ul>
        {recoverySteps(e.code, lang, browser).map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </div>
  );
}
