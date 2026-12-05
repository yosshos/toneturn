// Voice check: probes microphone capture and speech recognition independently,
// records the actual error code + stage, and produces a copyable report for the QA matrix.

import { useEffect, useRef, useState } from 'react';
import { hzToMidi } from '../engine/pitch';
import type { AccessError } from '../game/adapters';
import { ERROR_TITLES, recoverySteps, type Strings } from '../i18n/strings';
import { detectBrowser, gatherEnv, type EnvFacts } from '../speech/errors';
import { MicProbe, type ProbeReading } from '../speech/mic';
import { useNarratorStatus } from './TalkToggle';
import { getRecognitionCtor, WebSpeechTranscriber } from '../speech/webspeech';
import type { Settings } from '../storage/progress';
import { narrator, piano, recordings, tts } from './services';
import { previewText } from '../speech/voice/preview';
import { lastVoiceFailure } from '../speech/voice/files';
import { SoundDiagnostics } from './SoundQuality';
import { Icon } from './icons';
import { GT } from '../i18n/guitarText';
import { calibEnabled, calibJson, clearCalib, readCalib, setCalibEnabled } from '../engine/drills/guitarCalib';
import { APP_VERSION } from '../version';
import { captureStats, onCaptureState, type CaptureStats } from '../speech/practiceCapture';
import { LOCALES } from '../i18n/locales';
import { recognizerTag } from '../engine/speechLocale';
import { ReportButton } from './ReportProblem';

/** Every language spoken answers can be recognised in (engine/speechLocale.ts). */
const REC_TAGS = LOCALES.map((l) => recognizerTag(l.code));

type Status = 'idle' | 'running' | 'ok' | 'fail';
interface LogLine {
  t: number;
  msg: string;
}

