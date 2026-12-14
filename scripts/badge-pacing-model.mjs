// SPEC-BADGES v5 §7.3 pacing model (assumptions only; the B2 harness on real writers is the evidence).
// Changes from v1 (review R2/R4): no release queue (earned = shown); events counted per week, a LevelUp jump or a
// multi-tier rise = 1 event; cards = practice days with ≥ 1 event (≤ 1 card a session); fresh / at-sight counts are
// bounded by the catalogue's real supply per course (supply.ts / supply2.ts on HEAD); First steps per area included;
// Level badges included; a placed persona; triggers follow the spec's course lists.
// v14 (SPEC-BADGES §12.5, owner 2026-12-14): D09 Combinations, D10 Rule Plus, D11 Expression Range, F22 New Expression
// (per axis), F23–F25, D22 (an F22 and the D11 tier its take crosses = one event; NO_D22=1 counts them apart) and the
// device-local card queue (one card a session; leftovers beyond the card and its "Also" wait, cap 3, 14 days).
// Run: node scripts/badge-pacing-model.mjs [--unreached] [--t3]
const WEEKS = 104;
const COURSES = { keys: 9, guitar: 9, bass: 8, drums: 8, voice: 7, ear: 8 };
// real supply (HEAD fdef9de5 = e3124be2 for src): fresh shapes (patternIdOf over D4_EAR_FAMILIES), sight shapes over
// READ_FAMILIES; piano reading also gets 1 new seeded dose a practice day (channelPlan.ts sightDrill).
const SUPPLY = {
  keys: { fresh: 51, sight: 59, sightDaily: true, std: 22, lick: 39 },
  guitar: { fresh: 54, sight: 17, std: 14, lick: 39 },
  bass: { fresh: 59, sight: 42, std: 16, lick: 39 },
  drums: { fresh: 29, sight: 42, std: 8 },
  voice: { std: 7, lick: 39 },
  ear: { std: 7 },
};
const PERSONAS = {
  casual: { days: [1, 3, 6], min: 15 },
  regular: { days: [1, 2, 3, 5, 6], min: 30 },
  dedicated: { days: [0, 1, 2, 3, 4, 5], min: 60, seventhEvery: 2 },
  returner: { days: [1, 2, 4, 6], min: 25, gap: [5, 8] },
  daily: { days: [0, 1, 2, 3, 4, 5, 6], min: 20 },
  placed: { days: [1, 2, 3, 5, 6], min: 30, placed: 3 },
};
const ALL = Object.keys(COURSES);
const INST = ['keys', 'guitar', 'bass', 'drums'];
const LINE = ['keys', 'guitar', 'bass'];
const OPTIONAL = ['F10', 'F11', 'F12', 'F13', 'R0', 'D03', 'D04', 'D08', 'E03', 'E04', 'E06', 'G01', 'S0', 'T04', 'T05', 'P05', 'K', 'F24', 'F25', 'D10'];
// v14: the axes open at the Touch / Time proxy level (keys 3 at L0, 7 at L1, 9 at L4, 10 at L5; drums 6; guitar 3; bass 2)
const AX_CAP = { keys: (L) => (L >= 5 ? 10 : L >= 4 ? 9 : L >= 1 ? 7 : 3), drums: () => 6, guitar: () => 3, bass: () => 2 };
const D22 = !process.env.NO_D22;
const QUEUE_CAP = 3, QUEUE_DAYS = 14;
function engaged(id, seed) { if (!OPTIONAL.some((p) => id.startsWith(p))) return true; let h = seed * 7919; for (const c of id.slice(0, 3)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 2 === 0; }
// ---- Firsts (hidden, single): hours of course practice at which a typical engaged learner meets the trigger
const FIRSTS = [
  ['F01', ALL, (s) => s.sessions >= 1],
  ['F02', INST, (s) => s.h >= 0.1],
  ['F03', ALL, (s) => s.days >= 2 && s.h >= (s.c === 'ear' ? 1.5 : 0.7)],
  ['F04', ['keys'], (s) => s.days >= 2 && s.h >= 0.8],
  ['F05', ['keys'], (s) => s.h >= 14],
  ['F06', INST, (s) => s.sight >= 1],
  ['F07', INST, (s) => s.fresh >= 1],
  ['F08', INST, (s) => s.h >= 5],
  ['F09', LINE, (s) => s.h >= 22],
  ['F10', ['keys', 'guitar', 'bass', 'voice'], (s) => s.h >= (s.c === 'voice' ? 30 : 20)],
  ['F11', [...LINE, 'ear'], (s) => s.h >= 25],
  ['F12', [...LINE, 'voice'], (s) => s.h >= 12],
  ['F13', ALL, (s) => s.h >= 35],
  ['F14', ['guitar'], (s) => s.h >= 9],
  ['F15', ['guitar'], (s) => s.h >= 5],
  ['F16', ['bass', 'guitar'], (s) => s.h >= (s.c === 'bass' ? 6 : 40)],
  ['F17', ['drums'], (s) => s.h >= 0.7],
  ['F18', ['voice'], (s) => s.h >= 0.7],
  ['F19', ['ear', 'voice'], (s) => s.h >= (s.c === 'ear' ? 1.5 : 8)],
  ['F20', ALL, (s) => s.run >= 3],
  ['F21', ALL, (s) => s.backAtIt],
];
const T = (id, courses, val, tiers) => ({ id, courses, val, tiers });
const per = (m) => (s) => m[s.c];
const TIERED = [
  T('L04', ALL, (s) => (s.areaLv.every((l) => l >= 1) ? 1 : 0), () => [1]),
  T('L05', ALL, (s) => (s.areaLv.some((l) => l >= s.top) ? 1 : 0), () => [1]),
  T('P01', ALL, (s) => s.bestStreak, () => [7, 30, 100, 365]),
  T('P02', ALL, (s) => s.steadyWeeks, () => [3, 12, 26, 52]),
  T('P03', ALL, (s) => s.h, () => [5, 25, 100, 500]),
  T('P04', ALL, (s) => s.full, () => [30, 90, 200, 365]),
  T('P05', ALL, (s) => s.challenges, () => [1, 4, 8, 12]),
  T('T01', INST, (s) => Math.floor(1.1 * Math.pow(s.h, 0.92)), () => [25, 100, 250, 500]),
  T('T02', INST, (s) => (s.h >= 120 ? 3 : s.h >= 45 ? 2 : s.h >= 12 && s.days >= 14 ? 1 : 0), () => [1, 2, 3]),
  T('T03', LINE, (s) => (s.h < 45 ? 0 : Math.floor((s.h - 45) / 4) + 1), () => [1, 10, 50, 150]),
  T('T04', ['guitar'], (s) => (s.h >= 70 ? 60 : s.h >= 32 ? 45 : s.h >= 10 ? 30 : 0), () => [30, 45, 60]),
  T('T05', ['drums'], (s) => (s.h >= 80 ? 140 : s.h >= 30 ? 120 : s.h >= 8 ? 100 : 0), () => [100, 120, 140]),
  T('D01', LINE, (s) => (s.h < 22 ? 0 : 1 + Math.floor((s.h - 22) / 12)), () => [3, 10, 30, 60]),
  T('D02', INST, (s) => (s.h < 30 ? 0 : 1 + Math.floor((s.h - 30) / 18)), () => [1, 5, 20, 50]),
  T('D03', LINE, (s) => (s.h < 45 ? 0 : Math.min(39, 1 + Math.floor((s.h - 45) / 30))), () => [1, 5, 12, 20]),
  T('D04', LINE, (s) => (s.h < 60 ? 0 : 1 + Math.floor((s.h - 60) / 45)), () => [1, 3, 10, 25]),
  T('D05', ['keys'], (s) => (s.h >= 200 ? 3 : s.h >= 90 ? 2 : s.h >= 40 ? 1 : 0), () => [1, 2, 3]),
  T('D06', ['guitar'], (s) => (s.h >= 300 ? 4 : s.h >= 120 ? 3 : s.h >= 50 ? 2 : s.h >= 20 ? 1 : 0), () => [1, 2, 3, 4]),
  T('D07', ['guitar'], (s) => (s.h >= 40 ? 1 : 0), () => [1]),
  T('D08', [...LINE, 'voice'], (s) => (s.h < 12 ? 0 : Math.min(39, 1 + Math.floor((s.h - 12) / 6))), () => [5, 12, 20]),
  // C01 concept steps (topic + lesson) per course, jazz off: ear 466, keys 51, guitar 37, bass 33, voice 30, drums 12; met at about 1 an hour on Ear, 1 per 3 h elsewhere
  T('C01', ALL, (s) => Math.min(CONCEPTS[s.c], Math.floor(s.c === 'ear' ? 1.0 * s.h : s.h / 3)), per({ ear: [20, 60, 120, 250], keys: [10, 20, 30], guitar: [8, 15, 22], bass: [8, 12, 19], voice: [5, 10, 18], drums: [3, 7] })),
  T('C02', ALL, (s) => Math.min(UNITS[s.c], Math.floor(s.h / (s.c === 'ear' ? 8 : 12))), per({ ear: [3, 10, 25], keys: [3, 10, 25], guitar: [3, 8, 15], bass: [3, 8, 15], voice: [3, 6, 10], drums: [3, 8, 12] })),
  T('C03', ['ear', 'voice'], (s) => Math.min(s.c === 'ear' ? 437 : 20, Math.floor(s.h / (s.c === 'ear' ? 2.5 : 6))), per({ ear: [5, 20, 60, 150], voice: [3, 6, 12] })),
  T('B01', ['keys', 'guitar', 'bass', 'drums', 'ear'], (s) => Math.min(s.fullWeeks, FULLWK[s.c]), per({ keys: [1, 8, 26], guitar: [1, 4, 8], bass: [1, 8, 20], drums: [1, 8, 15], ear: [1, 8, 26, 52] })),
  T('R01', ALL, (s) => (s.h < 35 ? 0 : Math.min(SUPPLY[s.c].std, 1 + Math.floor((s.h - 35) / 25))), per({ keys: [3, 6, 12], guitar: [3, 5, 8], bass: [3, 6, 9], drums: [2, 4], voice: [2, 4], ear: [2, 4] })),
  T('R02', ALL, (s) => (s.h >= 250 ? 1 : 0), () => [1]),
  T('R03', ['keys'], (s) => (s.h < 60 ? 0 : 1 + Math.floor((s.h - 60) / 40)), () => [1, 3, 10]),
  T('R04', ALL, (s) => (s.h >= 18 ? 1 : 0), () => [1]),
  T('E01', [...INST, 'ear'], (s) => s.fresh, per({ keys: [5, 15, 30], guitar: [5, 15, 30], bass: [5, 15, 35], drums: [5, 10, 17], ear: [100, 500, 1500, 4000] })),
  T('E02', INST, (s) => s.sight, per({ keys: [25, 100, 250], guitar: [3, 6, 10], bass: [5, 12, 25], drums: [5, 12, 25] })),
  T('E03', [...LINE, 'ear'], (s) => (s.h < 25 ? 0 : Math.min(12, 1 + Math.floor((s.h - 25) / 25))), () => [2, 4, 6, 8]),
  T('E04', ['ear', 'voice'], (s) => (s.pmDays >= 7 ? (s.h >= 80 ? 3 : s.h >= 30 ? 2 : s.h >= 8 ? 1 : 0) : 0), () => [1, 2, 3]),
  T('E05', ['ear', 'voice'], (s) => (s.days < 4 ? 0 : s.h >= 50 ? 3 : s.h >= 18 ? 2 : s.h >= 5 ? 1 : 0), () => [1, 2, 3]),
  T('E06', ALL, (s) => s.puzzles, () => [4, 12, 26, 52]),
  T('V01', ['voice'], (s) => (s.h >= 300 ? 4 : s.h >= 150 ? 3 : s.h >= 60 ? 2 : s.h >= 15 ? 1 : 0), () => [1, 2, 3, 4]),
  T('V02', ['voice'], (s) => (s.h >= 3 ? 1 : 0), () => [1]),
  T('V03', ['voice'], (s) => (s.h >= 10 ? 1 : 0), () => [1]),
  T('V04', ['voice'], (s) => (s.h >= 1.5 && s.days >= 3 ? 1 : 0), () => [1]),
  T('G01', ALL, (s) => (s.h >= 120 ? 3 : s.h >= 50 ? 2 : s.h >= 25 ? 1 : 0), () => [1, 2, 3]),
  T('S01', ALL, (s) => (s.friendly ? Math.min(6, Math.floor(s.week / 6) + (s.week >= 3 ? 1 : 0)) : 0), () => [1, 5, 10, 25]),
  T('S02', ALL, (s) => s.league, () => [4, 5, 6, 7]),
  T('K01', ['guitar', 'bass'], (s) => (s.h >= 150 ? 3 : s.h >= 80 ? 2 : s.h >= 52 ? 1 : 0), () => [1, 2, 3]),
];
const CONCEPTS = { ear: 466, keys: 51, guitar: 37, bass: 33, voice: 30, drums: 12 };
const UNITS = { ear: 47, keys: 45, guitar: 26, bass: 30, voice: 19, drums: 22 };
// full weeks bounded by the fresh supply of the course's fresh-only areas (keys: ear 51, the sight dose is daily; guitar: sight 17; bass: sight 42; drums: ear 29)
const FULLWK = { keys: 51, guitar: 17, bass: 42, drums: 29, ear: 1e9 };
const H_LEVEL = (L) => 1.6 * Math.pow(L, 1.75);
const W = [1.6, 1.4, 1.25, 1.1, 1.0, 0.9, 0.8, 0.7, 0.6];
const SHARE = (N, i) => W[i] / W.slice(0, N).reduce((a, b) => a + b, 0);
// fresh shapes met per hour of course practice (ear families take ~15 % of an instrument learner's takes; a new
// ear shape every ~25 min of ear work ≈ 0.4 an hour of course time), sight shapes ≈ 0.3 an hour + the piano daily dose
// on ~half the practice days; Ear-course cold correct trials ≈ 12 per 30 min.
const RATE = { fresh: 0.4, sight: 0.3, cold: 24 };

function simulate(course, persona, seed) {
  const P = PERSONAS[persona];
  const N = COURSES[course];
  const top = course === 'voice' ? 7 : 8;
  const sup = SUPPLY[course];
  const s = { c: course, N, top, h: 0, days: 0, sessions: 0, run: 0, bestStreak: 0, steadyWeeks: 0, full: 0, challenges: 0, areaLv: Array(N).fill(-1), areaH: Array(N).fill(P.placed ? H_LEVEL(P.placed) * 1.05 : 0), fullWeeks: 0, pmDays: 0, puzzles: 0, league: 1, friendly: seed % 2 === 0, week: 0, backAtIt: false, courseLv: -1, fresh: 0, sight: 0, freshF: 0, sightF: 0 };
  const got = new Set();
  const ev = [], cards = [], lvEv = [], nl = [], nlNoF = []; let firstUp = 99;
  s.axes = 0; const q = []; const qs = { shown: 0, expired: 0, overCap: 0, queued: 0, maxWait: 0 };
  let lastDay = -99, gapSeen = false, daysAfterGap = 0, freezes = 1, streak = 0;
  for (let w = 0; w < WEEKS; w++) {
    s.week = w;
    let events = 0, cardsW = 0, lvW = 0, practised = 0, nlW = 0, fW = 0;
    const inGap = P.gap && w >= P.gap[0] && w < P.gap[1];
    if (w > 0 && freezes < 2) freezes++;
    const areasThisWeek = new Set();
    for (let d = 0; d < 7; d++) {
      const day = w * 7 + d;
      const plays = !inGap && (P.days.includes(d) || (P.seventhEvery && d === 6 && w % P.seventhEvery === 0));
      if (!plays) { if (streak > 0) { if (freezes > 0) freezes--; else streak = 0; } s.run = 0; continue; }
      if (day - lastDay >= 8) { gapSeen = lastDay >= 0; daysAfterGap = 0; }
      lastDay = day;
      if (gapSeen) { daysAfterGap++; if (daysAfterGap >= 2) s.backAtIt = true; }
      streak++; s.run++; s.bestStreak = Math.max(s.bestStreak, streak);
      practised++; s.days++; s.sessions++;
      if ((seed + day) % 4 !== 0) s.full++;
      const hrs = P.min / 60;
      s.h += hrs;
      if ((course === 'ear' || course === 'voice') && (day + seed) % 3 === 0) s.pmDays++;
      // supply-bounded fresh / sight
      if (sup.fresh !== undefined) { s.freshF = Math.min(sup.fresh, s.freshF + RATE.fresh * hrs); s.fresh = Math.floor(s.freshF); }
      if (course === 'ear') s.fresh += Math.round(RATE.cold * hrs * 0.75);
      if (sup.sight !== undefined) { s.sightF = Math.min(sup.sight, s.sightF + RATE.sight * hrs); s.sight = Math.floor(s.sightF) + (sup.sightDaily ? s.dose ?? 0 : 0); if (sup.sightDaily && (day + seed) % 2 === 0 && s.h > 3) s.dose = (s.dose ?? 0) + 1; }
      // areas open one every 2 practice days (placed: one a day), first two on day 1
      const open = Math.min(N, P.placed ? 2 + (s.days - 1) : 2 + Math.floor((s.days - 1) / 2));
      for (let i = 0; i < open; i++) { s.areaH[i] += hrs * SHARE(N, i); areasThisWeek.add(i); }
      let today = 0; let lvToday = 0; let fToday = 0;
      const award = (key, lvl = false) => { if (got.has(key)) return false; got.add(key); if (process.env.LOG === `${course}/${persona}/${seed}`) console.error(`${w}:${key}`); return true; };
      // area levels: a rise (several levels at once = one event); Level 0 = First steps (its own badge, L00)
      for (let i = 0; i < open; i++) {
        const from = s.areaLv[i];
        let L = Math.max(0, from);
        while (L < top && s.areaH[i] >= H_LEVEL(L + 1)) L++;
        if (L > from || from < 0) {
          s.areaLv[i] = L;
          let any = false;
          if (from < 0) any = award(`L00:${i}`) || any;
          for (let k = Math.max(1, from + 1); k <= L; k++) any = award(`L02:${i}:${k}`) || any;
          if (any) { today++; lvW++; lvToday++; }
        }
      }
      let cl = -1;
      for (let L = 0; L <= top; L++) if (s.areaLv.filter((x) => x >= L).length > N / 2) cl = L;
      if (cl > s.courseLv) { let any = false; for (let k = Math.max(1, s.courseLv + 1); k <= cl; k++) any = award(`L03:${k}`) || any; s.courseLv = cl; if (any) { today++; lvW++; lvToday++; } }
      for (const [id, cs, f] of FIRSTS) if (cs.includes(course) && engaged(id, seed) && f(s) && award(id)) { today++; fToday++; }
      for (const t of TIERED) {
        if (!t.courses.includes(course) || !engaged(t.id, seed)) continue;
        const v = t.val(s);
        let rose = false;
        t.tiers(s).forEach((th, i) => { if (v >= th && award(`${t.id}#${i + 1}`)) rose = true; });
        if (rose) today++;
      }
      // ---- v14 (§12.5): read off the Touch / Time proxy area (index 1)
      if (INST.includes(course)) {
        const Wp = s.areaLv[1] ?? -1, pH = s.areaH[1] ?? 0;
        const past = (L, extra) => Wp >= L && pH >= H_LEVEL(L) + extra;
        const axes = Math.min(AX_CAP[course](Math.max(0, Wp)), Math.floor(s.h / 3));
        for (let a = s.axes; a < axes; a++) {
          const f = award(`F22:${a}`);
          const ti = [3, 5, 8, 10].indexOf(a + 1);
          const d = ti >= 0 && award(`D11#${ti + 1}`);
          if (D22 ? f || d : f) { today++; fToday++; }
          if (!D22 && d) today++;
        }
        s.axes = Math.max(s.axes, axes);
        const big = course === 'keys' || course === 'drums';
        let rose = false;
        if (past(3, 0.4)) rose = award('D09#1') || rose;
        if (past(4, 0.4)) rose = award('D09#2') || rose;
        if (big && past(8, 0.4)) rose = award('D09#3') || rose;
        if (big && got.has('D09#3') && past(8, 4.4)) rose = award('D09#4') || rose;
        if (rose) today++;
        if (course !== 'drums' && engaged('D10', seed)) {
          let r = false;
          if (past(3, 0.4)) r = award('D10#1') || r;
          if (past(6, 0.4)) r = award('D10#2') || r;
          if (r) today++;
        }
        if (past(6, 0) && award('F23')) { today++; fToday++; }
        if (course === 'keys' && engaged('F24', seed) && s.h >= 25 && award('F24')) { today++; fToday++; }
        if (course === 'keys' && engaged('F25', seed) && s.h >= 30 && award('F25')) { today++; fToday++; }
      }
      // ---- the card queue (§12.6): expiry, then the session's one card; leftovers wait; a quiet session shows the queue
      for (let i = q.length - 1; i >= 0; i--) if (day - q[i] >= QUEUE_DAYS) { q.splice(i, 1); qs.expired++; }
      if (today > 0) {
        for (let k = 0; k < Math.max(0, today - 3); k++) { qs.queued++; if (q.length >= QUEUE_CAP) qs.overCap++; else q.push(day); }
      } else if (q.length) {
        const shown = q.splice(0, 3);
        qs.shown += shown.length;
        for (const d0 of shown) qs.maxWait = Math.max(qs.maxWait, day - d0);
      }
      events += today; nlW += today - lvToday; fW += fToday;
      if (today > 0) cardsW++;
    }
    if (practised >= 3) s.steadyWeeks++;
    if (areasThisWeek.size >= N && practised >= 3) s.fullWeeks++;
    if (practised >= 3 && w % 4 === 3) s.league = Math.min(7, s.league + 1);
    if (w % 4 === 3 && practised >= 3 && P.min >= 20) s.challenges++;
    if (practised >= 3 && (w + seed) % 3 === 0) s.puzzles++;
    ev.push(events); cards.push(cardsW); lvEv.push(lvW); nl.push(nlW); nlNoF.push(nlW - fW); if (firstUp === 99 && lvW > 0 && s.areaLv.some((l) => l >= 1)) firstUp = w;
  }
  return { ev, cards, lvEv, got, nl, nlNoF, firstUp, qs };
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
const rows = [], fails = [], soft = [];
const reached = {};
for (const course of Object.keys(COURSES))
  for (const persona of Object.keys(PERSONAS))
    for (const seed of [0, 1, 2, 3]) {
      const r = simulate(course, persona, seed);
      for (const k of r.got) (reached[course] ??= new Set()).add(k.split(':')[0].split('#')[0] + (k.includes('#') ? '#' + k.split('#')[1] : ''));
      const P = PERSONAS[persona];
      const pd = P.days.length;
      const w = r.ev;
      const row = { course, persona, seed, wk1: +(w[0] / pd).toFixed(2), wk2_4: +(sum(w.slice(1, 4)) / 3).toFixed(1), m2_3: +(sum(w.slice(4, 13)) / 9).toFixed(1), m4_12: +(sum(w.slice(13, 52)) / 9).toFixed(1), y2: +(sum(w.slice(52)) / 12).toFixed(1), maxWk: Math.max(...w), lvY1: sum(r.lvEv.slice(0, 52)), cardWk1: r.cards[0], n1: +(r.nl[0] / pd).toFixed(2), n2_4: +(sum(r.nl.slice(1, 4)) / 3).toFixed(1), n2_3: +(sum(r.nl.slice(4, 13)) / 9).toFixed(1), n4_12: +(sum(r.nl.slice(13, 52)) / 9).toFixed(1), ny2: +(sum(r.nl.slice(52)) / 12).toFixed(1), nMax: Math.max(...r.nl), nMax2: Math.max(...r.nlNoF), empty4: r.ev.slice(0, 6).filter((x, i) => x === 0 && !(P.gap && i >= P.gap[0]) && !(P.placed && i < r.firstUp)).length, nEmpty: r.nl.slice(0, 6).filter((x, i) => x === 0 && !(P.gap && i >= P.gap[0])).length, cardMaxPerWk: Math.max(...r.cards), qShown: r.qs.shown, qExpired: r.qs.expired, qOver: r.qs.overCap, qQueued: r.qs.queued, qWait: r.qs.maxWait, emptyEarly: w.slice(0, 6).filter((x, i) => x === 0 && !(P.gap && i >= P.gap[0])).length };
      rows.push(row);
      if (pd >= 3 && row.emptyEarly) soft.push(`${course}/${persona}/${seed}: ${row.emptyEarly} empty week(s) in 1–6`);
      if (row.maxWk > 6) soft.push(`${course}/${persona}/${seed}: ${row.maxWk} events in one week`);
    }
const med = (k, f = () => true) => { const v = rows.filter(f).map((r) => r[k]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
const mx = (k, f) => Math.max(...rows.filter(f).map((r) => r[k]));
console.log('events (a LevelUp jump or a multi-tier rise = 1), all badges incl. Levels and First steps');
console.log('persona    wk1/practice-day | wk2-4/wk | m2-3/wk | m4-12/mo | y2/mo | level events y1 | max wk | empty wk1-6 (runs)');
for (const p of Object.keys(PERSONAS)) { const f = (r) => r.persona === p; console.log(`${p.padEnd(10)} ${String(med('wk1', f)).padStart(5)} | ${med('wk2_4', f)} | ${med('m2_3', f)} | ${med('m4_12', f)} | ${med('y2', f)} | ${med('lvY1', f)} | ${mx('maxWk', f)} | ${rows.filter((r) => f(r) && r.emptyEarly).length}/24`); }
console.log('\nnon-Level events (Levels and First steps apart): persona wk1/day | wk2-4/wk | m2-3/wk | m4-12/mo | y2/mo | max wk | empty wk1-6 runs | cards max/wk');
for (const p of Object.keys(PERSONAS)) { const f = (r) => r.persona === p; console.log(`  ${p.padEnd(10)} ${med('n1', f)} | ${med('n2_4', f)} | ${med('n2_3', f)} | ${med('n4_12', f)} | ${med('ny2', f)} | ${mx('nMax', f)} | ${rows.filter((r) => f(r) && r.nEmpty).length}/24 | ${mx('cardMaxPerWk', f)}`); }
console.log('\nper course (regular):');
console.log('T3 (non-Level, non-F events, every week) max a week; T4 runs with an empty early week (placed: weeks before the first measured level-up exempt):');
for (const p of Object.keys(PERSONAS)) { const f = (r) => r.persona === p; console.log(`  ${p.padEnd(10)} T3 max ${mx('nMax2', f)} | T4 ${rows.filter((r) => f(r) && r.empty4).length}/24`); }
console.log('queue (§12.6; T6): shown / expired / over cap, summed over 6 courses × 4 seeds (max wait in days):');
for (const p of Object.keys(PERSONAS)) { const f = (r) => r.persona === p; const t = (k) => sum(rows.filter(f).map((r) => r[k])); console.log(`  ${p.padEnd(10)} ${t('qShown')} / ${t('qExpired')} / ${t('qOver')} (${mx('qWait', f)} d) of ${t('qQueued')} queued`); }
for (const c of Object.keys(COURSES)) { const f = (r) => r.course === c && r.persona === 'regular'; console.log(`  ${c.padEnd(7)} ${med('wk1', f)} | ${med('wk2_4', f)} | ${med('m2_3', f)} | ${med('m4_12', f)} | ${med('y2', f)} | lv ${med('lvY1', f)} | max ${mx('maxWk', f)}`); }
console.log('\nsoft-rule misses:', soft.length ? '\n  ' + soft.slice(0, 40).join('\n  ') + (soft.length > 40 ? `\n  … ${soft.length - 40} more` : '') : 'none');
if (process.argv.includes('--unreached')) {
  for (const c of Object.keys(COURSES)) {
    const miss = [];
    for (const t of TIERED) { if (!t.courses.includes(c)) continue; t.tiers({ c }).forEach((_, i) => { if (!reached[c]?.has(`${t.id}#${i + 1}`)) miss.push(`${t.id}#${i + 1}`); }); }
    const v14 = { keys: ['D09#1', 'D09#2', 'D09#3', 'D09#4', 'D10#1', 'D10#2', 'D11#1', 'D11#2', 'D11#3', 'D11#4'], drums: ['D09#1', 'D09#2', 'D09#3', 'D09#4', 'D11#1', 'D11#2'], guitar: ['D09#1', 'D09#2', 'D10#1', 'D10#2', 'D11#1'], bass: ['D09#1', 'D09#2', 'D10#1', 'D10#2'] }[c] ?? [];
    for (const k of v14) if (!reached[c]?.has(k)) miss.push(k);
    console.log(`not reached in 2 years by any persona, ${c}:`, miss.join(' ') || 'none');
  }
}
if (process.env.LOG) { const [c, p, sd] = process.env.LOG.split('/'); const g = []; const r = simulate(c, p, +sd); console.log('total badges', r.got.size); }
if (process.argv.includes('--t3')) for (const r of rows) if (r.nMax2 > 6) console.log('T3>6', r.course, r.persona, r.seed, r.nMax2);
