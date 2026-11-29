// Spoken answers in every offered language (engine/speechLocale.ts): transcript → parsed answer, per locale and
// answer type, including common recognizer spellings (no accents, homophones, polite endings).
import { describe, expect, it } from 'vitest';
import { localizeTranscript, recognizerTag, LOCALIZED_SPEECH, type InputNaming } from '../src/engine/speechLocale';
import {
  parseCadence,
  parseDegree,
  parseDegreeSequence,
  parseInterval,
  parseInversion,
  parseMode,
  parseNoteName,
  parseNoteNameSequence,
  parseProgression,
  parseQuality,
  parseRunMaterial,
  parseRunShape,
  parseSeventh,
  parseTrueFalse,
  type ParseResult,
} from '../src/engine/parser';
import { parseAnswer } from '../src/game/content';
import type { Question } from '../src/engine/lesson';
import { LOCALES, type LocaleCode } from '../src/i18n/locales';
import { inputNamingFor } from '../src/storage/progress';
import { matchOption } from '../src/engine/intakeVoice';

const val = <T,>(r: ParseResult<T>) => (r.kind === 'answer' ? r.value : r.kind === 'command' ? `cmd:${r.command}` : r.kind);
const note = (t: string, lang: LocaleCode, naming: InputNaming) => {
  const r = parseNoteName(localizeTranscript(t, lang, 'notes', naming), naming === 'german' ? 'letter' : naming);
  return r.kind === 'answer' ? `${r.value.letter}${r.value.acc}` : r.kind;
};
const music = <T,>(parse: (s: string) => ParseResult<T>) => (t: string, lang: LocaleCode) => val(parse(localizeTranscript(t, lang, 'music')));
const tf = (t: string, lang: LocaleCode) => val(parseTrueFalse(localizeTranscript(t, lang, 'tf')));
const degree = music(parseDegree);
const interval = music(parseInterval);
const quality = music(parseQuality);
const seventh = music(parseSeventh);
const cadence = music(parseCadence);
const inversion = music(parseInversion);
const shape = music(parseRunShape);
const material = music(parseRunMaterial);
const seq = music(parseDegreeSequence);
const prog = music(parseProgression);
const MODES = ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian', 'harmonic-minor', 'melodic-minor'];
const mode = (t: string, lang: LocaleCode) => val(parseMode(localizeTranscript(t, lang, 'music'), MODES));

