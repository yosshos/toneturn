# SPEC-PRACTICE-CAPTURE: הקלטת מיקרופון לצד MIDI, נתונים מתויגים לעוקב (v1)
Doc status: canonical — draft 1, build note without review rounds (coordinator 2026-12-05), built behind a Settings switch that is off by default: while a MIDI take runs, the laptop microphone is recorded as PCM next to the raw MIDI events, which serve as the answer key for SPEC-MIC-FOLLOWER; one clock (performance.now anchors plus a per-take onset cross-correlation), on-device IndexedDB with a cap, delete all, a manual zip export for the offline harness split by session, no network (2026-12-05)

טיוטה 1, 2026-12-05. **הערת בנייה, לא מפרט מלא.** כאן יש רק את ההחלטות, נקודות המגע בקוד (file:line, נבדק מול `redesign-v2` ב־ffa5e2cd), פורמט האחסון, פורמט הייצוא והבדיקות.

**למה.** ספי העוקב (SPEC-MIC-FOLLOWER v8) כוונו על אודיו סינתטי ונכשלו על נתונים שלא נראו. הבעלים מנגן כל יום בפסנתר דיגיטלי עם MIDI. ב־2026-12-05 הוא אישר שבזמן נגינה ב־MIDI האפליקציה תקליט גם את המיקרופון של הלפטופ. זרם ה־MIDI הוא מפתח התשובות, כך שאין צורך לתייג ביד.

**התנאים של הבעלים, והם לא נתונים לשינוי:**
- ההקלטות נשמרות **רק במכשיר**.
- מתג ברור בהגדרות, **כבוי** כברירת מחדל.
- אפשר למחוק הכול בכל רגע.

---

## 1. איפה זה רץ

**התנאי לריצה:** המתג `practiceCapture` דלוק, **וגם** הטייק הוא טייק MIDI, **וגם** יש `AudioWorklet`. אם אחד מהם חסר, לא נפתח מיקרופון בכלל.

| מסך | נקודת מגע | הקשר שנשמר |
|---|---|---|
| תרגילים, סשן מפתח, ליקים, מבחני רמה, My song, השלבים המתוזמנים של הפסנתר (כולם דרך `DrillTake`) | `useMidi` ב־`DrillTake.tsx:958`. התחלה ב־`setPhase('count')` (1346); אפס הטייק ב־callback של `playTimeline` (1393–1398, שם כבר נקרא `markTakeZero`); סוף ב־`finally` (1407–1421) | `drill.itemId`, `bpm`, kind (כמו `recKeep.ts:131`), המפתח |
| מאמן היצירות, השלבים הלא־מתוזמנים (`WaitMode`) | `Pieces.tsx:1058`. ב־`WaitMode.tsx:162–178` המעבר מתחיל במקש הראשון (`judge.t0`) ונגמר ב־`'done'` (172) | `sp.id`, `libId`, `ft.stage`, `ft.pre`, `hand` (`Pieces.tsx:597`), `bpm` (598), `task.from`/`to`, `acc`, `stops` |
| מאמן היצירות, השלבים המתוזמנים | `<DrillTake>` ב־`Pieces.tsx:1083`, נלכד דרך השורה הראשונה בטבלה | ההקשר של היצירה מוגדר ב־`setCaptureContext` לפני ה־render |
| טייק רובאטו | `RubatoTake.tsx:115` (`byMidi`) | `itemId`, בלי טמפו |

**v2, כל אחד ב־hook של שורה אחת:** `Lesson`, `LickTrainer`, `Charts`, `ImprovStudio`, `Perform` (כולם מאזינים ל־`midi.onNote`). הם לא נכללים ב־v1, כדי שהבנייה תישאר קטנה.

**מה קיים, ולמה לא משתמשים בו כמו שהוא:**
- ה־tap של "ההקלטות שלי" (`captureTap.ts:1–5`) והמקליט (`pitchCapture.ts:57–68`) עובדים רק כשטייק **מיקרופון** פותח לכידה. בטייק MIDI אין לכידה כזו, כי `DrillTake` פותח מיקרופון רק כשאין MIDI (`DrillTake.tsx:1248`).
- `MediaRecorder` הוא Opus ואין לו זמן דגימה מדויק (סעיף 3).
- לכן נבנית לכידה חדשה, **`src/speech/practiceCapture.ts`**, שמשתמשת במה שקיים:
  - `openCapture` עם האילוצים הגולמיים של `pitchCapture.ts:14` (בלי AEC, NS ו־AGC). יש להוסיף לה אופציה `{ side: true }` שלא משחררת את לכידת בדיקת הקלט (`mic.ts:38–42`).
  - המיקרופון שנבחר בהגדרות (`mic.ts:8–12`).
  - כתיבת ה־zip מ־`engine/zip.ts:49` (`zipParts`, store-only).
