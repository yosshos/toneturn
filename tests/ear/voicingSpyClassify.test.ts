// EAR-UNIFY-AUDIT item 2: the jazz-voicing ear items against the voicing engine. Every Voicing Spy answer is the type
// classifyVoicing names (known differences pinned below, kept as they are until a content decision), the rootless and
// upper-structure items read as what they claim, and the copies moved onto the engine give identical output.
import { describe, it, expect } from 'vitest';
import { voiceAs, VOICING_NAMES, VOICING_VTYPE, type VoicingKind } from '../../src/engine/topicsAdvGames';
import { JQ, UST5, ustVoicing, rootless251, guideLine, type JQId } from '../../src/engine/topicsJazzEar';
import { drop2, smoothVoicings } from '../../src/engine/topicsVoiceLeadEar';
import { classifyVoicing, dropVoicing, guideInts, UST_NAME, vchord, VTYPE_NAME, VTYPE_NAME_HE } from '../../src/engine/voicing';
import { TOPIC_GEN } from '../../src/engine/topicKit';
import '../../src/engine/topics';

const Q = { maj7: [0, 4, 7, 11], dom7: [0, 4, 7, 10], m7: [0, 3, 7, 10] } as const;
type QId = keyof typeof Q;
/** The kinds and qualities the generator actually plays (VT_LEVELS; an upper structure only on a dominant). */
const PLAYED: VoicingKind[] = ['closed', 'drop2', 'drop3', 'shell', 'rootless', 'quartal', 'upper'];
const qualitiesOf = (k: VoicingKind): QId[] => (k === 'upper' ? ['dom7'] : ['maj7', 'dom7', 'm7']);

/**
 * Today's differences, kept (stimuli unchanged; content decision pending). Each holds for all 12 roots:
 * - rootless on a dominant is 3–7–9–13 spread over 17 semitones (its comment says 3–13–7–9, the compact A form);
 * - quartal on maj7 (3 13 9 5) is the 6/9 shape; on m7 the 4ths from the ♭3 carry ♭13 / ♭9 / ♭5 (not chord tones);
 * - upper keeps the root in the bass under the 3–7 shell; the engine's upper structure starts on the 3–7 tritone.
 */
const KNOWN: Record<string, string> = {
  'rootless dom7': 'other', 'quartal maj7': 'six-nine', 'quartal m7': 'other', 'upper dom7': 'spread',
};

describe('Voicing Spy answers agree with classifyVoicing', () => {
  it('every played kind, root and quality (known differences pinned)', () => {
    const seen: Record<string, string> = {};
    for (const k of PLAYED)
      for (const q of qualitiesOf(k))
        for (let r = 0; r < 12; r++) {
          const t = classifyVoicing(voiceAs(k, r, q), vchord(r, Q[q])).type;
          if (t === VOICING_VTYPE[k]) continue;
          const key = `${k} ${q}`;
          expect(seen[key] ?? t, `${key} r=${r}`).toBe(t);
          seen[key] = t;
        }
    expect(seen).toEqual(KNOWN);
  });
  it('every generated item: the answer is the stimulus of its own key, names exist', () => {
    for (let lv = 1; lv <= 5; lv++)
      for (let s = 1; s <= 60; s++) {
        const it = TOPIC_GEN['voicing-type'].gen(s * 7919, lv, `t-${s}`) as { answer: string; choices: string[]; names: Record<string, { en: string; he: string }> };
        expect(it.choices).toContain(it.answer);
        for (const c of it.choices) expect(it.names[c].en && it.names[c].he).toBeTruthy();
      }
  });
  it('names: the engine names where they read the same (close, drop 2, drop 3, upper structure)', () => {
    for (const k of ['closed', 'drop2', 'drop3', 'upper'] as VoicingKind[]) {
      expect(VOICING_NAMES[k].en).toBe(VTYPE_NAME[VOICING_VTYPE[k]]);
      expect(VOICING_NAMES[k].he).toBe(VTYPE_NAME_HE[VOICING_VTYPE[k]]);
    }
    expect(VOICING_NAMES.closed).toEqual({ en: 'Close', he: 'צפוף', say: ['close', 'closed'] });
    expect(VOICING_NAMES.drop2).toEqual({ en: 'Drop 2', he: 'דרופ 2', say: ['drop two'] });
    expect(VOICING_NAMES.drop3).toEqual({ en: 'Drop 3', he: 'דרופ 3', say: ['drop three'] });
    expect(VOICING_NAMES.upper).toEqual({ en: 'Upper structure', he: 'מבנה עליון', say: ['upper structure'] });
  });
});