describe('recognizer language', () => {
  it('every locale has a BCP 47 tag; ja and ko carry the region', () => {
    expect(LOCALES.map((l) => recognizerTag(l.code))).toEqual(['he-IL', 'en-US', 'es', 'pt-BR', 'fr', 'de', 'it', 'ja-JP', 'ko-KR', 'zh-CN']);
  });
  it('every language but Hebrew and English has a vocabulary', () => {
    expect(LOCALIZED_SPEECH.sort()).toEqual(['de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'zh']);
  });
  it('Hebrew and English pass through unchanged', () => {
    for (const t of ['B flat', 'סי במול', 'major third', 'one more time', 'חמש', 'lo no']) {
      for (const d of ['notes', 'tf', 'music'] as const) {
        expect(localizeTranscript(t, 'en', d)).toBe(t);
        expect(localizeTranscript(t, 'he', d)).toBe(t);
      }
    }
  });
});

describe('note names', () => {
  it.each([
    // Spanish / Portuguese / French / Italian: fixed-do solfège
    ['es', 'Si bemol', 'B-1'], ['es', 'fa sostenido', 'F1'], ['es', 'Sol', 'G0'], ['es', 'Re', 'D0'], ['es', 'mib', 'E-1'], ['es', 'Do#', 'C1'], ['es', 'la bemol', 'A-1'],
    ['pt', 'Si bemol', 'B-1'], ['pt', 'fá sustenido', 'F1'], ['pt', 'Ré', 'D0'], ['pt', 'dó', 'C0'], ['pt', 'lá', 'A0'],
    ['fr', 'si bémol', 'B-1'], ['fr', 'Fa dièse', 'F1'], ['fr', 'ré', 'D0'], ['fr', 'ut', 'C0'], ['fr', 'mi bemol', 'E-1'], ['fr', 'Sol dièze', 'G1'],
    ['it', 'si bemolle', 'B-1'], ['it', 'fa diesis', 'F1'], ['it', 'Re', 'D0'], ['it', 'sol', 'G0'], ['it', 'mi bemolle', 'E-1'],
    // Japanese / Korean / Chinese in solfège naming
    ['ja', 'シ♭', 'B-1'], ['ja', 'ファ', 'F0'], ['ja', 'ソ', 'G0'], ['ja', 'シのフラット', 'B-1'], ['ja', 'ドシャープ', 'C1'],
    ['ko', '시 플랫', 'B-1'], ['ko', '파샵', 'F1'], ['ko', '솔', 'G0'],
    ['zh', '降西', 'B-1'], ['zh', '西', 'B0'], ['zh', '发', 'F0'], ['zh', '唆', 'G0'],
  ])('%s solfège: %s → %s', (lang, t, v) => expect(note(t, lang as LocaleCode, 'solfege')).toBe(v));

  it.each([
    // German letters: H = B natural, B = B flat, -is sharp, -es flat
    ['H', 'B0'], ['B', 'B-1'], ['Cis', 'C1'], ['Fis', 'F1'], ['Gis', 'G1'], ['Es', 'E-1'], ['As', 'A-1'], ['Des', 'D-1'], ['Ges', 'G-1'], ['Ais', 'A1'],
    ['hes', 'B-1'], ['Ha', 'B0'], ['das ist ein Fis', 'F1'], ['C', 'C0'], ['G', 'G0'], ['Bb', 'B-1'], ['E', 'E0'],
  ])('de: %s → %s', (t, v) => expect(note(t, 'de', 'german')).toBe(v));

  it.each([
    // letter naming as each recognizer writes the spoken letters
    ['ja', 'シー', 'C0'], ['ja', 'ビーフラット', 'B-1'], ['ja', 'エフシャープ', 'F1'], ['ja', 'イー', 'E0'], ['ja', 'Bフラット', 'B-1'], ['ja', '変ロ', 'B-1'], ['ja', '嬰ヘ', 'F1'], ['ja', 'ハ音', 'C0'], ['ja', 'ジーです', 'G0'],
    ['ko', '씨', 'C0'], ['ko', '비 플랫', 'B-1'], ['ko', '에프 샵', 'F1'], ['ko', '이', 'E0'], ['ko', '에이', 'A0'], ['ko', '내림나', 'B-1'], ['ko', '올림바', 'F1'], ['ko', 'B플랫', 'B-1'], ['ko', '지', 'G0'],
    ['zh', '降B', 'B-1'], ['zh', '升F', 'F1'], ['zh', 'bE', 'E-1'], ['zh', '#C', 'C1'], ['zh', 'C', 'C0'], ['zh', 'B降', 'B-1'], ['zh', '是降E', 'E-1'],
    ['es', 'be bemol', 'B-1'], ['es', 'efe sostenido', 'F1'], ['es', 'C', 'C0'], ['it', 'bi bemolle', 'B-1'], ['fr', 'B bémol', 'B-1'],
  ])('%s letters: %s → %s', (lang, t, v) => expect(note(t, lang as LocaleCode, 'letter')).toBe(v));

  it('sequences keep their order', () => {
    expect(val(parseNoteNameSequence(localizeTranscript('do mi sol', 'es', 'notes', 'solfege'), 'solfege'))).toBe('C0.E0.G0');
    expect(val(parseNoteNameSequence(localizeTranscript('si bémol fa', 'fr', 'notes', 'solfege'), 'solfege'))).toBe('B-1.F0');
    expect(val(parseNoteNameSequence(localizeTranscript('B Es F', 'de', 'notes', 'german'), 'letter'))).toBe('B-1.E-1.F0');
    expect(val(parseNoteNameSequence(localizeTranscript('ドミソ', 'ja', 'notes', 'solfege'), 'solfege'))).toBe('C0.E0.G0');
    expect(val(parseNoteNameSequence(localizeTranscript('도미솔', 'ko', 'notes', 'solfege'), 'solfege'))).toBe('C0.E0.G0');
  });
  it('a pronoun is not a note (Spanish "me" is not E)', () => {
    expect(note('me', 'es', 'solfege')).toBe('unrecognized');
    expect(note('dímelo otra vez', 'es', 'solfege')).toBe('command');
  });
  it('commands inside a note answer', () => {
    expect(val(parseNoteName(localizeTranscript('otra vez', 'es', 'notes', 'solfege'), 'solfege'))).toBe('cmd:repeat');
    expect(val(parseNoteName(localizeTranscript('noch mal', 'de', 'notes', 'german'), 'letter'))).toBe('cmd:repeat');
    expect(val(parseNoteName(localizeTranscript('もう一回', 'ja', 'notes', 'letter'), 'letter'))).toBe('cmd:repeat');
  });
});

describe('scale degrees (numbers, never movable do)', () => {
  it.each([
    ['es', 'cinco', 5], ['es', 'uno', 1], ['es', 'la quinta', 5], ['es', 'tres', 3], ['es', 'siete', 7], ['es', 'un', 1], ['es', 'grado cuatro', 4], ['es', 'la tónica', 1],
    ['pt', 'cinco', 5], ['pt', 'dois', 2], ['pt', 'três', 3], ['pt', 'seis', 6], ['pt', 'meia', 6], ['pt', 'um', 1],
    ['fr', 'cinq', 5], ['fr', 'deux', 2], ['fr', 'la quinte', 5], ['fr', 'un', 1], ['fr', 'sept', 7], ['fr', 'six', 6], ['fr', 'quatre', 4],
    ['it', 'cinque', 5], ['it', 'due', 2], ['it', 'tre', 3], ['it', 'sei', 6], ['it', 'uno', 1], ['it', 'sette', 7],
    ['de', 'fünf', 5], ['de', 'funf', 5], ['de', 'eins', 1], ['de', 'zwei', 2], ['de', 'zwo', 2], ['de', 'die Fünfte', 5], ['de', 'sieben', 7], ['de', 'Stufe drei', 3],
    ['ja', '五', 5], ['ja', '5', 5], ['ja', 'ご', 5], ['ja', 'いち', 1], ['ja', 'さんです', 3], ['ja', 'なな', 7], ['ja', '5度', 5], ['ja', 'ファイブ', 5], ['ja', '第五', 5],
    ['ko', '오', 5], ['ko', '다섯', 5], ['ko', '일', 1], ['ko', '하나', 1], ['ko', '삼', 3], ['ko', '5', 5], ['ko', '다섯 번째', 5], ['ko', '칠', 7], ['ko', '오요', 5],
    ['zh', '五', 5], ['zh', '一', 1], ['zh', '五级', 5], ['zh', '第五级', 5], ['zh', '两', 2], ['zh', '三', 3], ['zh', '七', 7],
  ])('%s: %s → %s', (lang, t, v) => expect(degree(t as string, lang as LocaleCode)).toBe(v));

  it('a sound-alike from another language is not a number ("tu" is not "two")', () => {
    expect(degree('tu', 'fr')).toBe('unrecognized');
    expect(degree('fine', 'it')).toBe('unrecognized');
  });
  it('degree sequences and progressions', () => {
    expect(seq('uno tres cinco', 'es')).toBe('1-3-5');
    expect(seq('un trois cinq', 'fr')).toBe('1-3-5');
    expect(seq('une tierce', 'fr')).toBe('3');
    expect(degree('une quinte', 'fr')).toBe(5);
    expect(degree('una quinta', 'es')).toBe(5);
    expect(seq('eins drei fünf', 'de')).toBe('1-3-5');
    expect(seq('一三五', 'zh')).toBe('1-3-5');
    expect(seq('いち さん ご', 'ja')).toBe('unrecognized');
    expect(seq('일 삼 오', 'ko')).toBe('1-3-5');
    expect(prog('dos cinco uno', 'es')).toBe('ii-V-I');
    expect(prog('deux cinq un', 'fr')).toBe('ii-V-I');
    expect(prog('zwei fünf eins', 'de')).toBe('ii-V-I');
    expect(prog('二五一', 'zh')).toBe('ii-V-I');
    expect(prog('ii V I', 'ja')).toBe('ii-V-I');
    expect(prog('이 오 일', 'ko')).toBe('ii-V-I');
  });
  it('commands', () => {
    expect(degree('repite', 'es')).toBe('cmd:repeat');
    expect(degree('otra vez', 'es')).toBe('cmd:repeat');
    expect(degree('siguiente', 'es')).toBe('cmd:skip');
    expect(degree('encore une fois', 'fr')).toBe('cmd:repeat');
    expect(degree('ripeti', 'it')).toBe('cmd:repeat');
    expect(degree('de novo', 'pt')).toBe('cmd:repeat');
    expect(degree('nochmal', 'de')).toBe('cmd:repeat');
    expect(degree('weiter', 'de')).toBe('cmd:skip');
    expect(degree('もう一度', 'ja')).toBe('cmd:repeat');
    expect(degree('스킵', 'ko')).toBe('cmd:skip');
    expect(degree('다시', 'ko')).toBe('cmd:repeat');
    expect(degree('再来一次', 'zh')).toBe('cmd:repeat');
    expect(degree('跳过', 'zh')).toBe('cmd:skip');
    expect(degree('ayuda', 'es')).toBe('cmd:explain');
  });
});

describe('intervals', () => {
  it.each([
    ['es', 'tercera mayor', 'M3'], ['es', 'tercera', 'M3'], ['es', 'quinta justa', 'P5'], ['es', 'quinta', 'P5'], ['es', 'octava', 'P8'], ['es', 'tercera menor', 'unrecognized'],
    ['pt', 'terça maior', 'M3'], ['pt', 'quinta justa', 'P5'], ['pt', 'oitava', 'P8'], ['pt', 'terca menor', 'unrecognized'],
    ['fr', 'tierce majeure', 'M3'], ['fr', 'quinte juste', 'P5'], ['fr', "l'octave", 'P8'], ['fr', 'tierce mineure', 'unrecognized'],
    ['it', 'terza maggiore', 'M3'], ['it', 'quinta giusta', 'P5'], ['it', 'ottava', 'P8'], ['it', 'terza minore', 'unrecognized'],
    ['de', 'große Terz', 'M3'], ['de', 'grosse Terz', 'M3'], ['de', 'Terz', 'M3'], ['de', 'reine Quinte', 'P5'], ['de', 'Quinte', 'P5'], ['de', 'Oktave', 'P8'], ['de', 'kleine Terz', 'unrecognized'],
    ['ja', '長3度', 'M3'], ['ja', '長三度', 'M3'], ['ja', '完全5度', 'P5'], ['ja', '完全五度', 'P5'], ['ja', 'オクターブ', 'P8'], ['ja', '短3度', 'unrecognized'], ['ja', 'メジャーサード', 'M3'], ['ja', '8度', 'P8'],
    ['ko', '장3도', 'M3'], ['ko', '장 3도', 'M3'], ['ko', '완전5도', 'P5'], ['ko', '완전 오도', 'P5'], ['ko', '옥타브', 'P8'], ['ko', '단3도', 'unrecognized'],
    ['zh', '大三度', 'M3'], ['zh', '纯五度', 'P5'], ['zh', '八度', 'P8'], ['zh', '小三度', 'unrecognized'], ['zh', '纯八度', 'P8'],
  ])('%s: %s → %s', (lang, t, v) => expect(interval(t, lang as LocaleCode)).toBe(v));

  it('any interval class by name (tritone, augmented fourth, minor seventh …)', async () => {
    const { intervalClassOf } = await import('../src/engine/musicSpeech');
    const ic = (t: string, lang: LocaleCode) => intervalClassOf(localizeTranscript(t, lang, 'music'));
    expect(ic('cuarta aumentada', 'es')).toBe(6);
    expect(ic('quinta disminuida', 'es')).toBe(6);
    expect(ic('tritono', 'it')).toBe(6);
    expect(ic('septième mineure', 'fr')).toBe(10);
    expect(ic('sexta maior', 'pt')).toBe(9);
    expect(ic('übermäßige Quarte', 'de')).toBe(6);
    expect(ic('kleine Septime', 'de')).toBe(10);
    expect(ic('Tritonus', 'de')).toBe(6);
    expect(ic('増4度', 'ja')).toBe(6);
    expect(ic('短7度', 'ja')).toBe(10);
    expect(ic('トライトーン', 'ja')).toBe(6);
    expect(ic('감5도', 'ko')).toBe(6);
    expect(ic('단7도', 'ko')).toBe(10);
    expect(ic('增四度', 'zh')).toBe(6);
    expect(ic('三全音', 'zh')).toBe(6);
    expect(ic('小二度', 'zh')).toBe(1);
    expect(ic('大六度', 'zh')).toBe(9);
    expect(ic('segunda menor', 'es')).toBe(1);
    expect(ic('seconde majeure', 'fr')).toBe(2);
  });
});

describe('chord qualities', () => {
  it.each([
    ['es', 'mayor', 'maj'], ['es', 'menor', 'min'], ['es', 'disminuido', 'dim'], ['es', 'aumentado', 'aug'], ['es', 'acorde mayor', 'maj'], ['es', 'triste', 'min'],
    ['pt', 'maior', 'maj'], ['pt', 'menor', 'min'], ['pt', 'diminuto', 'dim'], ['pt', 'aumentado', 'aug'],
    ['fr', 'majeur', 'maj'], ['fr', 'mineur', 'min'], ['fr', 'diminué', 'dim'], ['fr', 'augmenté', 'aug'], ['fr', "c'est mineur", 'min'],
    ['it', 'maggiore', 'maj'], ['it', 'minore', 'min'], ['it', 'diminuito', 'dim'], ['it', 'aumentato', 'aug'],
    ['de', 'Dur', 'maj'], ['de', 'Moll', 'min'], ['de', 'vermindert', 'dim'], ['de', 'übermäßig', 'aug'], ['de', 'Durakkord', 'maj'], ['de', 'traurig', 'min'],
    ['ja', 'メジャー', 'maj'], ['ja', 'マイナー', 'min'], ['ja', '長三和音', 'maj'], ['ja', '短三和音', 'min'], ['ja', 'ディミニッシュ', 'dim'], ['ja', 'オーギュメント', 'aug'], ['ja', '長調', 'maj'], ['ja', 'マイナーです', 'min'],
    ['ko', '메이저', 'maj'], ['ko', '마이너', 'min'], ['ko', '장3화음', 'maj'], ['ko', '단화음', 'min'], ['ko', '디미니시', 'dim'], ['ko', '장조', 'maj'], ['ko', '단', 'min'], ['ko', '감', 'dim'],
    ['zh', '大三和弦', 'maj'], ['zh', '小三和弦', 'min'], ['zh', '减三和弦', 'dim'], ['zh', '增三和弦', 'aug'], ['zh', '大调', 'maj'], ['zh', '小', 'min'], ['zh', '大三', 'maj'],
  ])('%s: %s → %s', (lang, t, v) => expect(quality(t, lang as LocaleCode)).toBe(v));

  it.each([
    ['es', 'séptima mayor', 'maj7'], ['es', 'séptima de dominante', '7'], ['es', 'dominante', '7'], ['es', 'menor séptima', 'm7'], ['es', 'semidisminuido', 'm7b5'],
    ['pt', 'sétima maior', 'maj7'], ['pt', 'dominante', '7'], ['pt', 'menor com sétima', 'm7'], ['pt', 'meio diminuto', 'm7b5'],
    ['fr', 'septième majeure', 'maj7'], ['fr', 'septième de dominante', '7'], ['fr', 'mineur sept', 'm7'], ['fr', 'demi-diminué', 'm7b5'],
    ['it', 'settima maggiore', 'maj7'], ['it', 'settima di dominante', '7'], ['it', 'minore settima', 'm7'], ['it', 'semidiminuito', 'm7b5'],
    ['de', 'großer Septakkord', 'maj7'], ['de', 'Dominantseptakkord', '7'], ['de', 'Moll sieben', 'm7'], ['de', 'halbvermindert', 'm7b5'], ['de', 'Major Sieben', 'maj7'],
    ['ja', 'メジャーセブンス', 'maj7'], ['ja', 'ドミナントセブンス', '7'], ['ja', '属七', '7'], ['ja', 'マイナーセブン', 'm7'], ['ja', 'ハーフディミニッシュ', 'm7b5'],
    ['ko', '메이저 세븐', 'maj7'], ['ko', '도미넌트 세븐', '7'], ['ko', '딸림7화음', '7'], ['ko', '마이너 세븐', 'm7'], ['ko', '반감7화음', 'm7b5'],
    ['zh', '大七和弦', 'maj7'], ['zh', '属七和弦', '7'], ['zh', '大小七和弦', '7'], ['zh', '小七和弦', 'm7'], ['zh', '半减七和弦', 'm7b5'],
  ])('%s seventh: %s → %s', (lang, t, v) => expect(seventh(t, lang as LocaleCode)).toBe(v));
});

describe('yes / no', () => {
  it.each([
    ['es', 'sí', 'true'], ['es', 'si', 'true'], ['es', 'correcto', 'true'], ['es', 'verdadero', 'true'], ['es', 'no', 'false'], ['es', 'falso', 'false'], ['es', 'no es correcto', 'false'], ['es', 'no es verdad', 'false'],
    ['pt', 'sim', 'true'], ['pt', 'certo', 'true'], ['pt', 'não', 'false'], ['pt', 'nao', 'false'], ['pt', 'falso', 'false'], ['pt', 'não é verdade', 'false'],
    ['fr', 'oui', 'true'], ['fr', 'vrai', 'true'], ['fr', "c'est juste", 'true'], ['fr', 'non', 'false'], ['fr', 'faux', 'false'], ['fr', "c'est pas vrai", 'false'], ['fr', "ce n'est pas juste", 'false'],
    ['it', 'sì', 'true'], ['it', 'vero', 'true'], ['it', 'giusto', 'true'], ['it', 'no', 'false'], ['it', 'falso', 'false'], ['it', 'non è vero', 'false'], ['it', 'sbagliato', 'false'],
    ['de', 'ja', 'true'], ['de', 'richtig', 'true'], ['de', 'stimmt', 'true'], ['de', 'nein', 'false'], ['de', 'falsch', 'false'], ['de', 'stimmt nicht', 'false'], ['de', 'nicht richtig', 'false'],
    ['ja', 'はい', 'true'], ['ja', '正しい', 'true'], ['ja', 'そうです', 'true'], ['ja', 'いいえ', 'false'], ['ja', '違う', 'false'], ['ja', '正しくない', 'false'], ['ja', 'そうじゃない', 'false'], ['ja', '間違い', 'false'],
    ['ko', '네', 'true'], ['ko', '예', 'true'], ['ko', '맞아요', 'true'], ['ko', '아니요', 'false'], ['ko', '아니', 'false'], ['ko', '틀렸어', 'false'], ['ko', '맞지 않아', 'false'],
    ['zh', '对', 'true'], ['zh', '是的', 'true'], ['zh', '正确', 'true'], ['zh', '没错', 'true'], ['zh', '不对', 'false'], ['zh', '错', 'false'], ['zh', '不是', 'false'], ['zh', '错误', 'false'],
  ])('%s: %s → %s', (lang, t, v) => expect(tf(t, lang as LocaleCode)).toBe(v));
});

describe('cadences, runs, inversions, modes', () => {
  it.each([
    ['es', 'resuelta', 'resolved'], ['es', 'abierta', 'open'], ['es', 'no resuelta', 'open'], ['es', 'suspensiva', 'open'], ['es', 'conclusiva', 'resolved'],
    ['pt', 'resolvida', 'resolved'], ['pt', 'aberta', 'open'], ['pt', 'não resolvida', 'open'],
    ['fr', 'résolue', 'resolved'], ['fr', 'ouverte', 'open'], ['fr', 'non résolue', 'open'], ['fr', 'demi-cadence', 'open'],
    ['it', 'risolta', 'resolved'], ['it', 'aperta', 'open'], ['it', 'non risolta', 'open'], ['it', 'sospesa', 'open'],
    ['de', 'aufgelöst', 'resolved'], ['de', 'offen', 'open'], ['de', 'nicht aufgelöst', 'open'], ['de', 'Halbschluss', 'open'], ['de', 'Ganzschluss', 'resolved'],
    ['ja', '解決', 'resolved'], ['ja', '未解決', 'open'], ['ja', '半終止', 'open'], ['ja', '解決しない', 'open'],
    ['ko', '해결', 'resolved'], ['ko', '미해결', 'open'], ['ko', '열린', 'open'], ['ko', '닫힌', 'resolved'],
    ['zh', '解决', 'resolved'], ['zh', '未解决', 'open'], ['zh', '没有解决', 'open'], ['zh', '半终止', 'open'],
  ])('cadence %s: %s → %s', (lang, t, v) => expect(cadence(t, lang as LocaleCode)).toBe(v));

  it.each([
    ['es', 'sube', 'up'], ['es', 'baja', 'down'], ['es', 'sube y baja', 'turn'], ['pt', 'sobe', 'up'], ['pt', 'desce', 'down'], ['pt', 'sobe e desce', 'turn'],
    ['fr', 'monte', 'up'], ['fr', 'descend', 'down'], ['fr', 'monte et descend', 'turn'], ['it', 'sale', 'up'], ['it', 'scende', 'down'], ['it', 'sale e scende', 'turn'],
    ['de', 'aufwärts', 'up'], ['de', 'abwärts', 'down'], ['de', 'auf und ab', 'turn'], ['ja', '上行', 'up'], ['ja', '下行', 'down'], ['ja', '往復', 'turn'],
    ['ko', '상행', 'up'], ['ko', '하행', 'down'], ['ko', '왕복', 'turn'], ['zh', '上行', 'up'], ['zh', '下行', 'down'], ['zh', '先上后下', 'turn'],
  ])('run shape %s: %s → %s', (lang, t, v) => expect(shape(t, lang as LocaleCode)).toBe(v));

  it.each([
    ['es', 'pentatónica', 'min-penta'], ['es', 'escala mayor', 'major'], ['fr', 'gamme majeure', 'major'], ['it', 'pentatonica', 'min-penta'], ['de', 'Pentatonik', 'min-penta'],
    ['pt', 'blues', 'blues'], ['ja', 'ペンタトニック', 'min-penta'], ['ja', 'ブルース', 'blues'], ['ko', '펜타토닉', 'min-penta'], ['zh', '五声音阶', 'min-penta'], ['zh', '大调音阶', 'major'],
  ])('run material %s: %s → %s', (lang, t, v) => expect(material(t, lang as LocaleCode)).toBe(v));

  it.each([
    ['es', 'estado fundamental', 'root'], ['es', 'primera inversión', 'third'], ['es', 'segunda inversión', 'fifth'], ['es', 'la tercera', 'third'],
    ['pt', 'primeira inversão', 'third'], ['pt', 'segunda inversão', 'fifth'], ['fr', 'premier renversement', 'third'], ['fr', 'état fondamental', 'root'],
    ['it', 'primo rivolto', 'third'], ['it', 'secondo rivolto', 'fifth'], ['it', 'stato fondamentale', 'root'],
    ['de', 'Grundstellung', 'root'], ['de', 'erste Umkehrung', 'third'], ['de', 'zweite Umkehrung', 'fifth'], ['de', 'Quartsextakkord', 'fifth'], ['de', 'Terz', 'third'],
    ['ja', '基本形', 'root'], ['ja', '第1転回形', 'third'], ['ja', '第2転回形', 'fifth'], ['ko', '기본형', 'root'], ['ko', '제1전위', 'third'], ['ko', '2전위', 'fifth'],
    ['zh', '原位', 'root'], ['zh', '第一转位', 'third'], ['zh', '第二转位', 'fifth'], ['zh', '根音', 'root'],
  ])('inversion %s: %s → %s', (lang, t, v) => expect(inversion(t, lang as LocaleCode)).toBe(v));

  it.each([
    ['es', 'dórico', 'dorian'], ['es', 'menor armónica', 'harmonic-minor'], ['es', 'mixolidio', 'mixolydian'], ['es', 'eólico', 'aeolian'],
    ['pt', 'lídio', 'lydian'], ['pt', 'menor melódica', 'melodic-minor'], ['fr', 'dorien', 'dorian'], ['fr', 'mineur harmonique', 'harmonic-minor'], ['fr', 'phrygien', 'phrygian'],
    ['it', 'misolidio', 'mixolydian'], ['it', 'locrio', 'locrian'], ['de', 'dorisch', 'dorian'], ['de', 'harmonisch Moll', 'harmonic-minor'], ['de', 'äolisch', 'aeolian'],
    ['ja', 'ドリアン', 'dorian'], ['ja', 'ミクソリディアン', 'mixolydian'], ['ja', '和声的短音階', 'harmonic-minor'], ['ko', '도리안', 'dorian'], ['ko', '리디안', 'lydian'], ['ko', '화성단음계', 'harmonic-minor'],
    ['zh', '多利亚', 'dorian'], ['zh', '混合利底亚', 'mixolydian'], ['zh', '利底亚', 'lydian'], ['zh', '和声小调', 'harmonic-minor'],
  ])('mode %s: %s → %s', (lang, t, v) => expect(mode(t, lang as LocaleCode)).toBe(v));
});

describe('parseAnswer end to end', () => {
  const q = (o: object) => o as unknown as Question;
  it('a degree question in Spanish, a note question in German, a tf question in Japanese', () => {
    expect(parseAnswer(q({ kind: 'degree', choices: [1, 5] }), ['cinco'], 'solfege', 'es')).toMatchObject({ kind: 'answer', value: 5, heard: 'cinco' });
    expect(parseAnswer(q({ kind: 'note-name', choices: ['B-1', 'B0'] }), ['B'], 'german', 'de')).toMatchObject({ kind: 'answer', value: 'B-1' });
    expect(parseAnswer(q({ kind: 'note-name', choices: ['B-1', 'B0'] }), ['H'], 'german', 'de')).toMatchObject({ kind: 'answer', value: 'B0' });
    expect(parseAnswer(q({ kind: 'tf', choices: ['true', 'false'] }), ['いいえ'], 'letter', 'ja')).toMatchObject({ kind: 'answer', value: 'false', heard: 'いいえ' });
    expect(parseAnswer(q({ kind: 'interval', choices: ['M3', 'P5', 'P8'] }), ['quinte juste'], 'solfege', 'fr')).toMatchObject({ kind: 'answer', value: 'P5' });
    expect(parseAnswer(q({ kind: 'quality', choices: ['maj', 'min'] }), ['小三和弦'], 'letter', 'zh')).toMatchObject({ kind: 'answer', value: 'min' });
  });
  it('the recognizer alternatives are all tried', () => {
    expect(parseAnswer(q({ kind: 'degree', choices: [1, 5] }), ['hola', 'cinco'], 'solfege', 'es')).toMatchObject({ kind: 'answer', value: 5, heard: 'cinco' });
  });
  it('Hebrew and English answers are unchanged', () => {
    expect(parseAnswer(q({ kind: 'degree', choices: [1, 5] }), ['five'], 'letter', 'en')).toMatchObject({ kind: 'answer', value: 5 });
    expect(parseAnswer(q({ kind: 'degree', choices: [1, 5] }), ['חמש'], 'solfege', 'he')).toMatchObject({ kind: 'answer', value: 5 });
    expect(parseAnswer(q({ kind: 'note-name', choices: ['B-1'] }), ['סי במול'], 'solfege', 'he')).toMatchObject({ kind: 'answer', value: 'B-1' });
    expect(parseAnswer(q({ kind: 'note-name', choices: ['B-1'] }), ['B flat'], 'letter', 'en')).toMatchObject({ kind: 'answer', value: 'B-1' });
    expect(parseAnswer(q({ kind: 'note-name', choices: ['B-1'] }), ['B flat'], 'letter')).toMatchObject({ kind: 'answer', value: 'B-1' });
  });
});

describe('answer naming per language', () => {
  it('auto follows the language: German letters, Romance solfège, CJK letters', () => {
    expect(inputNamingFor('auto', 'de')).toBe('german');
    expect(inputNamingFor('letter', 'de')).toBe('german');
    expect(inputNamingFor('solfege', 'de')).toBe('solfege');
    for (const l of ['es', 'pt', 'fr', 'it'] as const) expect(inputNamingFor('auto', l)).toBe('solfege');
    for (const l of ['ja', 'ko', 'zh'] as const) expect(inputNamingFor('auto', l)).toBe('letter');
    expect(inputNamingFor('auto', 'he')).toBe('solfege');
    expect(inputNamingFor('letter', 'en')).toBe('letter');
  });
});

describe('the spoken intake in other languages', () => {
  const labels = ['Beginner', 'Some', 'A lot'];
  it('number words of the answer language pick the option', () => {
    expect(matchOption(['dos'], labels, 'en', 'es')).toBe(1);
    expect(matchOption(['la tercera'], labels, 'en', 'es')).toBe(2);
    expect(matchOption(['drei'], labels, 'en', 'de')).toBe(2);
    expect(matchOption(['二番'], labels, 'en', 'ja')).toBe(1);
    expect(matchOption(['둘'], labels, 'en', 'ko')).toBe(1);
  });
  it('a translated label is heard (also without spaces)', () => {
    expect(matchOption(['principiante'], ['Beginner principiante', 'Some algo'], 'en', 'es')).toBe(0);
    expect(matchOption(['初心者です'], ['Beginner 初心者', 'Some 少し'], 'en', 'ja')).toBe(0);
  });
});