- **ה־worklet:** אין היום אף `AudioWorklet` ב־`src` (חיפוש `AudioWorklet|registerProcessor` לא החזיר כלום). הלכידה החדשה בונה את ה־tap בדיוק כפי שתוכנן ב־SPEC-MIC-FOLLOWER 4.1 (שורות 70–72): קובץ JS בלי imports, `?url&no-inline`. שם הקובץ `src/speech/pcmTap.worklet.js`, והעוקב ישתמש בו אחר כך.

**חיים של הזרם:**
- הזרם נפתח כשמסך שמסוגל ללכוד עולה (ב־mount), כדי ש־`getUserMedia` לא יעכב את תחילת הטייק.
- הוא נסגר כשהמסך יורד, אחרי 60 שניות בלי טייק, ב־page hide (סעיף 5), או כשהמתג נכבה.
- **כותבים רק בתוך טייק**, עם שנייה לפני ושנייה אחרי מטבעת של 2 שניות.

## 2. שעון אחד

**העובדה:** בלפטופ, Web MIDI והמיקרופון חולקים שעון `performance.now()` אחד (SPEC-MIC-FOLLOWER:607).
- `midi.ts:126` מעביר את `e.timeStamp` של האירוע. האירוע הגולמי נרשם כ־`at`, **לפני** הזזת האוקטבה וההיפוך של הפדל (שורות 144–145). שומרים את הבייטים הגולמיים **וגם** את התו אחרי `opts.octave`.
- המאזין נרשם ב־`midi.onNote`/`onCC` (שורות 287–299) **בלי** `first`. כך הצליל החי של האפליקציה (`App.tsx:1090`, `first: true`) נשאר ראשון.

**האודיו:**
- ה־worklet שולח מקטעים עם `currentFrame`. בכל מקטע (כל 4096 דגימות) הצד הראשי שומר עוגן `[frame, ts.contextTime, ts.performanceTime]` מ־`ctx.getOutputTimestamp()`. זו אותה נוסחה כמו `heardAt` ב־`piano.ts:2189–2198` ו־`perfRender` ב־SPEC-MIC-FOLLOWER:76.
- נשמרים גם `ctx.baseLatency`, `ctx.outputLatency`, ו־`track.getSettings().latency` (כשהוא קיים).
- הדף מתאים לכל דגימה זמן `perf` דרך התאמה ליניארית על העוגנים. כך נמדדת סחיפה בין שעון האודיו לשעון הדף.

**מה שנשאר לא ידוע:** השהיית הקלט (`inLat`), זמן ההתפשטות באוויר, והזמן בפסנתר הדיגיטלי מהמקש ועד הצליל. לכן:

**(א) הערכה מוקדמת (prior):** `liveRouteMs('mic') − liveRouteMs('midi')` (`latencyGate.ts:76–79`).
- הערך של מסלול ה־MIDI הוא `deviceMs` אחרי `splitLatency` (`latency.ts:62–65`, נשמר ב־`LatencyCalibrate.tsx:115–147`). כשזמן הפלט מדווח, הערך הזה הוא 3 מ״ש.
- הערך של המיקרופון כולל את ההרגל של הנגן ונמדד בפריימים של טיימר, לא בדגימות.
- לכן ההערכה **משמשת רק כמרכז חלון החיפוש.** בלי כיול: 30 מ״ש.

**(ב) בדיקת יישור לכל טייק,** בזמן סרק (`requestIdleCallback`) אחרי סוף הטייק:
- פונקציית התקפה מהאודיו: spectral flux חיובי, FFT ‏1024, צעד 128, הלוך לשעון ה־perf.
- מולה: רכבת אימפולסים של note-on, משוקללת בעוצמה, ברשת של 1 מ״ש.
- קורלציה צולבת בחלון `prior −100 … +150` מ״ש.
- התוצאה: `align = { lagMs, peakRatio, nOn }`. הטייק "מיושר" אם `nOn ≥ 8` ו־`peakRatio ≥ 1.5`.

