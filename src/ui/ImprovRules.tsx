// Improvising under rules — the shared UI: the lead-sheet import that brings any tune's chords in, and the teacher's rules
// assignment refs. Play-along has no rules (owner 2026-12-21): its rule pickers, the challenge library and list, and the
// random challenge are gone; rules are played on the stage take (Drills › Improvisation).
import { useRef, useState } from 'react';
import { CHALLENGES } from '../engine/improv/challenges';
import { readLeadSheet, type LeadSheet } from '../engine/leadsheet';
import { IMPROV_LEVELS } from '../engine/charts';
import { standardById, chartText } from '../engine/standardsLib';

type Lang = 'en' | 'he';
const IMP = {
  en: {
    title: 'Import a lead sheet',
    file: 'Choose a file',
    paste: 'or paste an iReal Pro link or chords',
    add: 'Add',
    formats: 'MusicXML or .mxl (MuseScore, Sibelius, Finale, Dorico, iReal Pro export), an iReal Pro link or playlist page, or chord text / ChordPro. Only the chords are used.',
    bad: 'Could not read it:',
    simplified: 'Simplified:',
    added: 'Added to My charts:',
    which: 'Songs in this playlist — choose the ones to add',
    addSel: 'Add selected',
  },
  he: {
    title: 'ייבוא דף אקורדים',
    file: 'בחירת קובץ',
    paste: 'או להדביק קישור של iReal Pro או אקורדים',
    add: 'הוספה',
    formats: 'MusicXML או ‎.mxl (מ־MuseScore, ‏Sibelius, ‏Finale, ‏Dorico או ייצוא של iReal Pro), קישור או דף רשימה של iReal Pro, או טקסט אקורדים / ChordPro. נלקחים רק האקורדים.',
    bad: 'לא הצלחנו לקרוא:',
    simplified: 'פושטו:',
    added: 'נוסף להמהלכים שלי:',
    which: 'שירים ברשימה — בחרו מה להוסיף',
    addSel: 'להוסיף את הנבחרים',
  },
};

/** Bring lead sheets in — a file or pasted text. Calls `onAdd` with the sheets to save. */
export function LeadSheetImport({ lang, onAdd }: { lang: Lang; onAdd: (sheets: LeadSheet[]) => void }) {
  const t = IMP[lang];
  const [paste, setPaste] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [many, setMany] = useState<{ list: LeadSheet[]; on: Set<number> } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const take = (list: LeadSheet[]) => {
    if (list.length > 1) return setMany({ list, on: new Set(list.map((_, i) => i)) });
    onAdd(list);
    const simp = list.flatMap((l) => l.simplified);
    setNote(`${t.added} ${list.map((l) => l.title).join(', ')}${simp.length ? ` · ${t.simplified} ${simp.slice(0, 6).join(', ')}` : ''}`);
  };
  const run = async (src: { name: string; bytes: Uint8Array } | { text: string }, label: string) => {
    setErr(null);
    setNote(null);
    try {
      take(await readLeadSheet(src));
    } catch (e) {
      setErr(`${t.bad} ${label} — ${(e as Error).message}`);
    }
  };
  return (
    <section className="set-card ls-import" data-leadsheet="1">
      <h2>{t.title}</h2>
      <p className="field-hint">{t.formats}</p>
      <div className="ls-row">
        <button className="btn small" onClick={() => fileRef.current?.click()} data-leadsheet-file-btn="1">
          {t.file}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".musicxml,.xml,.mxl,.html,.htm,.txt,.pro,.cho,.chopro,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml,text/plain,text/html"
          hidden
          data-leadsheet-file="1"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void f.arrayBuffer().then((b) => run({ name: f.name, bytes: new Uint8Array(b) }, f.name));
          }}
        />
      </div>
      <div className="ls-row">
        <textarea className="ch-text" dir="ltr" rows={2} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={t.paste} aria-label={t.paste} data-leadsheet-paste="1" />
        <button className="btn small ghost" disabled={!paste.trim()} onClick={() => void run({ text: paste }, '').then(() => setPaste(''))} data-leadsheet-add="1">
          {t.add}
        </button>
      </div>
      {err && <p className="field-hint ch-err">{err}</p>}
      {note && (
        <p className="field-hint" data-leadsheet-done="1">
          {note}
        </p>
      )}
      {many && (
        <div className="ls-many">
          <p className="field-hint">{t.which}</p>
          <ul className="ls-list">
            {many.list.map((l, i) => (
              <li key={i}>
                <label className="toggle-row">
                  <input
                    type="checkbox"
                    checked={many.on.has(i)}
                    onChange={(e) => {
                      const on = new Set(many.on);
                      if (e.target.checked) on.add(i);
                      else on.delete(i);
                      setMany({ ...many, on });
                    }}
                  />
                  <span dir="auto">{l.title}</span>
                </label>
              </li>
            ))}
          </ul>
          <button
            className="btn small"
            disabled={!many.on.size}
            onClick={() => {
              const list = many.list.filter((_, i) => many.on.has(i));
              setMany(null);
              if (list.length === 1) return take(list);
              onAdd(list.slice(0, 60));
              setNote(`${t.added} ${Math.min(60, list.length)}`);
            }}
            data-leadsheet-add-many="1"
          >
            {t.addSel}
          </button>
        </div>
      )}
    </section>
  );
}

/** A teacher's "improvise under rules" assignment: ref = "rules:<challenge id>@<lv:N | std:id>". */
export function rulesRef(challenge: string, src: string): string {
  return `rules:${challenge}@${src}`;
}
export function chartOfRulesRef(ref: string, lang: Lang): { id: string; title: string; text: string; style: import('../engine/charts').ChartStyle; bpm: number; rules: readonly string[]; level?: string; std?: string } | null {
  const m = /^rules:([\w-]+)@(lv|std):([\w-]+)$/.exec(ref);
  if (!m) return null;
  const ch = CHALLENGES.find((c) => c.id === m[1]);
  if (!ch) return null;
  const id = `assign-${Date.now()}`;
  if (m[2] === 'std') {
    const s = standardById(m[3]);
    return s ? { id, title: `${s.title.en} — ${ch.title[lang]}`, text: chartText(s), style: s.style, bpm: s.bpm, rules: ch.rules, std: s.id } : null;
  }
  const L = IMPROV_LEVELS.find((x) => String(x.n) === m[3]);
  return L ? { id, title: `${L.title[lang]} — ${ch.title[lang]}`, text: L.text, style: L.style, bpm: L.bpm, rules: ch.rules, level: L.id } : null;
}
export const rulesRefTitle = (ref: string, lang: Lang) => {
  const c = chartOfRulesRef(ref, lang);
  return c ? c.title : ref;
};
