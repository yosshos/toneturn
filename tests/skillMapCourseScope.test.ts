// AUDIT-SKILL-MAP (2026-11-29), two bugs:
// F7 — fresh ear takes and sight takes were counted over every item, so piano sight-reading moved guitar / bass / drums
//      Reading (and piano phrases by ear moved guitar By ear). The channel numbers now count only the course's families.
// F2 — the Ear and Voice Skill Map radars drew all seven domains; owner 2026-11-19: each course's radar shows only its
//      own areas (Stats.courseAxes), which nothing called.
import { describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { COURSE_SECTIONS, courseFamilies, sectionAxes } from '../src/engine/courseSections';
import { sectionRanks } from '../src/engine/sectionRank';
import { channelCounts, channelProfile } from '../src/engine/drills/channel';
import { daySnapshot, type Snapshot } from '../src/engine/snapshot';
import { channelSeries, insights } from '../src/engine/progressSeries';
import type { ItemState } from '../src/engine/drills/types';
import { SkillMap } from '../src/ui/SkillMap';
import { courseAxes } from '../src/ui/Stats';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { registerProgressStores } from '../src/ui/courseProgress';
import { STRINGS } from '../src/i18n/strings';
import type { Progress } from '../src/storage/progress';
vi.setConfig({ testTimeout: 180_000 });

const item = (id: string, family: string, channels: ItemState['channels']): ItemState => ({ itemId: id, family: family as ItemState['family'], key: 0, hands: 'R', cleanBpm: 0, goalBpm: 60, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 1, last: '', history: [], channels });

// a pianist: 12 sight takes (9 clean) and 6 fresh phrases by ear (all clean); nothing on guitar, bass or drums
const piano: Record<string, ItemState> = {
  s: item('sight:k-read:2026-11-22', 'k-read', { 'page-sight': { n: 12, clean: 9, best: 60 } }),
  e: item('k-phrase:1:0', 'k-phrase', { 'ear-fresh': { n: 6, clean: 6, best: 80 } }),
};

describe('F7: channel takes count only in their own course', () => {
  it('courseFamilies is the union of the course sections; the courses share no family', () => {
    const keys = courseFamilies('keys')!;
    expect(keys.has('k-read')).toBe(true);
    expect(keys.has('g-reading')).toBe(false);
    expect(courseFamilies('guitar')!.has('k-read')).toBe(false);
    expect(courseFamilies('ear')).toBeUndefined();
    expect(courseFamilies('voice')).toBeUndefined();
  });
  it('channelCounts / channelProfile with a course filter', () => {
    expect(channelCounts(piano)).toEqual({ ear: 6, reading: 12 });
    expect(channelCounts(piano, courseFamilies('keys'))).toEqual({ ear: 6, reading: 12 });
    expect(channelCounts(piano, courseFamilies('guitar'))).toEqual({ ear: 0, reading: 0 });
    expect(channelProfile(piano, {}, courseFamilies('bass'))).toEqual({ ear: null, reading: null });
    expect(channelProfile(piano, {}, courseFamilies('keys')).reading).toBeCloseTo(0.75, 5);
  });
  it('sectionAxes: piano sight-reading moves piano Reading, never guitar / bass / drums', () => {
    expect(sectionAxes(COURSE_SECTIONS.keys!, piano, 'en').find((a) => a.id === 'reading')!.v).toBeCloseTo(0.75, 5);
    for (const c of ['guitar', 'bass', 'drums'] as const) {
      const ax = sectionAxes(COURSE_SECTIONS[c]!, piano, 'en');
      expect(ax.find((a) => a.id === 'reading')!.v, c).toBeNull();
      expect(ax.find((a) => a.id === 'byear')?.v ?? null, c).toBeNull();
    }
  });
  it('sectionRanks (the Skills map, Progress by area): the same', () => {
    const k = sectionRanks('keys', COURSE_SECTIONS.keys!, piano, 'en');
    expect(k.find((r) => r.id === 'reading')!.v).toBeCloseTo(0.75, 5);
    expect(k.find((r) => r.id === 'byear')!.v).not.toBeNull();
    for (const c of ['guitar', 'bass', 'drums'] as const) {
      const r = sectionRanks(c, COURSE_SECTIONS[c]!, piano, 'en');
      expect(r.find((x) => x.id === 'reading')!.v, c).toBeNull();
      expect(r.find((x) => x.id === 'byear')?.v ?? null, c).toBeNull();
    }
  });
  it('a guitarist\'s sight takes move guitar Reading, not piano', () => {
    const gtr = { g: item('g-reading:1:0', 'g-reading', { 'page-sight': { n: 12, clean: 6, best: 60 } }) };
    expect(sectionRanks('guitar', COURSE_SECTIONS.guitar!, gtr, 'en').find((r) => r.id === 'reading')!.v).toBeCloseTo(0.5, 5);
    expect(sectionRanks('keys', COURSE_SECTIONS.keys!, gtr, 'en').find((r) => r.id === 'reading')!.v).toBeNull();
  });
  it('Progress charts: the snapshot keeps a profile per course and a course page reads its own', () => {
    const snap = daySnapshot('2026-11-29', piano);
    expect(snap.channelsBy?.keys?.reading).toBeCloseTo(0.75, 5);
    expect(snap.channelsBy?.guitar).toBeUndefined();
    expect(channelSeries([snap], 'reading', 'keys')).toHaveLength(1);
    expect(channelSeries([snap], 'reading', 'guitar')).toEqual([]);
    expect(channelSeries([snap], 'ear', 'bass')).toEqual([]);
    // no course: the profile over every item, as before
    expect(channelSeries([snap], 'reading')).toHaveLength(1);
    // a snapshot from before channelsBy keeps its one profile (history cannot be split after the fact)
    const legacy: Snapshot = { ...snap, channelsBy: undefined };
    expect(channelSeries([legacy], 'reading', 'guitar')).toHaveLength(1);
  });
  it('insights read the course\'s own channel numbers', () => {
    const days = Array.from({ length: 21 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
    const snaps: Snapshot[] = days.map((day, i) => ({ ...daySnapshot(day, {}), channels: { ear: null, reading: i < 7 ? 0.2 : 0.8 }, channelsBy: { keys: { ear: null, reading: i < 7 ? 0.2 : 0.8 } } }));
    expect(insights(snaps, (a) => a, 'en', 0.1, 'keys').some((s) => s.startsWith('Reading rose'))).toBe(true);
    expect(insights(snaps, (a) => a, 'en', 0.1, 'guitar').some((s) => s.startsWith('Reading'))).toBe(false);
  });
});

describe('F2: the Ear and Voice radars draw only the course\'s own areas', () => {
  const ctx = (active: CourseCtx['active']): CourseCtx => ({ active, mine: [active], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false, setJazzFocus: () => {} });
  const progress = { lessons: {}, history: [] } as unknown as Progress;
  const render = (course: CourseCtx['active']) =>
    renderToStaticMarkup(h(CourseContext.Provider, { value: ctx(course) }, h(SkillMap, { t: STRINGS.en, lang: 'en', progress, onBack: () => {}, onPractice: () => {}, onPlacement: () => {} })));
  const axisIds = (html: string) => [...html.matchAll(/data-axis="([^"]+)"/g)].map((m) => m[1]);

  it('courseAxes: Ear has no Voice / Instrument axis; Voice its six vocal axes', () => {
    const ear = courseAxes('ear', {}, progress, 'en').map((a) => a.label);
    expect(ear).toEqual(['Ear', 'Harmony', 'Rhythm', 'Memory', 'Reading', 'Expression']);
    expect(courseAxes('voice', {}, progress, 'en').map((a) => a.label)).toEqual(['Pitch', 'Time', 'Breath', 'Shape', 'Songs', 'Jazz']);
  });
  // PM v12.18 §6.5 (2026-12-01): the radar draws the course's v7 axes (Ear: Melody, Harmony, Rhythm, Sight-reading,
  // Theory, + Improvisation with an improvising style), never the seven rating domains.
  const radarAxes = (html: string) => [...html.matchAll(/<text[^>]*data-axis="([^"]+)"/g)].map((m) => m[1]);
  it('the Ear radar waits for the first Ear level (owner: no empty displays); the area rows show before it', () => {
    const html = render('ear');
    expect(html).not.toContain('data-radar-axes=');
    expect(html).toContain('data-area-row="melody"');
  });
  it('the Ear Skill Map radar is the v7 Ear axes, not the seven domains', () => {
    // one passed Ear level (the axis store's shown high-water mark) brings the radar in
    registerProgressStores({ axis: { shownHW: (c: string, a: string) => (c === 'ear' && a === 'melody' ? 1 : null), rankHW: () => null, barHW: () => null, courseHW: () => null, placedTier: () => null, passes: () => [] } as never });
    let html: string;
    try {
      html = render('ear');
    } finally {
      registerProgressStores({ axis: null });
    }
    expect(html).toContain('data-radar-axes="5"');
    expect(radarAxes(html)).toEqual(['ear:melody', 'ear:harmony', 'ear:rhythm', 'ear:reading', 'ear:theory']);
    expect(axisIds(html)).not.toContain('ear');
    expect(html).not.toContain('data-domain=');
    expect(html).not.toContain(STRINGS.en.domainNames.voice + '<');
    expect(html).not.toContain('Instrument &amp; sound');
    expect(html).not.toContain('Creative &amp; applied');
  });
  it('the Voice Skill Map radar is the v7 voice axes (Repertoire beside it, Improvisation gated)', () => {
    const html = render('voice');
    expect(html).toContain('data-radar-axes="5"');
    expect(radarAxes(html)).toEqual(['voice:pitch', 'voice:time', 'voice:range', 'voice:harmony', 'voice:reading']);
    expect(html).not.toContain('Instrument &amp; sound');
    expect(html).not.toContain('Memory &amp; structure');
  });
});