**(ג) בדיקה לכל סשן:**
- חציון ה־`lagMs` של הטייקים המיושרים, ופיזור שלהם (MAD).
- הסשן "מיושר" כשיש לפחות 3 טייקים בטווח ±5 מ״ש מהחציון.
- הסשן נשמר גם אם הבדיקה לא עברה. הדגל נכנס לייצוא, וה־harness מחליט.

**התקנים מקובעים בסשן:** מיקרופון, קלט MIDI ו־sample rate. שינוי של אחד מהם פותח סשן חדש. גם הפסקה ארוכה מ־`SESSION_GAP_MS` (20 דקות, `recordings.ts:101`) פותחת סשן חדש.

## 3. מה נשמר בכל טייק

**ההחלטה: PCM של 16 ביט, מונו, בקצב הטבעי של ההקשר (44.1k או 48k).**

| | PCM Int16 | Opus/WebM (`MediaRecorder`, 48 kbps) |
|---|---|---|
| דיוק זמן | אינדקס דגימה מדויק עם עוגנים | התחלה לא ידועה (עשרות מ״ש), השהיית codec ודגימה מחדש |
| התקפות וגבוהים (העוקב משתמש עד 10 kHz) | בלי אובדן | פסיכו־אקוסטי, מטשטש טרנזיינטים |
| גודל לשעה | **345.6 MB** ב־48k, ו־317.5 MB ב־44.1k | 21.6 MB (`AUDIO_BPS`, `recordings.ts:106`) |
| CPU בזמן נגינה | המרה ל־Int16 בלבד | מקודד ב־thread של הדפדפן |

הנתונים נועדו למדידת ספים, ולכן הדיוק חשוב יותר מהמקום. Opus לא נדרש ב־v1. שאלה לבעלים ש־1.

**רשומת טייק (`CaptureTake`):**

```ts
{ id, sessionId, startedAt /* ISO */, durationMs,
  audio: { sr, frames, chunks /* מספר מקטעי pcm */, frame0Perf /* perf של דגימה 0 לפי העוגנים */,
           anchors: [frame, contextTime, perfMs][], baseLatency, outputLatency, trackLatency?, gaps: [frame, lost][] },
  midi: { device, octave, pedalInvert,
          events: { perf: number; raw: [status, d1, d2]; note?: number /* אחרי האוקטבה */ }[] },   // note on/off, CC (64, 66, 67, 4), bend
  score: { screen: 'drill' | 'wait' | 'rubato', kind, itemId?, pieceId?, libId?, stage?, pre?, hand?: 'R' | 'L',
           from?, to?, bpm?, key?, zeroPerf?, latencyMs /* cal.latencyMs שהטייק הפעיל */, outcome?: { acc?, verdict?, stops? } },
  device: { micId, micLabel, sampleRate, headphones /* Settings.headphones, progress.ts:453 */, audioOutput,
            midiSound /* Settings.midiSound: הצליל של האפליקציה ברמקול, App.tsx:1088 */, ua },
  blanks: { kind: 'click' | 'band' | 'live' | 'toni' | 'speech'; from: number; to: number }[],  // perf ms, זמן שמיעה
  appOutRms?: Uint8Array /* מעטפת הפלט של האפליקציה, 20 Hz */,
  align?: { lagMs, peakRatio, nOn }, ended: 'done' | 'aborted' | 'hidden' | 'lost-midi' }
```

**חלונות השתקה (blanks) של קולות האפליקציה עצמה:**
- ב־`piano.ts` מוסיפים `setOutputLog(fn | null)`. הוא נקרא מ־`perc` (קליקים, וזמני השמיעה מ־`heardAt`, כמו `onScheduled` ב־2214), מ־`play` (הלהקה) ומ־`liveNote` (הצליל החי של ה־MIDI).
- Toni: מ־`say` ומ־`speaking()` ב־`tts.ts:94`, התחלה וסוף.
- כרשת ביטחון: `AnalyserNode` על ה־master (`piano.ts:1240`) שנדגם ב־20 Hz ונשמר כ־`appOutRms`.
- את חלונות ההשתקה **לא מפעילים על האודיו**. הם נשמרים, וה־harness משתמש בהם, כמו `blankedAt` ב־`clickBlank.ts:6–12`.

