// Owner 2026-11-19: every tester starts over once — progress goes, the person, the device and their own material stay.
import { beforeEach, describe, expect, it } from 'vitest';
import { currentResults, freshStartIfNeeded, keepOnly, PROGRESS_CUTOFF, PROGRESS_EPOCH, remoteSettingsForEpoch } from '../src/storage/freshStart';
import { DEFAULT_SETTINGS, emptyProgress, streakDays, type LessonResult, type Progress, type Settings } from '../src/storage/progress';

class MemLS {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}
const result = (completedAt: string): LessonResult => ({ lessonId: 'x', lessonVersion: 1, sessionId: completedAt, completedAt, firstTry: 1, total: 1, xp: 5, missed: [] });

function memStore(settings: Settings, progress: Progress) {
  const st = { settings, progress };
  return {
    st,
    loadSettings: async () => st.settings,
    saveSettings: async (s: Settings) => void (st.settings = s),
    loadProgress: async () => st.progress,
    replaceProgress: async (keep: (p: Progress) => Progress) => void (st.progress = keep(st.progress)),
  };
}

let ls: MemLS;
beforeEach(() => {
  ls = new MemLS();
  (globalThis as unknown as { localStorage: MemLS }).localStorage = ls;
});

describe('fresh start for every tester', () => {
  it('a used device drops progress and path state, keeps language, profile, calibration and own material', async () => {
    const old: Settings = { ...DEFAULT_SETTINGS, progressEpoch: undefined, uiLang: 'he', nickname: 'Yos', midiLatencyMs: 42, voiceRange: { low: 48, high: 67 } as never, mixer: { master: 0.8 } as never, theme: 'dark', firstUseAt: '2026-11-01T10:00:00Z', activeCourse: 'jazz' as never, goal: 'jazz' } as Settings;
    const s = memStore(old, { ...emptyProgress(), history: [result('2026-11-10T10:00:00Z')], stats: { days: ['2026-11-08', '2026-11-09'], goodSessions: 0, xpByDay: {} }, xp: 500 });
    ls.setItem('toneturn.resume.v2', '{}');
    ls.setItem('toneturn.headphones', '1');
    expect(await freshStartIfNeeded(s)).toBe(true);
    expect(s.st.progress.history).toEqual([]);
    // the streak stays (owner 2026-11-24): its count and its practice days, nothing else
    expect([...streakDays(s.st.progress)].sort()).toEqual(['2026-11-08', '2026-11-09', '2026-11-10']);
    expect('streak' in s.st.progress).toBe(false);
    expect(s.st.progress.stats?.days).toContain('2026-11-10');
    expect(s.st.progress.xp).toBe(0);
    expect(s.st.settings.uiLang).toBe('he');
    expect(s.st.settings.nickname).toBe('Yos');
    expect(s.st.settings.midiLatencyMs).toBe(42);
    // the voice range, the mix and the look stay (owner 2026-11-25)
    expect(s.st.settings.voiceRange).toEqual({ low: 48, high: 67 });
    expect(s.st.settings.mixer).toEqual({ master: 0.8 });
    expect(s.st.settings.theme).toBe('dark');
    expect(s.st.settings.activeCourse).not.toBe('jazz');
    expect((s.st.settings as { goal?: string }).goal).not.toBe('jazz');
    expect(s.st.settings.firstUseAt).toBe(DEFAULT_SETTINGS.firstUseAt);
    expect(s.st.settings.progressEpoch).toBe(PROGRESS_EPOCH);
    expect(ls.getItem('toneturn.resume.v2')).toBeNull();
    expect(ls.getItem('toneturn.headphones')).toBe('1');
    // once only
    s.st.progress = { ...emptyProgress(), history: [result('2026-11-20T10:00:00Z')] };
    expect(await freshStartIfNeeded(s)).toBe(false);
    expect(s.st.progress.history).toHaveLength(1);
  });
  it('a new device is left alone', async () => {
    const s = memStore({ ...DEFAULT_SETTINGS }, emptyProgress());
    expect(await freshStartIfNeeded(s)).toBe(false);
    expect(ls.getItem('toneturn.epoch')).toBe(PROGRESS_EPOCH);
  });
  it('old results and old cloud settings cannot bring the old progress back', () => {
    expect(currentResults([result('2026-11-10T10:00:00Z'), result('2026-12-01T10:00:00Z')]).map((r) => r.completedAt)).toEqual(['2026-12-01T10:00:00Z']);
    expect(PROGRESS_CUTOFF.startsWith(PROGRESS_EPOCH)).toBe(true);
    const stale = remoteSettingsForEpoch({ uiLang: 'he', activeCourse: 'jazz', pathFacts: {} } as unknown as Partial<Settings>);
    expect(stale).toEqual({ uiLang: 'he' });
    const fresh = { uiLang: 'he', activeCourse: 'jazz', progressEpoch: PROGRESS_EPOCH } as unknown as Partial<Settings>;
    expect(remoteSettingsForEpoch(fresh)).toEqual(fresh);
    expect(keepOnly(null)).toEqual({});
  });
});

describe('first visit language', () => {
  it('follows the phone: Hebrew when Hebrew is among the preferred languages', async () => {
    const { browserLang } = await import('../src/storage/progress');
    expect(browserLang({ languages: ['he-IL', 'en-US'] })).toBe('he');
    expect(browserLang({ languages: ['en-US', 'iw'] })).toBe('he');
    expect(browserLang({ languages: ['en-GB'], language: 'en-GB' })).toBe('en');
    expect(browserLang(undefined)).toBe('en');
  });
});
