// Fix list 2026-12-02 item 9 (owner: Toni is inconsistent, mostly at session start — an exercise often starts with no
// speech). Two causes: the coach's Start press spoke nothing (the intro's line counted as the first take's brief, but
// only on screen), and a line asked while the on-device voice was still loading was read silently (tts.speak returned
// readPause unless `force`), so a session's first lines had no voice and the later ones did.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BrowserPromptPlayer, VOICE_WAIT_MS, type Narrator } from '../src/speech/tts';
import { setTalk } from '../src/speech/talk';

function loadingNarrator(readyAfterMs: number): Narrator & { spoken: string[]; ensured: number } {
  let ready = false;
  let p: Promise<boolean> | null = null;
  const n = {
    spoken: [] as string[],
    ensured: 0,
    get isReady() {
      return ready;
    },
    get state() {
      return { state: (ready ? 'ready' : p ? 'downloading' : 'off') as 'off' | 'downloading' | 'ready' | 'unavailable' };
    },
    speed: 1,
    ensure() {
      n.ensured++;
      if (!p) p = new Promise<boolean>((r) => setTimeout(() => ((ready = true), r(true)), readyAfterMs));
      return p;
    },
    async speak(text: string) {
      n.spoken.push(text);
    },
    prefetch() {},
    stop() {},
    worthLoading: async () => true,
  };
  return n;
}

describe('the voice is ready for a session’s first line (item 9)', () => {
  it('warm() starts loading the on-device voice before any line', async () => {
    setTalk(true);
    const t = new BrowserPromptPlayer();
    const n = loadingNarrator(50);
    t.narrator = n;
    t.warm('en');
    await new Promise((r) => setTimeout(r, 5));
    expect(n.ensured).toBe(1);
  });
  it('a line asked while the voice loads waits for it (up to VOICE_WAIT_MS) and is spoken, not read', async () => {
    setTalk(true);
    const t = new BrowserPromptPlayer();
    const n = loadingNarrator(80);
    t.narrator = n;
    t.warm('en');
    await t.speak('Now: C major, right hand, in free time.', 'en', new AbortController().signal);
    expect(n.spoken.length).toBe(1);
    expect(VOICE_WAIT_MS).toBeGreaterThanOrEqual(2000);
  });
});

describe('the coach speaks the session’s brief on Start (source guard, item 9)', () => {
  const src = readFileSync('src/ui/Drills.tsx', 'utf8');
  it('Start speaks the first take’s announce line before the first take; the intro warms the voice', () => {
    // B8 (ca843a9ec): the Start button is one element (startBtn) shown by both entries, the key session's (KeyEntry's
    // start slot) and the plain coach intro, so the guard reads its definition and checks both entries render it
    const start = src.slice(src.indexOf('const startBtn = ('), src.indexOf('data-coach-start="1"'));
    const intro = src.slice(src.indexOf('data-coach-intro="1"'));
    expect(intro.slice(0, intro.indexOf('</section>')).match(/\{startBtn\}/g)?.length).toBe(2);
    // Q47 (owner 2026-12-06): one English utterance (tts.speakOne), then the first take
    expect(start).toMatch(/tts[\s\S]{0,20}\.speakOne\(startBrief\(announce\(cTake, 'en'\)\), sp\.signal\)[\s\S]*go1\(\)/);
    expect(src).toMatch(/useEffect\(\(\) => void \(coach && tts\.warm\(lang\)\), \[coach, lang\]\)/);
  });
});