**אחסון:**
- מסד IndexedDB חדש בשם **`toneturn-capture`**, נפרד מ־`toneturn-recordings`. כך התקציב של "ההקלטות שלי" (`recordings.ts:91–93`) לא נפגע, ומחיקה של הכול נקייה.
- Stores: `sessions`, `takes`, `pcm` (המפתח `[takeId, seq]`, מקטע `ArrayBuffer` של 5 שניות, 480 KB ב־48k), ו־`meta`.
- המקטעים נכתבים בזמן הטייק, טרנזקציה אחת לכל מקטע.
- **תקרה:** `CAPTURE_CAP = 2 GB` (כ־5.8 שעות ב־48k). לפני כל טייק מוחקים סשנים שלמים, הישן ראשון, עד שיש מקום לחצי שעה. אסור לגעת בסשן הפתוח.
- **מגן נוסף:** אם `navigator.storage.estimate()` מראה שנשארו פחות מ־500 MB פנויים, הלכידה נעצרת ומוצגת שורה בהגדרות. כשל `quota` באמצע טייק מסמן את הטייק `ended: 'aborted'`, ומה שכבר נכתב נשמר.
- **שימוש:** `captureUsage()` מחזיר בתים, שעות, סשנים וטייקים, ומחשב לפי `frames × 2`. אין צורך לסרוק את ה־blobs.
- **סבב איפוס (fresh start)** לא נוגע במסד הזה. זה מידע, לא התקדמות.

## 4. ההגדרות

**מיקום:** קבוצת הפרטיות, כרטיס חדש `PracticeCaptureSettings` מתחת ל־`RecordingSettings` (`SettingsScreen.tsx:460–463`). הסגנון זהה לכרטיס של "ההקלטות שלי" (`Recordings.tsx:1300–1334`): `set-card`, `toggle-row`, `field-hint`, כפתורים קטנים.

**המתג:** `Settings.practiceCapture?: boolean`, ברירת מחדל `undefined`, כלומר כבוי. הוא מתווסף ל־`DEVICE_SETTINGS` (`progress.ts:645–650`), ולכן לא מסתנכרן לענן.

| מפתח | עברית | English |
|---|---|---|
| מתג | הקלטת מיקרופון בזמן נגינה ב־MIDI | Record the microphone while I play MIDI |
| רמז | לשיפור ההאזנה במיקרופון. רק בזמן טייק עם מקלדת, נשמר רק במכשיר הזה, לא נשלח לשום מקום. | To improve microphone listening. Only during a keyboard take; kept on this device only, never sent anywhere. |
| שורת שימוש | {h} שעות · {mb} MB · {n} טייקים (עד {cap} GB, הישן נמחק ראשון) | {h} h · {mb} MB · {n} takes (up to {cap} GB, oldest removed first) |
| מחיקה | למחוק את כל הקלטות הנתונים | Delete all data recordings |
| אישור | למחוק {n} טייקים ({mb} MB)? אי אפשר לבטל. | Delete {n} takes ({mb} MB)? This can't be undone. |
| ייצוא | לייצא לקובץ zip | Export as a zip file |
| נכשל, אין מקום | הלכידה נעצרה: אין מספיק מקום במכשיר. | Capture paused: not enough space on this device. |
| מחוון | מקליט לנתונים | Recording data |

**מחיקת הכול:** `indexedDB.deleteDatabase('toneturn-capture')` אחרי אישור. אם הלכידה רצה, היא נעצרת קודם.

**ייצוא:**
- **הורדה בלבד** (`URL.createObjectURL` ו־`<a download>`). לא משתמשים ב־`shareOrDownload` (`RecPlaylists.tsx:123–131`), כי הוא מנסה קודם `navigator.share`, וגיליון שיתוף עלול להעלות את הקובץ לענן.
- הקובץ נבנה בהזרמה, מקטע אחרי מקטע (`zipParts`), עם `Blob` מחלקים, כדי לא להחזיק 2 GB בזיכרון.
- אם הקובץ גדול מ־1 GB, אפשר לבחור לייצא "רק סשנים מ־…" (רשימת סשנים עם תיבות סימון).

## 5. פרטיות ובטיחות

