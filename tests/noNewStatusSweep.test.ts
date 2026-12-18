// Owner 2026-12-18: "New" / "חדש" says only "you have not played this yet", so no list shows it. A step with no takes
// shows its empty signal bars and nothing else; every legend lists only the states that have a word. This sweep renders
// the Drills family pages (every instrument, every family, English and Hebrew, nothing played and one take played), the
// By-topic step lists and the Arcade (every course) and fails when any chip, tag, ladder word, label or title is "New".
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { families, shownFamilies } from '../src/engine/drills/plan';
import { subTree } from '../src/engine/practice/subTree';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings, type ItemState } from '../src/engine/drills/types';
import { FamilyView } from '../src/ui/Drills';
import { TopicTree } from '../src/ui/TopicTree';
import { StatusLadder } from '../src/ui/ItemHead';
import { PlayScreen } from '../src/ui/Arcade';
import { CourseContext } from '../src/ui/courseContext';
import { COURSE_IDS } from '../src/engine/courses';
import { STRINGS } from '../src/i18n/strings';
import { emptyProgress } from '../src/storage/progress';
import { ladderOf, levelLadder, type LadderKind } from '../src/engine/statusLadder';
import { levelDrills } from '../src/engine/drills/plan';

/** The status words: a whole element, or the start of an aria-label / title, that says "New". */
const NEW = '(?:new|חדש|חדשה|חדשות|חדשים)';
const LEAF = new RegExp(`>\\s*${NEW}\\s*<`, 'i');
const ATTR = new RegExp(`(?:aria-label|title)="\\s*${NEW}\\s*(?:["·:])`, 'i');
const SENTENCE_START = new RegExp(`>\\s*[·•]?\\s*${NEW}\\s*[·•]`, 'i'); // "New · next: Learning"
const noNew = (html: string, at: string) => {
  for (const re of [LEAF, ATTR, SENTENCE_START]) {
    const m = re.exec(html);
    expect(m ? html.slice(Math.max(0, m.index - 80), m.index + 80) : null, `${at}: a "New" status`).toBeNull();
  }
};

const INSTRUMENTS = ['piano', 'guitar', 'bass', 'drums'] as const;
const noop = () => {};

describe('no "New" status on the Drills pages', () => {
  it('the check itself sees a "New" status in every form it can take', () => {
    for (const bad of ['<b>New</b>', '<small> חדש </small>', '<span class="new-chip">new</span>', '<span aria-label="New · next: Learning"></span>', '<i title="חדש"></i>', '<small>New · 3 keys</small>'])
      expect(() => noNew(bad, 'self')).toThrow();
    for (const ok of ['<b>Learning</b>', '<span>A new key every bar</span>', '<b>בלמידה</b>']) expect(() => noNew(ok, 'self')).not.toThrow();
  });
  for (const instrument of INSTRUMENTS)
    for (const lang of ['en', 'he'] as const)
      it(`family pages, ${instrument} (${lang}): no step reads "New"`, () => {
        const ds: DrillSettings = { ...DEFAULT_DRILL_SETTINGS, instrument };
        // the first three families of each instrument: a page's cost is its levels' generated drills, so this sample stays quick
        const fams = families(instrument).slice(0, 3);
        expect(fams.length).toBeGreaterThan(0);
        let steps = 0;
        for (const [i, f] of fams.entries()) {
          const html = renderToStaticMarkup(createElement(FamilyView, { lang, ds, f, items: {}, onRun: noop }));
          steps += f.levels.length;
          noNew(html, `${instrument}/${f.id}`);
          if (i > 0) continue;
          // one take played on the first step: a played step reads its word, an unplayed one still reads none
          const d = levelDrills(f.levels[0], ds.keyOrder)[0];
          const items = { [d.itemId]: { itemId: d.itemId, family: d.spec.family, key: d.spec.key, cleanBpm: d.startBpm, takes: 1, last: '2026-12-01T10:00:00Z', history: [], passLog: [], ewma: { cv: 0.03, sd: 10, vsd: 5, hands: 0, acc: 0.95 } } as unknown as ItemState };
          noNew(renderToStaticMarkup(createElement(FamilyView, { lang, ds, f, items, onRun: noop })), `${instrument}/${f.id} played`);
        }
        expect(steps).toBeGreaterThan(0);
      }, 240_000);
  for (const instrument of INSTRUMENTS)
    it(`the By-topic step lists and their legend, ${instrument}`, () => {
      const tree = subTree(shownFamilies({ emphasis: 'both', instrument }));
      if (!tree) return;
      for (const lang of ['en', 'he'] as const)
        for (const topic of ['all']) noNew(renderToStaticMarkup(createElement(TopicTree, { tree, lang, topic, items: {}, areaLevel: () => null, progressOf: () => undefined, directOf: () => false, openSubs: [], onToggle: noop, onOpenFamily: noop } as never)), `${instrument} topic tree ${lang}`);
    });
  it('the status ladder of every kind: nothing played has no word, in both forms and both languages', () => {
    for (const kind of ['technique', 'lick', 'piece', 'improv', 'step'] as LadderKind[])
      for (const lang of ['en', 'he'] as const)
        for (const compact of [true, false]) {
          const l = ladderOf(kind, 'new');
          const html = renderToStaticMarkup(createElement(StatusLadder, { ladder: l, lang, compact }));
          noNew(html, `${kind} ${lang} ${compact ? 'compact' : 'full'}`);
          expect(html).not.toContain('<b');
          expect(html).toContain('data-status="new"'); // the status itself is unchanged: only its word is gone
          if (!compact) expect(html).not.toContain('data-rung="new"');
        }
  });
  it('every real level starts with no word and the rungs it has once played keep theirs', () => {
    for (const instrument of INSTRUMENTS)
      for (const f of families(instrument).slice(0, 3))
        for (const lv of f.levels.slice(0, 3)) {
          const l = levelLadder(lv, {}, DEFAULT_DRILL_SETTINGS.keyOrder);
          expect(l.top).toBe('new');
          expect(renderToStaticMarkup(createElement(StatusLadder, { ladder: l, lang: 'en', compact: true }))).not.toMatch(/<b/);
        }
    expect(renderToStaticMarkup(createElement(StatusLadder, { ladder: ladderOf('technique', 'learning'), lang: 'he', compact: true }))).toContain('<b>בלמידה</b>');
    expect(renderToStaticMarkup(createElement(StatusLadder, { ladder: ladderOf('technique', 'closed'), lang: 'en', compact: true }))).toContain('<b>Closed</b>');
  }, 120_000);
});

describe('no "New" chip on the Arcade', () => {
  for (const course of COURSE_IDS)
    for (const lang of ['en', 'he'] as const)
      for (const hub of [undefined, noop])
        it(`${course} (${lang}${hub ? ', Practice page' : ', games'}): no card, tile or kicker reads "New"`, () => {
          const ctx = { active: course, mine: [course], open: noop, examPrep: false, setExamPrep: noop, jazzOn: false, jazzFocus: false, setJazzFocus: noop };
          const el = createElement(PlayScreen, { t: STRINGS[lang], progress: emptyProgress(), onGame: noop, onTrueFalse: noop, onDuel: noop, onOnline: noop, onGhost: noop, onDaily: noop, onPuzzle: noop, onGame2: noop, lang, ...(hub ? { hub } : {}) });
          const html = renderToStaticMarkup(createElement(CourseContext.Provider, { value: ctx as never }, el));
          expect(html.length).toBeGreaterThan(500);
          noNew(html, `${course} arcade`);
          expect(html).not.toContain('new-chip');
        });
});
