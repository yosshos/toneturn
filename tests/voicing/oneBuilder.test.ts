// One voicing builder (SPEC-VOICING-ENGINE, owner rule: one shared engine per concern, no old layer). Every piano voicing
// the app generates is built in src/engine/voicing/ (build.ts and the build*.ts files it re-exports); no engine file
// outside it defines a voicing-construction function. The allow-list below holds what is not a piano builder (guitar
// and bass fretboard shapes wait for their course pass; readers and graders that only judge a voicing) and the piano
// builders not yet moved (ear stimuli and a few drill helpers). The list only shrinks: an entry whose function is gone
// fails until it is deleted here, and a new builder outside voicing/ fails until it moves in.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..', '..', 'src');
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
});
/** A function whose name says it builds a voicing (a function declaration or a const arrow / function expression). */
const NAME = /(?:oicing|ootless|[Ss]hell|uideTone|[Cc]loseTriad|[Dd]rop[23]|uartal|^close(?:Up|Near|Chord|From|Shapes|Triads?|Voic)|^voiceNear$|^nearVoicing$|^voiceAll$|^planShells$|^planCadence$|^cadenceBass$|^stackUp$)/;
const DEF = /^\s*(?:export\s+)?(?:function\s+([A-Za-z0-9_]+)\s*[<(]|const\s+([A-Za-z0-9_]+)\s*(?::[^=]+)?=\s*(?:\([^)]*\)|[A-Za-z0-9_]+)\s*(?::[^=]+)?=>|const\s+([A-Za-z0-9_]+)\s*=\s*function\b)/;

/** file (relative to src, forward slashes) : function name -> why it stays outside voicing/ */
const ALLOW: Record<string, string> = {
  // guitar and bass shapes on a fretboard (strings and frets, not piano keys): their own course pass
  'engine/drills/guitar.ts:drop2Voicings': 'guitar',
  'engine/drills/guitar.ts:shell': 'guitar',
  'engine/drills/guitar.ts:nearestVoicing': 'guitar',
  'engine/drills/guitarEar.ts:voicing': 'guitar',
  'engine/drills/guitarEar.ts:shellOn': 'guitar',
  'engine/drills/guitarJazz.ts:shellAt': 'guitar',
  'engine/drills/guitarJazz.ts:setVoicings': 'guitar',
  'engine/drills/guitarJazzStart.ts:bluesShells': 'guitar',
  'engine/drills/headDrills.ts:drop2Cached': 'guitar',
  'engine/drills/headDrills.ts:guitarVoicing': 'guitar',
  'engine/drills/cadenceLibrary.ts:plainVoicings': 'guitar',
  'engine/fretboard.ts:triadVoicings': 'guitar',
  'engine/fretboard.ts:dropVoicing': 'guitar',
  'engine/drills/bassEar.ts:voicing': 'bass',
  'engine/drills/bassNiche2.ts:shell37': 'bass',
  // readers and graders: they judge or read a voicing, they build none
  'engine/improv/stageMeasure.ts:heldVoicings': 'reader (which played notes are held chords)',
  'engine/compByEar.ts:isVoicingOf': 'reader',
  'engine/drills/analyze.ts:pairVoicingMisses': 'reader',
  'engine/drills/cadenceLibrary.ts:isDrop2': 'reader',
  'engine/drills/cadenceLibrary.ts:isDrop3': 'reader',
  'engine/drills/ctFreeAnalyze.ts:voicingsOf': 'reader',
  'engine/drills/typeInstruction.ts:voicingClassOf': 'reader',
  'engine/drills/voiceLead.ts:gradeVoicings': 'reader',
  'engine/drills/voiceLeadAnalyze.ts:voicingsOfTake': 'reader',
  'engine/instGames.ts:judgeVoicing': 'reader',
  'engine/perform.ts:checkVoicing': 'reader',
  'engine/perform.ts:hasGuideTones': 'reader',
  'engine/progGrid.ts:voicingPcs': 'reader',
  'engine/drills/generate.ts:guideShellsOf': 'reader',
  'engine/drills/voicePlan.ts:guideShells': 'reader',
  'engine/drills/generate.ts:genVoicingChords': 'drill generator (calls the builders)',
  'engine/drills/generate.ts:genVoicings': 'drill generator (calls the builders)',
  'engine/drills/tpairDrills.ts:voicingDrill': 'drill generator (calls the builders)',
  'engine/instGames.ts:voicingItem': 'game item',
  'engine/instGames.ts:voicingSize': 'game item',
  'engine/instGames.ts:newVoicingRun': 'game item',
  'engine/instGames.ts:isVoicingRun': 'game item',
  'engine/instGames.ts:voicingAt': 'game item',
  'engine/instGames.ts:voicingAnswer': 'game item',
  'engine/instGames.ts:voicingTick': 'game item',
  'engine/instGames.ts:voicingResult': 'game item',
  'engine/topicsAdvGames.ts:voicingStim': 'stimulus wrapper (plays given pitches)',
  'engine/topicsJazzEar.ts:rootlessStim': 'stimulus wrapper (plays given pitches)',
  'engine/topicsJazzEar.ts:rootless251Stim': 'stimulus wrapper (plays given pitches)',
  'engine/compCaller.ts:guideTones': 'reader (guide-tone pitch classes for the comp grader)',
  'engine/rotation.ts:guideTones': 'reader (guide-tone pitch classes for the RBI logic check)',
  'engine/encore/shells.ts:canShell': 'lick wrapper (calls ledShells)',
  'engine/encore/shells.ts:shellLh': 'lick wrapper (calls ledShells)',
  'engine/encore/shells.ts:withShells': 'lick wrapper (calls ledShells)',
  'engine/drills/generate.ts:lineShells': 'wrapper (calls rootGuideShells)',
  'engine/instGames.ts:voicingExample': 'game item (the answer shown)',
  'engine/reharmRules.ts:drop2Vectors': 'reader (interval vectors for the reharm rule check)',
};
/** Piano builders not yet moved into voicing/ (ear stimuli and drill helpers): the next passes move them; only shrinks. */
const PENDING: Record<string, string> = {
  'engine/drills/dimColours.ts:closeFrom': 'drill helper',
  'engine/drills/dimColours.ts:dimVoicing': 'drill helper',
  'engine/drills/dimColours.ts:drop2': 'drill helper (wraps dropVoicing)',
  'engine/drills/tpairDrills.ts:closeTriadsIn': 'drill helper',
  'engine/drills/voiceLead.ts:closeShapes': 'voice-leading drill candidates',
  'engine/drills/voiceLeadDrills.ts:firstVoicing': 'voice-leading drill',
  'engine/triadPairs.ts:closeTriadNear': 'triad pairs',
  'engine/triadPairs.ts:closeTriadLed': 'triad pairs',
  'engine/jazz.ts:jazzVoicing': 'jazz chord voicing',
  'engine/elevator.ts:floorVoicing': 'ear stimulus',
  'engine/symmetry.ts:triadVoicing': 'ear stimulus',
  'engine/theoryPlay.ts:voicingSets': 'theory play',
  'engine/topicsEar.ts:setVoicing': 'ear stimulus',
  'engine/topicsEarStart.ts:topVoicing': 'ear stimulus',
  'engine/topicsHarmony2.ts:closeChord': 'ear stimulus',
  'engine/topicsHarris2.ts:nearVoicing': 'ear stimulus',
  'engine/topicsJazzEar.ts:rootless251': 'ear stimulus',
  'engine/topicsJazzEar.ts:shell': 'ear stimulus',
  'engine/topicsJazzEar.ts:ustVoicing': 'ear stimulus',
  'engine/topicsPianoJazz.ts:stackUp': 'theory question (a second stackUp)',
  'engine/topicsVoiceLeadEar.ts:drop2': 'ear stimulus (wraps dropVoicing)',
  'engine/topicsVoiceLeadEar.ts:rootPositionVoicings': 'ear stimulus',
  'engine/topicsVoiceLeadEar.ts:smoothVoicings': 'ear stimulus',
  'engine/topicsWritten.ts:voicings': 'written theory',
  'engine/whichBrother.ts:brotherVoicing': 'ear stimulus',
  'engine/whichBrother.ts:dimMoveVoicings': 'ear stimulus',
  'engine/whichBrother.ts:dimVoicing': 'ear stimulus',
  'engine/whichBrother.ts:tonicVoicing': 'ear stimulus',
};