- **מחוון:** כל עוד הזרם פתוח מוצגים נקודה אדומה קטנה והתווית "מקליט לנתונים". זו גלולה קבועה ש־App מצייר לפי `captureState()`, בסגנון minimal (לא כפתור ענק). כשהזרם פתוח אבל אין טייק, הנקודה חלולה.
- **מתג כבוי = אין `getUserMedia`.** הבדיקה נעשית בכל `armCapture()` ובכל תחילת טייק. כיבוי באמצע טייק סוגר מיד את הזרם, **ומוחק** את הטייק הפתוח.
- **Page hide:** `visibilitychange` (hidden) או `pagehide` עוצרים, סוגרים את הזרם ושומרים את מה שנכתב עם `ended: 'hidden'`. החזרה לדף לא פותחת מחדש עד הטייק הבא.
- **בלי רשת:**
  - המודולים `practiceCapture*.ts` ו־`storage/capture.ts` לא מייבאים מ־`src/cloud`.
  - אין בהם `fetch`, `XMLHttpRequest`, `sendBeacon` או `WebSocket` (נבדק ב־unit, סעיף 7).
  - לא נכתבת שום שורת `emitDetail` ולא שום מונה לשרת.
- **ניתוק MIDI** (`watchMidiLoss`): הטייק נגמר עם `ended: 'lost-midi'`.

## 6. ביצועים

**העיקרון:** ההקלטה לא נוגעת בנתיב של ה־MIDI או של הצליל.
- המאזין רק דוחף לתוך מערך: O(1), בלי הקצאה של אובייקטים גדולים.
- ההקלטה רצה ב־`AudioContext` נפרד מזה של הפסנתר.
- ה־worklet שולח `Float32Array` מועבר כל 4096 דגימות. ההמרה ל־Int16 ב־main נמשכת בערך 0.05 מ״ש.
- הכתיבה ל־IDB היא אסינכרונית, פעם ב־5 שניות.
- הקורלציה רצה רק בזמן סרק, אחרי הטייק.

**תקציב, נמדד בלפטופ של הבעלים ובדף `Diagnostics` (שורה חדשה):**

| מדד | תקציב |
|---|---|
| p95 של `performance.now() − e.timeStamp` אצל המאזין האחרון ב־`midi.onNote`, דלוק מול כבוי | תוספת ≤ 0.2 מ״ש |
| `PerformanceObserver('longtask')` בזמן טייק | אפס משימות ארוכות ש־practiceCapture אחראי להן |
| פערים ב־worklet (`gaps`) | 0 בטייק רגיל |
| זיכרון | ≤ 3 MB (טבעת ומקטע פתוח) |

אם התקציב נשבר בזמן אמת (מדד ממוצע נע ב־`Diagnostics`), הלכידה נכבית לסשן הזה ונרשמת סיבה.

## 7. בדיקות

