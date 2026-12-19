// Every screen's stylesheet, in the cascade order the single-bundle build gave them (zoom-out D/E code split).
// The screens now load on demand (src/ui/lazyScreens.ts), but their CSS must not: a sheet that arrived with its chunk
// would land after studio*.css and win rules it used to lose. main.tsx imports this file exactly where App's tree
// used to pull these sheets in, so the built CSS is the same file as before. A new stylesheet imported by a screen
// belongs here too, at the place its first importer reaches it (tests/lazyScreens.test.ts checks the list).
import './encore.css';
import './teachphrase.css';
import './licks.css';
import './paper.css';
import './paper-motion.css';
import './tiers.css';
import './setupsheet.css';
import './inputcheck.css';
import './recordings.css';
import './progress-time.css';
import './toni.css';
import './progress-overview.css';
import './recordings2.css';
import './practice3.css';
import './paper-sheets.css';
import './install.css';
import './badges.css';
import './measure.css';
import './theoryhelp.css';
import './classical.css';
// a learned piece's variants (PieceVariants.tsx, LBC §6.4)
import './pieceVariants.css';
import './creator.css';
import './community.css';
import './itempage.css';
import './kitread.css';
import './reharm.css';
import './newgames.css';
import './repertoire.css';
import './tunePage.css';
import './todaypm.css';
import './drumGames.css';
import './safety.css';
import './partner/depth.css';
import './rotation.css';
import './challenges.css';
import './gifts.css';
import './mysong.css';
import './voicecourse.css';
import './singlane.css';
import './grid.css';
import './euclid.css';
import './advgames.css';
import './todayplan.css';
import './chordfinder.css';
import './chordbuilder.css';
import './games3.css';
import './rush.css';
import './transcribe.css';
import './bhtime.css';
import './riffecho.css';
import './instgames.css';
import './voicegames.css';
import './beginnergames.css';
import './tonnetz.css';
import './polylock.css';
import './opener.css';
import './progress-levels.css';
// SPEC-MULTI-TRACK: the track table, radars, hero blocks, What's next cards, the picker and the lead line (TrackParts.tsx)
import './track-parts.css';
// the skeleton a lazy screen shows while its chunk loads (ScreenBoundary)
import './skeleton.css';
// Report a problem (the sheet and its edge tab; ReportProblem.tsx)
import './report.css';
// the level-progress bars (LevelBar.tsx: Drills, the piece coach, session exit, Progress)
import './level-bar.css';
import './ui/session/frame.css';
// the take's presentation modes: the keyboard diagram, the name card, the ear card (KeysDiagram.tsx)
import './keysdiagram.css';
// Sing Your Line: the take, the levels sheet, its Improvise tile and games-card chip (SingLine.tsx, SingLineTile.tsx)
import './singline.css';
