// The take header of a session names the exercise once (owner 2026-12-23: "G major: triads…" and beside it "Now: G major: triads…,
// ♩34"; two rows, the second over the staff). In the take frame the header has the name and the tempo control, so of the
// coach's announcement only what they do not say is left (a warm-up, a challenge, a click on 2 and 4). Pure.

export interface NamedOnce {
  before: string;
  /** The part that only repeats the name and the tempo ("Now: G major: triads, ♩34."). */
  name: string;
  after: string;
}
const TEMPO = /^⁠?⁦?♩\s*(?:=\s*)?[\d.]*\d⁩?(?:\.(?=\s|$)|,)?\s*/;

/** Split an announcement (coach.ts announce) around the exercise's name; null when it does not name it. */
export function namedOnce(text: string, title: string): NamedOnce | null {
  const at = title ? text.indexOf(title) : -1;
  if (at < 0) return null;
  // ("Now: " / "עכשיו: " before the name goes with it; the sentences before it stay)
  const head = text.slice(0, at);
  const cut = head.search(/[^\s.!?]+:\s*$/);
  const start = cut < 0 ? at : cut;
  let end = at + title.length;
  end += /^,?\s*/.exec(text.slice(end))![0].length;
  end += TEMPO.exec(text.slice(end))?.[0].length ?? 0;
  const after = text.slice(end).trim();
  return { before: text.slice(0, start).trim(), name: text.slice(start, end).trim(), after: after === '.' ? '' : after };
}