describe('moved onto the engine: identical output', () => {
  it('drop 2 / drop 3 builders equal the old inline formulas', () => {
    const old2 = (v: number[]) => [v[2] - 12, v[0], v[1], v[3]].sort((a, b) => a - b);
    const old3 = (v: number[]) => [v[1] - 12, v[0], v[2], v[3]].sort((a, b) => a - b);
    for (const q of Object.keys(Q) as QId[])
      for (let r = 0; r < 12; r++) {
        const close = voiceAs('closed', r, q);
        expect(voiceAs('drop2', r, q)).toEqual(old2(close));
        expect(voiceAs('drop3', r, q)).toEqual(old3(close));
        expect(dropVoicing(close, 2)).toEqual(old2(close));
      }
    // the voice-leading ear item's drop 2 runs on smooth (ascending) voicings: same result
    for (let k = 0; k < 12; k++)
      for (const v of smoothVoicings([[k + 2, k + 5, k + 9, k].map((x) => x % 12), [k + 7, k + 11, k + 2, k + 5].map((x) => x % 12), [k, k + 4, k + 7, k + 11].map((x) => x % 12)])) {
        expect(drop2(v)).toEqual(old2(v));
        expect(classifyVoicing(drop2(v)).type).not.toBe('close');
      }
  });
  it('guide-line: the engine guide tones equal the old 3rd / 7th rule for every jazz quality', () => {
    const third = (q: JQId) => JQ[q].up[0];
    const seventh = (q: JQId) => (q === 'm6' ? 9 : q === 'dim7' ? 9 : (JQ[q].up as readonly number[]).find((x) => x >= 9 && x <= 11) ?? 10);
    for (const q of Object.keys(JQ) as JQId[]) expect(guideInts(vchord(0, [0, ...JQ[q].up])), q).toEqual([third(q), seventh(q)]);
    expect(guideLine([[2, 'm7'], [7, 'dom7'], [0, 'maj7']], 0, false)).toEqual([65, 65, 64]);
  });
  it('upper structures: names from UST_NAME, and each voicing reads as that upper structure', () => {
    expect(Object.values(UST5).map((u) => u.n.en)).toEqual(['II (9 ♯11 13)', '♭III (♯9 5 ♭7)', '♭V (♯11 ♭7 ♭9)', '♭VI (♭13 1 ♯9)', 'VI (13 ♭9 3)']);
    // Known, kept: on these dominant roots ustVoicing drops triad notes that fall under the 3–7 shell, so the item
    // plays the shell plus one or two notes, not a triad (content decision pending).
    const KNOWN_UST: Record<string, number[]> = { II: [11], bIII: [10, 11], bV: [7, 8, 9, 10, 11], bVI: [5, 6, 7, 8, 9, 10, 11], VI: [4, 5, 6, 7, 8, 9, 10, 11] };
    for (const [k, u] of Object.entries(UST5))
      for (let pc = 0; pc < 12; pc++) {
        const r = classifyVoicing(ustVoicing(pc, u.at), vchord(pc, Q.dom7));
        if (KNOWN_UST[k].includes(pc)) {
          expect(r.type, `${k} pc=${pc}`).not.toBe('ust');
          continue;
        }
        expect(r.type, `${k} pc=${pc}`).toBe('ust');
        expect(r.ust?.name).toBe(UST_NAME[u.at]);
      }
  });
  it('rootless ii–V–I: A and B forms alternate as claimed', () => {
    const iv = { ii: Q.m7, V: Q.dom7, I: Q.maj7 };
    for (let key = 0; key < 12; key++)
      for (const startA of [true, false]) {
        const v = rootless251(key, startA);
        const roots = [key + 2, key + 7, key];
        const types = v.map((x, i) => classifyVoicing(x, vchord(roots[i], Object.values(iv)[i])).type);
        expect(types).toEqual(startA ? ['rootless-A', 'rootless-B', 'rootless-A'] : ['rootless-B', 'rootless-A', 'rootless-B']);
      }
  });
});