**Unit (vitest):**
- `mapFrames`: התאמה ליניארית על עוגנים, כולל סחיפה סינתטית של 50 ppm.
- `alignLag`: אודיו סינתטי של התקפות עם השהיה ידועה (17, 43, 88 מ״ש) ורעש. נדרש למצוא את ההשהיה בטווח ±2 מ״ש. פחות מ־8 התקפות: לא מיושר.
- `sessionOf`: פער של 20 דקות, החלפת מיקרופון או sr פותחים סשן חדש.
- `capPlan`: מחיקה של הישן ראשון לפי סשנים שלמים, בלי לגעת בסשן הפתוח.
- `wavHeader`.
- כתיבת הייצוא: zip עם `manifest.json`, ושני סשנים שנפתחים נכון.
- מחיקת הכול.
- `memory` store עם `quota` (בתבנית של `memoryRecordingStore`, `recordings.ts:251`).
- **שמירה על פרטיות:** קריאת קבצי המקור של המודולים. אין בהם `fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, ואין import מ־`cloud/`.

**E2E (Playwright):**
- מיקרופון מזויף מ־`playwright.config.ts:17` (`--use-fake-device-for-media-stream`) ו־MIDI stub כמו ב־`e2e/anyNote.spec.ts:18–20`.
- `e2e/practiceCapture.spec.ts`:
  1. מתג כבוי ושלושה טייקים של `scales-1` ב־MIDI: `getUserMedia` (עם spy) נקרא 0 פעמים, ואין מסד `toneturn-capture`.
  2. מתג דלוק: המחוון גלוי, נוצר טייק אחד ב־IDB, `frames ≈ durationMs × sr / 1000 ± 10%`, ומספר אירועי ה־MIDI שווה למספר שהוזרק.
  3. `document.dispatchEvent(visibilitychange)` עם hidden: הזרם נסגר (כל ה־tracks במצב `ended`) והטייק מסומן `hidden`.
  4. ייצוא: נבדק שם הקובץ שירד, ושב־`manifest.json` יש את הסשן.
  5. מחיקת הכול: השימוש מתאפס.
  6. **רשת:** `page.on('request')` בזמן טייק עם לכידה. אף בקשה לא יוצאת מחוץ ל־origin מעבר לבסיס של טייק בלי לכידה, ואף בקשה לא נושאת `audio/` או גוף גדול מ־10 KB.
  7. WaitMode במאמן היצירות: הטייק נושא `stage`, `pre` ו־`hand`.

**תזמון ה־MIDI לא משתנה:**
- באותו e2e מוזרקים 200 תווים עם `timeStamp = performance.now()`, פעם עם המתג דלוק ופעם כבוי.
- (א) המערך `played` שמגיע ל־`onDone` זהה בשני המצבים.
- (ב) p95 של עיכוב ה־dispatch שונה בפחות מ־1 מ״ש ב־CI. התקציב של 0.2 מ״ש נמדד ידנית בלפטופ (סעיף 6).

## 8. ייצוא ל־harness אופליין

`practice-capture-YYYYMMDD-HHMM.zip`, store-only:

```
manifest.json            { format: 'toneturn-practice-capture', version: 1, app, exportedAt, sessions: [{ id, startedAt, takes, aligned }] }
sessions/<sid>/session.json   { id, startedAt, device, align: { lagMs, mad, n, aligned }, takes: [tid] }
sessions/<sid>/<tid>.wav      PCM 16-bit, mono, sr המקורי
sessions/<sid>/<tid>.json     CaptureTake בלי pcm, ועם:
                              midi.events[].t = שניות מדגימה 0 של ה־wav = (perf − frame0Perf) / 1000 (ללא lag),
                              blanks[].from/to באותן שניות, score, device, anchors, align
```

**כללים ל־harness:**
- **הזמן של תו באודיו** = `t + lag/1000`. ברירת המחדל ל־`lag` היא `session.align.lagMs`. ה־harness רשאי ליישר מחדש מ־`anchors`, ולכן הנתונים הגולמיים נשמרים.
- **פיצול לבדיקה על נתונים שלא נראו:** לפי `sessionId` בלבד. כל הטייקים של סשן נמצאים באותו צד, גם יצירה שחוזרת בכמה סשנים. מומלץ להחזיק בצד את 20% הסשנים האחרונים לפי תאריך. אסור לכוונן ספים על סשנים אלה.
- טייקים עם `ended ≠ 'done'` או בסשן שלא מיושר נכנסים לקבוצה נפרדת.

## 9. סדר הבנייה

1. `storage/capture.ts` (מסד, תקרה, שימוש, מחיקה, ייצוא) ו־unit.
2. `pcmTap.worklet.js` ו־`speech/practiceCapture.ts` (זרם, עוגנים, מאזיני MIDI, page hide, מחוון), ו־`setOutputLog` ב־`piano.ts`.
3. נקודות המגע: `DrillTake`, `WaitMode`/`Pieces`, `RubatoTake`.
4. כרטיס ההגדרות, הקטלוגים בשתי השפות, שורה ב־`Diagnostics`.
5. e2e ומדידת התקציב בלפטופ. הכול מאחורי המתג, כבוי כברירת מחדל.

## 10. שאלות לבעלים

- **ש1. פורמט:** PCM (345 MB לשעה) או Opus (22 MB לשעה, תזמון פחות מדויק)? **המלצה:** PCM.
- **ש2. תקרה:** 2 GB (כ־6 שעות), והישן נמחק ראשון? **המלצה:** 2 GB. אפשר להעלות אחרי ייצוא ראשון.
- **ש3. הצליל של האפליקציה ברמקול** (`midiSound`) בזמן הלכידה: לכבות אוטומטית, כדי שהמיקרופון ישמע רק את הפסנתר? **המלצה:** לא לכבות, ולתעד אותו בטייק. מומלץ לבעלים לנגן לפחות חלק מהסשנים עם `midiSound` כבוי, כי כך המיקרופון מקבל אות נקי של הפסנתר.