function found(): string[] {
  const out: string[] = [];
  for (const f of files(SRC)) {
    const rel = relative(SRC, f).split(sep).join('/');
    if (rel.startsWith('engine/voicing/') || rel.startsWith('ui/')) continue;
    for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = DEF.exec(line);
      const name = m && (m[1] ?? m[2] ?? m[3]);
      if (name && NAME.test(name)) out.push(`${rel}:${name}`);
    }
  }
  return [...new Set(out)].sort();
}

describe('one voicing builder (src/engine/voicing/)', () => {
  const hits = found();
  it('no voicing-construction function outside voicing/ that is not allow-listed', () => {
    expect(hits.filter((h) => !(h in ALLOW) && !(h in PENDING))).toEqual([]);
  });
  it('the allow-list only shrinks: every entry still exists', () => {
    expect([...Object.keys(ALLOW), ...Object.keys(PENDING)].filter((k) => !hits.includes(k))).toEqual([]);
  });
  it('the moved builders are gone from their old files', () => {
    const src = (f: string) => readFileSync(join(SRC, f), 'utf8');
    const gone: [string, RegExp][] = [
      ['engine/band.ts', /\bfunction (rootless|closeVoicings|guideTones|voiceLead)\b/],
      ['engine/chordBuilder.ts', /\bfunction closeVoicings\b/],
      ['engine/charts.ts', /\bfunction voicing\b/],
      ['engine/drills/chartDrills.ts', /\bfunction (shellCands|rootlessCands|planShells|twoHandCands|upperParts|voiceCands|voice|voiceAll|roles|fourTones|place|stackUp)\b/],
      ['engine/drills/ctxDrills.ts', /\bfunction dimVoicing\b|\brootless7b9\s*=/],
      ['engine/drills/generate.ts', /\bfunction (cadenceVoicing|planCadence|cadenceBass|shellsFor|voiceNear|closeUp|sixDrop|parallelsBetween|vlDistance)\b/],
      ['engine/drills/soloPianoDrills.ts', /\bfunction compVoicings\b/],
      ['engine/drills/keysFirst.ts', /\bfunction popVoicings\b/],
      ['engine/drills/latinStyles.ts', /\bfunction (voicings|voicings0|placements)\b/],
      ['engine/encore/shells.ts', /\bfunction shellsFor\b/],
      ['engine/bebopVocab.ts', /\bfunction compShells\b/],
      ['engine/instGames.ts', /\bfunction compVoicing\b/],
      ['engine/drills/harmLadder.ts', /\bdrop2Of\b|\bfunction closeNear\b/],
      ['engine/drills/tpairDrills.ts', /\bfunction shell\b/],
      ['engine/soloPiano.ts', /\bfunction (bpShell|shellA|shellB|guideShell|rootless|strideChord|sharedCandidates|sharedVoicing|nearestTo)\b/],
    ];
    expect(gone.filter(([f, re]) => re.test(src(f))).map(([f]) => f)).toEqual([]);
  });
});