const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export function Diagnostics({ t, settings, onBack }: { t: Strings; settings: Settings; onBack: () => void }) {
  const lang = settings.uiLang;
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
  const [audioOk, setAudioOk] = useState<Status>('idle');
  const probe = useRef<MicProbe | null>(null);
  const t0 = useRef(performance.now());
  const b = detectBrowser();

  const add = (msg: string) => setLog((l) => [...l, { t: Math.round(performance.now() - t0.current), msg }]);

  useEffect(() => {
    void gatherEnv().then(setEnv);
    return () => probe.current?.stop();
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
      const e: AccessError = { stage: 'recognition', code: 'unsupported', raw: 'No SpeechRecognition constructor' };
      setRecErr(e);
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
      add('recognizer: no speech (silence) — started OK, nothing heard');
      setRecErr({ stage: 'recognition', code: 'unknown', raw: 'no-speech (silence) — the recognizer started fine' });
    } else if (res.kind === 'error') {
      setRecStatus('fail');
      setRecErr(res.error);
      add(`recognizer FAILED: ${res.error.code} (${res.error.raw})`);
    } else add('recognizer: aborted');
    setEnv(await gatherEnv());
  };

  const testAudio = async () => {
    try {
      await piano.unlock();
      const ac = new AbortController();
      setAudioOk('running');
      await piano.play(
        [60, 64, 67, 70].map((m, i) => ({ midi: m, start: i * 0.25, duration: 1.2, velocity: 0.6 })),
        2,
        ac.signal,
      );
      setAudioOk('ok');
      add(`audio: played (context ${piano.context?.sampleRate} Hz, ${piano.context?.state})`);
    } catch (e) {
      setAudioOk('fail');
      add(`audio FAILED: ${e}`);
    }
  };

  const testVoice = (l: 'he' | 'en') => {
    tts.unlock();
    const k = narrator.state;
    add(`tts ${l}: ${l === 'he' ? 'Hebrew is read (no voice)' : `Kokoro ${k.state}${k.state === 'downloading' ? ` ${k.pct}%` : ''}${k.rtf ? ` · RTF ${k.rtf.toFixed(2)}` : ''}${k.device ? ` · ${k.device}` : ''}`}`);
    if (l === 'en') void piano.unlock().catch(() => {});
    tts.force = true;
    // English: the Settings preview line, which is pre-recorded — this checks the recordings an Android phone plays.
    const line = l === 'he' ? 'סי במול הוא דרגה חמש במי במול מז׳ור' : previewText('letter');
    const t0 = performance.now();
    const done = tts.speak(line, l, new AbortController().signal);
    tts.force = false;
    if (l === 'en')
      void done.finally(() =>
        add(`recordings: ${recordings.loaded ? 'list loaded' : 'list NOT loaded'} · ${recordings.has(line) ? 'line recorded' : 'line not recorded'} · audio ${piano.context?.state ?? 'none'} · ${Math.round(performance.now() - t0)} ms${lastVoiceFailure ? ` · last failure: ${lastVoiceFailure}` : ''}`),
      );
  };

  const report = () =>
    JSON.stringify(
      {
        when: new Date().toISOString(),
        origin: location.origin,
        browser: b,
        userAgent: navigator.userAgent,
        env,
        audio: audioOk,
        capture: { status: micStatus, error: micErr, maxPeak: Number(maxPeak.toFixed(3)) },
        recognition: { status: recStatus, lang: recLang, error: recErr, heard, localProcessing: local },
        narrator: kokoro,
        log,
      },
      null,
      2,
    );

  const pitch = lastHz ? `${NOTE[Math.round(hzToMidi(lastHz)) % 12]} · ${lastHz.toFixed(1)} Hz` : '—';

  return (
    <main className="panel-screen diag" dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={t.back}>
          <Icon k="back" />
        </button>
        <h1>{t.diagnostics}</h1>
        <ReportButton />
      </header>

      <section className="diag-card">
        <h2>1 · {lang === 'he' ? 'סביבה' : 'Environment'}</h2>
        <dl className="facts" dir="ltr">
          <dt>origin</dt>
          <dd>{location.origin}</dd>
          <dt>browser</dt>
          <dd>
            {b.browser} {b.version} · {b.os}
          </dd>
          <dt>secure context</dt>
          <dd className={env?.secure ? 'good' : 'bad'}>{String(env?.secure)}</dd>
          <dt>embedded (iframe)</dt>
          <dd className={env?.embedded ? 'warn' : 'good'}>{String(env?.embedded)}</dd>
          <dt>policy allows mic</dt>
          <dd className={env?.policyAllowsMic === false ? 'bad' : ''}>{String(env?.policyAllowsMic ?? 'unknown')}</dd>
          <dt>mic permission</dt>
          <dd className={env?.micPermission === 'denied' ? 'bad' : env?.micPermission === 'granted' ? 'good' : ''}>{env?.micPermission ?? 'unknown'}</dd>
          <dt>SpeechRecognition</dt>
          <dd className={getRecognitionCtor() ? 'good' : 'bad'}>{getRecognitionCtor() ? 'available' : 'missing'}</dd>
          <dt>on-device recognition</dt>
          <dd>
            {Object.keys(local).length ? (
              Object.entries(local).map(([k, v]) => `${k}: ${v}`).join(' · ')
            ) : getRecognitionCtor()?.available ? (
              <button className="btn small" onClick={probeLocal}>
                {lang === 'he' ? 'בדיקה' : 'Check'}
              </button>
            ) : (
              'API not exposed'
            )}
          </dd>
          <dt>narrator</dt>
          <dd className={kokoro.state === 'ready' ? 'good' : kokoro.state === 'unavailable' ? 'warn' : ''}>
            Kokoro {kokoro.state}
            {kokoro.state === 'downloading' ? ` ${kokoro.pct}%` : ''}
            {kokoro.why ? ` (${kokoro.why})` : ''}
            {kokoro.rtf ? ` · RTF ${kokoro.rtf.toFixed(2)}` : ''}
            {kokoro.device ? ` · ${kokoro.device}` : ''} · he: read
          </dd>
        </dl>
      </section>

      <section className="diag-card">
        <h2>2 · {lang === 'he' ? 'צליל' : 'Sound'}</h2>
        <div className="row">
          <button className="btn" onClick={testAudio}>
            <Icon k="play" /> {lang === 'he' ? 'נגן אקורד' : 'Play chord'}
          </button>
          <button className="btn" onClick={() => testVoice('he')}>
            עברית
          </button>
          <button className="btn" onClick={() => testVoice('en')}>
            English
          </button>
          <Badge s={audioOk} />
        </div>
      </section>

      <SoundDiagnostics lang={lang} sinkId={settings.audioOutput} />

      <section className="diag-card">
        <h2>3 · {t.stageCapture}</h2>
        <div className="row">
          <button className="btn primary" onClick={testMic}>
            {lang === 'he' ? 'בדקו מיקרופון (8 שניות)' : 'Test microphone (8 s)'}
          </button>
          <Badge s={micStatus} />
        </div>
        {micStatus === 'ok' && (
          <div className="meter-wrap">
            <div className="meter" aria-label="input volume">
              <span style={{ width: `${Math.min(100, (reading?.rms ?? 0) * 400)}%` }} />
            </div>
            <p dir="ltr">
              peak {maxPeak.toFixed(3)} {maxPeak < 0.02 ? 'no signal yet — speak or sing' : '✓ signal'} · pitch {pitch}
            </p>
          </div>
        )}
        {micErr && <ErrorBox e={micErr} lang={lang} browser={b.browser} />}
      </section>

      <section className="diag-card">
        <h2>4 · {t.stageRecognition}</h2>
        <div className="row">
          <select value={recLang} onChange={(e) => setRecLang(e.target.value)} aria-label="language">
            {REC_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
          <button className="btn primary" onClick={testRec}>
            {lang === 'he' ? 'בדקו זיהוי — אמרו "חמש"' : 'Test recognition — say “five”'}
          </button>
          <Badge s={recStatus} />
        </div>
        {heard.length > 0 && (
          <ol className="alts" dir="auto">
            {heard.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ol>
        )}
        {recErr && <ErrorBox e={recErr} lang={lang} browser={b.browser} />}
      </section>

      <section className="diag-card">
        <h2>5 · {lang === 'he' ? 'יומן ודוח' : 'Log & report'}</h2>
        <pre className="log" dir="ltr">
          {log.map((l) => `${String(l.t).padStart(6)} ms  ${l.msg}`).join('\n') || '—'}
        </pre>
        <button className="btn" onClick={() => void navigator.clipboard?.writeText(report())}>
          {lang === 'he' ? 'העתק דוח JSON' : 'Copy JSON report'}
        </button>
      </section>

      <GuitarCalibCard lang={lang} />
      <CaptureDiagCard lang={lang} />
    </main>
  );
}

/**
 * GUITAR-AUDIT B10: the opt-in guitar calibration log — on / off, how many takes are kept, export as a JSON file, clear.
 * Kept on this device only (guitarCalib.ts); nothing is uploaded.
 */
function GuitarCalibCard({ lang }: { lang: 'he' | 'en' }) {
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
    <section className="diag-card" data-guitar-calib={on ? 'on' : 'off'}>
      <h2>6 · {GT.calibTitle[lang]}</h2>
      <p className="field-hint">{GT.calibHint[lang]}</p>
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
      <div className="row">
        <span data-guitar-calib-count={n}>{GT.calibCount(n)[lang]}</span>
        <button className="btn small" onClick={save} disabled={!n} data-guitar-calib-export="1">
          {GT.calibExport[lang]}
        </button>
        <button
          className="btn small ghost"
          onClick={() => {
            clearCalib();
            setN(0);
          }}
          disabled={!n}
        >
          {GT.calibClear[lang]}
        </button>
      </div>
    </section>
  );
}

/**
 * SPEC-PRACTICE-CAPTURE §6: the data capture's line — its state, the MIDI delay at the last listener (p95, the budget
 * is +0.2 ms against the switch off), main-thread time per audio block, the last take's gaps and alignment.
 */
function CaptureDiagCard({ lang }: { lang: 'he' | 'en' }) {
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
    <section className="diag-card" data-capture-diag={st.state}>
      <h2>7 · {lang === 'he' ? 'הקלטות נתונים' : 'Data recordings'}</h2>
      <p className="field-hint" dir="ltr" data-capture-diag-line="1">
        capture {st.on ? 'on' : 'off'} · {st.state}
        {st.paused ? ` · paused (${st.paused})` : ''}
        {st.sr ? ` · ${st.sr} Hz` : ''} · MIDI p95 {st.midiP95 === null ? '—' : `${st.midiP95} ms`} · block {st.blockMs} ms
        {l ? ` · last take ${(l.durationMs / 1000).toFixed(1)} s, ${l.gaps} gaps, ${l.ended}${l.lagMs !== undefined ? `, lag ${l.lagMs} ms${l.aligned ? ' ✓' : ''}` : ''}` : ''}
        {st.error ? ` · ${st.error}` : ''}
      </p>
    </section>
  );
}

function Badge({ s }: { s: Status }) {
  const map: Record<Status, string> = { idle: '', running: '…', ok: '✓', fail: '✗' };
  return <span className={`badge ${s}`}>{map[s]}</span>;
}

function ErrorBox({ e, lang, browser }: { e: AccessError; lang: 'he' | 'en'; browser: string }) {
  return (
    <div className="err-box" role="alert">
      <b>{ERROR_TITLES[lang][e.code]}</b> <code dir="ltr">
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
