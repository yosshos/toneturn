// A failed check's sentence (engine/roundMiss.ts `roundMissText`) on screen: Hebrew through BidiText (every number, tempo
// and English run is its own isolate), English with each tempo in its own <bdi>. The ONE renderer for every screen that
// says what a failed round measured (the round end card, the Ear round, the Repertoire shelf).
import { BidiText } from './BidiText';

export function MissText({ text, lang }: { text: string; lang: 'en' | 'he' }) {
  return lang === 'he' ? <BidiText text={text} /> : <>{text.split(/(♩\d+)/).map((s, i) => (i % 2 ? <bdi key={i} dir="ltr" style={{ whiteSpace: 'nowrap' }}>{s}</bdi> : s))}</>;
}
