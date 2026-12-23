// Toni on a practice screen, the same in every module (2026-12-23): how a line is said (one capped call), and what is made
// ready so that it starts at once — the recordings decoded ahead, and the sound output kept awake while practice is open.
import { useEffect } from 'react';
import { estimateSpeechMs, speechWithCap } from '../engine/piece/between';
import { readingMs } from '../speech/talk';
import { SpeechProgress } from '../speech/speechProgress';
import { takeVocabulary, tempiAround, type TakeVerdict } from '../speech/spokenTake';
import { composeTake, speakTake, type TakeWords } from '../speech/takeSpeech';
import { traceSpeech } from '../speech/tts';
import { piano, tts } from './services';

/** Say a line after a take (or a brief): one utterance, which ends when it was said or read, when `signal` aborts, or at the
 *  cap — never holding what waits on it. */
export function toniSays(lang: 'he' | 'en', w: TakeWords, signal: AbortSignal, o: TakeVerdict = {}): Promise<void> {
  const ac = new AbortController();
  if (signal.aborted) ac.abort();
  else signal.addEventListener('abort', () => ac.abort(), { once: true });
  void piano.unlock().catch(() => {}); // a session's first line can be the first sound of all
  const progress = new SpeechProgress();
  const done = speakTake(tts, lang, ac.signal, w, { ...o, progress }).done.catch(() => {});
  return speechWithCap(done, ac, composeTake(w).pieces, () => traceSpeech('speech-cut'), progress);
}

/** About how long `toniSays` takes with these lines (ms): spoken, or the pause to read them. For the countdown only. */
export function spokenMs(lang: 'he' | 'en', lines: readonly string[], o: TakeVerdict = {}): number {
  const said = tts.saidOfTake(lines, lang, o);
  return said.length ? estimateSpeechMs(said) : readingMs(lines.join(' '));
}

/** A practice screen is open: Toni's phrases for the end of a take are ready before it ends (the tempi around `bpm` follow the
 *  take; `also`: a tempo known to come next, elsewhere on the scale), and the output does not fall asleep between two takes. */
export function useToniReady(lang: 'he' | 'en', bpm?: number | null, on = true, also?: number | null): void {
  useEffect(() => (on ? piano.holdAwake() : undefined), [on]);
  // (the whole vocabulary each time the tempo moves: what is ready already costs nothing, and stays ready)
  useEffect(() => {
    if (on) void tts.readyTake([...takeVocabulary(bpm), ...(also ? tempiAround(also, 0) : [])], lang).catch(() => {});
  }, [lang, bpm, on, also]);
}
