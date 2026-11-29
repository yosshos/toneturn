// Spoken answers in every language the app offers (owner 2026-11-29). The exercise parsers (engine/parser.ts,
// engine/musicSpeech.ts) understand English and Hebrew; a transcript in any other language is first rewritten here
// into that canonical vocabulary ("tercera mayor" → "major third", "Cis" → "c sharp", "長3度" → "major third",
// "降B" → "b flat", "다섯" → "5"), then parsed as before. Hebrew and English pass through untouched.
//
// Rules kept from the app: note names are fixed-do solfège or letters (German: H = B natural, B = B flat), never
// movable do; scale degrees are numbers. Vocabulary is broad on purpose (synonyms, accent-free spellings, common
// recognizer homophones); entries marked "unverified" in the comments wait for a native speaker's check.
//
// Domains keep clashing words apart: in a note answer "si" is B, in a yes/no answer it is "yes"; Korean "이" is the
// letter E in a note answer and the number 2 elsewhere.

import { localeInfo, type LocaleCode } from '../i18n/locales';

export type SpeechDomain = 'notes' | 'tf' | 'music';
/** How spoken note names are read: letters, fixed-do solfège, or German letters (H = B, B = B♭). */
export type InputNaming = 'letter' | 'solfege' | 'german';

/** BCP 47 tag for the speech recognizer (owner 2026-11-29: ja-JP and ko-KR spelled out; the rest = LocaleInfo.tag). */
export function recognizerTag(l: LocaleCode | null | undefined): string {
  if (l === 'ja') return 'ja-JP';
  if (l === 'ko') return 'ko-KR';
  return localeInfo(l).tag;
}

/** "a|b|c" → each spelling maps to the same canonical words. */
type Rows = [string, string][];
interface LocaleSpeech {
  cjk: boolean;
  /** "One" that is also the article (un, una, um, ein): the number only alone, last, or next to another number. */
  article?: string;
  /** Negation words (Latin scripts): "not" before another word, "no" alone — in every domain. */
  neg?: string;
  commands: Rows;
  tf: Rows;
  music: Rows;
  notes: { letter: Rows; solfege: Rows; german?: Rows; acc: Rows; slash?: Rows };
  /** Only when it is the whole answer (number words that double as articles or particles). */
  lone?: { music?: Rows; tf?: Rows };
  /** Whole tokens only (Korean single syllables, after the phrase pass has split the text). */
  tokens?: { music?: Rows; notes?: Rows; tf?: Rows };
  /** Romance noun-adjective order ("tercera mayor"): swap into English order after translating. */
  reorder?: boolean;
  /** CJK: "<number><suffix>" interval names (3度, 장3도), read after the phrase pass has turned the native numbers and
   *  qualities into digits and English words; `quality` / `nums` are the native ones that only count right before it. */
  interval?: { suffix: string; quality?: Rows; nums?: Rows };
}

const NEG = '__neg';
const ART = '__art';

// ---------------------------------------------------------------- shared helpers
const ORD: Record<number, string> = { 1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'octave', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth', 13: 'thirteenth' };

/** Latin-script folding: lower case, accents off (é → e, ü → u), ß → ss, punctuation to spaces. */
export function foldLatin(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/([a-z])\s*[#♯]/g, '$1 sharp ')
    .replace(/♭/g, ' flat ')
    .replace(/[’'`´]/g, ' ')
    .replace(/[.,!?;:"“”«»()\[\]¿¡…–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const foldCjk = (s: string) => s.normalize('NFKC').toLowerCase().replace(/♯/g, ' sharp ').replace(/♭/g, ' flat ');

/** Sound-alikes and short English words the English tables would misread when they come from another language. */
const BLOCK_WORDS = new Set([
  'to', 'too', 'tu', 'who', 'for', 'far', 'fore', 'foe', 'floor', 'ford', 'ate', 'hate', 'eat', 'sex', 'sick', 'sicks', 'seeks', 'sax', 'sikh',
  'fine', 'fife', 'hive', 'vive', 'fight', 'file', 'free', 'tree', 'through', 'sri', 'won', 'wan', 'juan', 'heaven', 'kevin', 'me', 'so', 'tea', 'ray',
]);
/** In a note answer from another language, English solfège / letter homophones ("me" is a pronoun in Spanish). */
const NOTE_BLOCK = new Set(['me', 'so', 'far', 'tea', 'ray', 'doh', 'ti', 'see', 'sea', 'dee', 'gee', 'bee', 'ef', 'te', 'tu', 'to']);

// ---------------------------------------------------------------- Romance languages
const ES: LocaleSpeech = {
  cjk: false,
  reorder: true,
  commands: [
    ['repite|repetir|repitelo|repita|otra vez|de nuevo|una vez mas|otra', 'again'],
    ['salta|saltar|siguiente|pasa|pasar|saltalo', 'skip'],
    ['para|parar|detente|alto|pausa|basta', 'stop'],
    ['explica|explicame|explicar|ayuda|ayudame', 'explain'],
  ],
  tf: [
    ['si|claro|cierto|correcto|verdad|verdadero|exacto|bien|vale', 'true'],
    ['falso|incorrecto|mal|error|mentira|equivocado', 'false'],
  ],
  neg: 'no',
  music: [
    ['uno', '1'], ['primero|primer|primera', 'first'], ['dos', '2'], ['segundo', 'second'], ['tres', '3'], ['cuatro', '4'], ['cinco', '5'], ['seis', '6'], ['siete', '7'], ['ocho', '8'],
    ['nueve', '9'], ['diez', '10'], ['once|onceava|undecima', 'eleventh'], ['doce', '12'], ['trece|treceava|decimotercera', 'thirteenth'],
    ['segunda', 'second'], ['tercera|tercero|tercer', 'third'], ['cuarta|cuarto', 'fourth'], ['quinta|quinto', 'fifth'], ['sexta|sexto', 'sixth'],
    ['septima|septimo|setima', 'seventh'], ['octava|octavo', 'octave'], ['novena|noveno', 'ninth'], ['unisono', 'unison'],
    ['tritono|triton', 'tritone'], ['semitono|medio tono', 'semitone'], ['tono entero|tonos enteros', 'whole tone'],
    ['mayor|mayores', 'major'], ['menor|menores', 'minor'], ['justa|justo', 'perfect'], ['aumentada|aumentado|aumentadas', 'augmented'],
    ['disminuida|disminuido|disminuidas', 'diminished'], ['semidisminuido|semidisminuida|medio disminuido|medio disminuida', 'half diminished'],
    ['dominante', 'dominant'], ['septima de dominante|septima dominante|acorde de dominante', 'dominant seventh'],
    ['alegre|feliz', 'happy'], ['triste', 'sad'],
    ['sostenido|sostenida', 'sharp'], ['bemol', 'flat'], ['becuadro', 'natural'],
    ['resuelto|resuelta|conclusiva|conclusivo|cerrado|cerrada|perfecta|autentica|terminado|completo', 'resolved'],
    ['abierto|abierta|suspensiva|suspensivo|semicadencia|sin resolver|pendiente|colgando', 'open'],
    ['sube|subiendo|ascendente|asciende|arriba|subida', 'up'], ['baja|bajando|descendente|desciende|abajo|bajada', 'down'],
    ['vuelve|vuelta|regresa|ida y vuelta|sube y baja|sube y vuelve', 'turn'],
    ['escala', 'scale'], ['pentatonica|pentatonico', 'pentatonic'], ['blues', 'blues'],
    ['fundamental|raiz|bajo fundamental', 'root'], ['estado fundamental|posicion fundamental', 'root position'], ['inversion', 'inversion'],
    ['tonica', 'tonic'],
    ['jonico|jonica', 'ionian'], ['dorico|dorica', 'dorian'], ['frigio|frigia', 'phrygian'], ['lidio|lidia', 'lydian'], ['mixolidio|mixolidia', 'mixolydian'],
    ['eolico|eolica|eolio', 'aeolian'], ['locrio|locria', 'locrian'], ['armonica|armonico', 'harmonic'], ['melodica|melodico', 'melodic'],
    ['alterada|alterado', 'altered'], ['superlocria|superlocrio', 'superlocrian'], ['disminuida simetrica', 'diminished'],
  ],
  notes: {
    solfege: [['do|ut', 'do'], ['re|rey', 're'], ['mi', 'mi'], ['fa', 'fa'], ['sol', 'sol'], ['la', 'la'], ['si', 'si'],
      ['dob', 'do flat'], ['reb', 're flat'], ['mib', 'mi flat'], ['fab', 'fa flat'], ['solb', 'sol flat'], ['lab', 'la flat'], ['sib', 'si flat']],
    letter: [['ce|se', 'c'], ['de', 'd'], ['efe', 'f'], ['ge|je', 'g'], ['be|ve', 'b']],
    acc: [['sostenido|sostenida|sostenidos', 'sharp'], ['bemol|bemoles|be mol', 'flat'], ['becuadro', 'natural']],
    slash: [['sobre|con bajo en|bajo en', 'over']],
  },
  article: 'un|una',
};

const PT: LocaleSpeech = {
  cjk: false,
  reorder: true,
  commands: [
    ['repete|repita|repetir|de novo|outra vez|mais uma vez|novamente', 'again'],
    ['pula|pular|pule|proximo|proxima|passa|passar', 'skip'],
    ['para|parar|pare|pausa|chega', 'stop'],
    ['explica|explique|explicar|ajuda|me ajuda', 'explain'],
  ],
  tf: [
    ['sim|certo|correto|verdade|verdadeiro|exato|isso', 'true'],
    ['falso|errado|incorreto|mentira', 'false'],
  ],
  neg: 'nao',
  music: [
    ['primeiro|primeira', 'first'], ['dois|duas', '2'], ['tres', '3'], ['quatro', '4'], ['cinco', '5'], ['seis|meia', '6'], ['sete', '7'], ['oito', '8'],
    ['nove', '9'], ['dez', '10'], ['onze|decima primeira', 'eleventh'], ['doze', '12'], ['treze|decima terceira', 'thirteenth'],
    ['segunda|segundo', 'second'], ['terca|terceira|terceiro', 'third'], ['quarta|quarto', 'fourth'], ['quinta|quinto', 'fifth'], ['sexta|sexto', 'sixth'],
    ['setima|setimo', 'seventh'], ['oitava|oitavo', 'octave'], ['nona|nono', 'ninth'], ['unissono', 'unison'],
    ['tritono|tritom', 'tritone'], ['semitom|meio tom', 'semitone'], ['tom inteiro|tons inteiros', 'whole tone'],
    ['maior|maiores', 'major'], ['menor|menores', 'minor'], ['menor com setima|menor com sete', 'minor seventh'], ['justa|justo', 'perfect'], ['aumentada|aumentado', 'augmented'],
    ['diminuta|diminuto|diminuida|diminuido', 'diminished'], ['meio diminuto|meio diminuta|semidiminuto|semidiminuta', 'half diminished'],
    ['dominante', 'dominant'], ['setima da dominante|setima de dominante|setima dominante', 'dominant seventh'],
    ['alegre|feliz', 'happy'], ['triste', 'sad'],
    ['sustenido|sustenida', 'sharp'], ['bemol', 'flat'], ['bequadro', 'natural'],
    ['resolvido|resolvida|conclusiva|conclusivo|fechado|fechada|perfeita|autentica|terminado|completo', 'resolved'],
    ['aberto|aberta|suspensiva|suspensivo|meia cadencia|sem resolver|pendente', 'open'],
    ['sobe|subindo|ascendente|para cima|subida', 'up'], ['desce|descendo|descendente|para baixo|descida', 'down'],
    ['volta|vai e volta|sobe e desce|sobe e volta|retorna', 'turn'],
    ['escala', 'scale'], ['pentatonica|pentatonico', 'pentatonic'], ['blues', 'blues'],
    ['fundamental|raiz', 'root'], ['estado fundamental|posicao fundamental', 'root position'], ['inversao', 'inversion'],
    ['tonica', 'tonic'],
    ['jonio|jonico', 'ionian'], ['dorico|doria', 'dorian'], ['frigio', 'phrygian'], ['lidio', 'lydian'], ['mixolidio', 'mixolydian'],
    ['eolio|eolico', 'aeolian'], ['locrio', 'locrian'], ['harmonica|harmonico', 'harmonic'], ['melodica|melodico', 'melodic'],
    ['alterada|alterado', 'altered'], ['superlocrio|superlocria', 'superlocrian'],
  ],
  notes: {
    solfege: [['do|ut', 'do'], ['re', 're'], ['mi', 'mi'], ['fa', 'fa'], ['sol', 'sol'], ['la', 'la'], ['si', 'si']],
    letter: [['ce|se', 'c'], ['de', 'd'], ['efe', 'f'], ['ge|je', 'g'], ['be', 'b']],
    acc: [['sustenido|sustenida|sustenidos', 'sharp'], ['bemol|bemois', 'flat'], ['bequadro', 'natural']],
    slash: [['sobre|com baixo em|baixo em', 'over']],
  },
  article: 'um|uma',
};

const FR: LocaleSpeech = {
  cjk: false,
  reorder: true,
  commands: [
    ['repete|repeter|repetez|encore|encore une fois|de nouveau|une autre fois', 'again'],
    ['passe|passer|suivant|suivante|sauter|saute', 'skip'],
    ['stop|arrete|arreter|arretez|pause', 'stop'],
    ['explique|expliquer|expliquez|aide|aide moi', 'explain'],
  ],
  tf: [
    ['oui|ouais|si|vrai|correct|exact|juste|c est ca|bien', 'true'],
    ['faux|incorrect|erreur|mauvais|pas juste', 'false'],
  ],
  neg: 'non|pas',
  music: [
    ['premier|premiere', 'first'], ['deux', '2'], ['trois', '3'], ['quatre', '4'], ['cinq', '5'], ['six', '6'], ['sept', '7'], ['huit', '8'],
    ['neuf', '9'], ['dix', '10'], ['onze|onzieme', 'eleventh'], ['douze', '12'], ['treize|treizieme', 'thirteenth'],
    ['seconde|second|deuxieme', 'second'], ['tierce|troisieme', 'third'], ['quarte|quatrieme', 'fourth'], ['quinte|cinquieme', 'fifth'], ['sixte|sixieme', 'sixth'],
    ['septieme', 'seventh'], ['octave|huitieme', 'octave'], ['neuvieme', 'ninth'], ['unisson', 'unison'],
    ['triton', 'tritone'], ['demi ton|demiton', 'semitone'], ['ton entier|tons entiers|par tons', 'whole tone'],
    ['majeur|majeure|majeurs|majeures', 'major'], ['mineur|mineure|mineurs|mineures', 'minor'], ['juste|justes', 'perfect'],
    ['augmente|augmentee|augmentes', 'augmented'], ['diminue|diminuee|diminues', 'diminished'], ['demi diminue|demi diminuee|semi diminue', 'half diminished'],
    ['dominante', 'dominant'], ['septieme de dominante|septieme dominante', 'dominant seventh'],
    ['joyeux|joyeuse|gai|gaie', 'happy'], ['triste', 'sad'],
    ['diese|dieze', 'sharp'], ['bemol', 'flat'], ['becarre', 'natural'],
    ['resolu|resolue|conclusive|conclusif|ferme|fermee|parfaite|authentique|termine|complet', 'resolved'],
    ['ouvert|ouverte|suspensive|suspensif|demi cadence|en suspens|non resolu', 'open'],
    ['monte|montant|ascendant|ascendante|en haut|vers le haut', 'up'], ['descend|descendant|descendante|en bas|vers le bas', 'down'],
    ['revient|retour|aller retour|monte et descend|aller et retour', 'turn'],
    ['gamme', 'scale'], ['pentatonique', 'pentatonic'], ['blues', 'blues'],
    ['fondamentale|fondamental|racine', 'root'], ['etat fondamental|position fondamentale', 'root position'], ['renversement', 'inversion'],
    ['tonique', 'tonic'],
    ['ionien', 'ionian'], ['dorien', 'dorian'], ['phrygien', 'phrygian'], ['lydien', 'lydian'], ['mixolydien', 'mixolydian'],
    ['eolien', 'aeolian'], ['locrien', 'locrian'], ['harmonique', 'harmonic'], ['melodique', 'melodic'], ['naturelle|naturel', 'natural'],
    ['alteree|altere', 'altered'], ['superlocrien', 'superlocrian'],
  ],
  notes: {
    solfege: [['do|ut|dos', 'do'], ['re|rai|raie', 're'], ['mi|mie', 'mi'], ['fa', 'fa'], ['sol|sole', 'sol'], ['la', 'la'], ['si|scie', 'si']],
    letter: [['ce|se', 'c'], ['de', 'd'], ['effe', 'f'], ['ge|j ai', 'g'], ['be', 'b']],
    acc: [['diese|dieze|dieses', 'sharp'], ['bemol|bemols|be mol', 'flat'], ['becarre', 'natural']],
    slash: [['sur', 'over']],
  },
  article: 'un|une',
  lone: { music: [['cette|set', '7']] },
};

const IT: LocaleSpeech = {
  cjk: false,
  reorder: true,
  commands: [
    ['ripeti|ripetere|ripetilo|ancora|di nuovo|un altra volta|ancora una volta', 'again'],
    ['salta|saltare|avanti|prossimo|prossima|passa|passo', 'skip'],
    ['basta|fermati|ferma|stop|pausa|fermo', 'stop'],
    ['spiega|spiegami|spiegare|aiuto|aiutami', 'explain'],
  ],
  tf: [
    ['si|vero|giusto|corretto|esatto|certo|bene', 'true'],
    ['falso|sbagliato|errato|scorretto|errore', 'false'],
  ],
  neg: 'no|non',
  music: [
    ['uno', '1'], ['primo|prima', 'first'], ['due', '2'], ['secondo', 'second'], ['tre', '3'], ['quattro', '4'], ['cinque', '5'], ['sei', '6'], ['sette', '7'], ['otto', '8'],
    ['nove', '9'], ['dieci', '10'], ['undici|undicesima', 'eleventh'], ['dodici', '12'], ['tredici|tredicesima', 'thirteenth'],
    ['seconda', 'second'], ['terza|terzo', 'third'], ['quarta|quarto', 'fourth'], ['quinta|quinto', 'fifth'], ['sesta|sesto', 'sixth'],
    ['settima|settimo', 'seventh'], ['ottava|ottavo', 'octave'], ['nona|nono', 'ninth'], ['unisono', 'unison'],
    ['tritono', 'tritone'], ['semitono', 'semitone'], ['tono intero|toni interi|esatonale', 'whole tone'],
    ['maggiore|maggiori', 'major'], ['minore|minori', 'minor'], ['giusta|giuste', 'perfect'], ['aumentata|aumentato|eccedente', 'augmented'],
    ['diminuita|diminuito', 'diminished'], ['semidiminuito|semidiminuita|semi diminuito', 'half diminished'],
    ['dominante', 'dominant'], ['settima di dominante|settima dominante', 'dominant seventh'],
    ['allegro|felice', 'happy'], ['triste', 'sad'],
    ['diesis', 'sharp'], ['bemolle|bemolli|bemol', 'flat'], ['bequadro', 'natural'],
    ['risolto|risolta|conclusiva|conclusivo|chiuso|chiusa|perfetta|autentica|finito|completo', 'resolved'],
    ['aperto|aperta|sospesa|sospeso|semicadenza|irrisolto|irrisolta', 'open'],
    ['sale|salendo|ascendente|su|in alto|verso l alto', 'up'], ['scende|scendendo|discendente|giu|in basso|verso il basso', 'down'],
    ['torna|ritorno|andata e ritorno|sale e scende|su e giu', 'turn'],
    ['scala', 'scale'], ['pentatonica|pentatonico', 'pentatonic'], ['blues', 'blues'],
    ['fondamentale|radice', 'root'], ['stato fondamentale|posizione fondamentale', 'root position'], ['rivolto', 'inversion'],
    ['tonica', 'tonic'],
    ['ionico|ionio', 'ionian'], ['dorico', 'dorian'], ['frigio', 'phrygian'], ['lidio', 'lydian'], ['misolidio|mixolidio', 'mixolydian'],
    ['eolio|eolico', 'aeolian'], ['locrio', 'locrian'], ['armonica|armonico', 'harmonic'], ['melodica|melodico', 'melodic'], ['naturale', 'natural'],
    ['alterata|alterato', 'altered'], ['superlocria|superlocrio', 'superlocrian'],
  ],
  notes: {
    solfege: [['do', 'do'], ['re', 're'], ['mi', 'mi'], ['fa', 'fa'], ['sol|so', 'sol'], ['la', 'la'], ['si', 'si']],
    letter: [['ci', 'c'], ['di', 'd'], ['effe', 'f'], ['gi', 'g'], ['bi', 'b']],
    acc: [['diesis', 'sharp'], ['bemolle|bemolli|bemol', 'flat'], ['bequadro', 'natural']],
    slash: [['su|sopra', 'over']],
  },
  article: 'un|una',
};

// ---------------------------------------------------------------- German (letters with H; Germanic word order = English)
const DE_NOTES: Rows = [
  ['c|ce|ze|zeh|tse', 'c'], ['d|de|deh', 'd'], ['e|eh', 'e'], ['f|ef|eff', 'f'], ['g|ge|geh', 'g'], ['a|ah', 'a'], ['h|ha|hah', 'b'], ['b|be|beh|hes', 'b flat'],
  ['cis', 'c sharp'], ['dis', 'd sharp'], ['eis', 'e sharp'], ['fis', 'f sharp'], ['gis', 'g sharp'], ['ais', 'a sharp'], ['his', 'b sharp'],
  ['ces', 'c flat'], ['des', 'd flat'], ['es|ees', 'e flat'], ['fes', 'f flat'], ['ges', 'g flat'], ['as|aes', 'a flat'],
];
const DE: LocaleSpeech = {
  cjk: false,
  commands: [
    ['wiederholen|wiederhole|wiederhol|nochmal|noch mal|noch einmal|nochmals|wieder', 'again'],
    ['uberspringen|uberspring|weiter|nachste|nachster|nachstes', 'skip'],
    ['stopp|stop|halt|pause|aufhoren|anhalten', 'stop'],
    ['erklaren|erklare|erklar|erklarung|hilfe', 'explain'],
  ],
  tf: [
    ['ja|jawohl|richtig|stimmt|korrekt|wahr|genau|klar', 'true'],
    ['falsch|unrichtig|fehler|inkorrekt', 'false'],
    ['stimmt nicht|nicht richtig|nicht wahr', 'not true'],
    ['nein', 'no'],
  ],
  neg: 'nicht|kein|keine',
  music: [
    ['eins', '1'], ['zwei|zwo', '2'], ['drei', '3'], ['vier', '4'], ['funf|fuenf', '5'], ['sechs', '6'], ['sieben', '7'], ['acht', '8'],
    ['erste|erster|ersten|erstes', 'first'], ['zweite|zweiter|zweiten', 'second'], ['dritte|dritter|dritten', 'third'], ['vierte|vierter|vierten', 'fourth'],
    ['funfte|funfter|funften', 'fifth'], ['sechste|sechster|sechsten', 'sixth'], ['siebte|siebter|siebten|siebente', 'seventh'], ['achte|achter|achten', 'eighth'],
    ['neun', '9'], ['zehn', '10'], ['elf', '11'], ['zwolf', '12'], ['dreizehn', '13'],
    ['prime', 'unison'], ['sekunde|sekund', 'second'], ['terz', 'third'], ['quarte|quart', 'fourth'], ['quinte|quint', 'fifth'], ['sexte|sext', 'sixth'],
    ['septime|septe', 'seventh'], ['oktave', 'octave'], ['none', 'ninth'], ['undezime', 'eleventh'], ['tredezime', 'thirteenth'],
    ['tritonus', 'tritone'], ['halbton', 'semitone'], ['ganzton|ganztonleiter|ganztone', 'whole tone'],
    ['gross|grosse|grosser|grossen|grosses', 'major'], ['klein|kleine|kleiner|kleinen|kleines', 'minor'], ['rein|reine|reiner|reinen', 'perfect'],
    ['ubermassig|ubermassige|ubermassiger|ubermassigen', 'augmented'], ['vermindert|verminderte|verminderter|verminderten', 'diminished'],
    ['halbvermindert|halbverminderter|halbverminderte|halb vermindert|halb verminderter', 'half diminished'],
    ['dur|durakkord|dur akkord', 'major'], ['moll|mollakkord|moll akkord', 'minor'],
    ['dominante|dominant', 'dominant'], ['dominantseptakkord|dominantsept|dominantseptime', 'dominant seven'],
    ['septakkord|sept|septimakkord', 'seven'], ['major sept|majorsept|maj sieben', 'major seven'], ['mollsept|mollseptakkord|moll sept', 'minor seven'],
    ['frohlich|heiter', 'happy'], ['traurig', 'sad'],
    ['kreuz|erhoht', 'sharp'], ['erniedrigt', 'flat'], ['auflosungszeichen', 'natural'],
    ['aufgelost|aufgeloste|geschlossen|ganzschluss|vollschluss|authentisch|fertig|abgeschlossen', 'resolved'],
    ['offen|offene|halbschluss|unaufgelost|schwebend', 'open'],
    ['aufwarts|steigend|hoch|rauf|nach oben|aufsteigend', 'up'], ['abwarts|fallend|runter|nach unten|absteigend', 'down'],
    ['zuruck|hin und zuruck|rauf und runter|auf und ab', 'turn'],
    ['tonleiter|skala', 'scale'], ['durtonleiter', 'major scale'], ['pentatonik|pentatonisch|pentatonische', 'pentatonic'], ['blues', 'blues'],
    ['grundton', 'root'], ['grundstellung', 'root position'], ['umkehrung', 'inversion'], ['sextakkord', 'first inversion'], ['quartsextakkord', 'second inversion'],
    ['tonika', 'tonic'],
    ['ionisch', 'ionian'], ['dorisch', 'dorian'], ['phrygisch', 'phrygian'], ['lydisch', 'lydian'], ['mixolydisch', 'mixolydian'],
    ['aolisch', 'aeolian'], ['lokrisch', 'locrian'], ['harmonisch|harmonisches', 'harmonic'], ['melodisch|melodisches', 'melodic'], ['naturlich|naturliches', 'natural'],
    ['alteriert|alterierte', 'altered'], ['superlokrisch', 'superlocrian'],
  ],
  notes: {
    solfege: [['do', 'do'], ['re', 're'], ['mi', 'mi'], ['fa', 'fa'], ['sol|so', 'sol'], ['la', 'la'], ['si|ti', 'si']],
    letter: DE_NOTES,
    german: DE_NOTES,
    acc: [['kreuz|erhoht', 'sharp'], ['erniedrigt', 'flat']],
    slash: [['uber|auf|mit', 'over']],
  },
  article: 'ein|eine',
};

// ---------------------------------------------------------------- Japanese
const JA_LETTERS: Rows = [['シー|ツェー', 'c'], ['ディー|デー', 'd'], ['イー', 'e'], ['エフ', 'f'], ['ジー|ゲー', 'g'], ['エー|エイ', 'a'], ['ビー|ベー', 'b']];
// Japanese note names (イロハ): ハ = C … ロ = B; 嬰 = sharp, 変 = flat, both before the name (変ロ = B♭).
const IROHA: [string, string][] = [['ハ', 'c'], ['ニ', 'd'], ['ホ', 'e'], ['ヘ', 'f'], ['ト', 'g'], ['イ', 'a'], ['ロ', 'b']];
const JA_IROHA: Rows = IROHA.flatMap(([k, l]): Rows => [[`嬰${k}|嬰${k}音`, `${l} sharp`], [`変${k}|変${k}音`, `${l} flat`], [`${k}音`, l]]);
const JA: LocaleSpeech = {
  cjk: true,
  commands: [
    ['もう一回|もう一度|もういっかい|もういちど|もう1回|もう1度|繰り返し|くりかえし|リピート|もう一回お願いします', 'again'],
    ['スキップ|次|つぎ|飛ばして|とばして|パス', 'skip'],
    ['ストップ|止めて|とめて|やめて|停止|終わり|おわり', 'stop'],
    ['説明|せつめい|ヘルプ|助けて|たすけて|教えて', 'explain'],
  ],
  tf: [
    ['そうじゃない|そうではない|正しくない|ただしくない|違う|ちがう|違います|ちがいます|間違い|まちがい|間違ってる|不正解|いいえ|いや|ノー|バツ|ばつ|うそ|嘘', 'false'],
    ['はい|ええ|うん|そう|そうです|正しい|ただしい|正解|せいかい|合ってる|あってる|本当|ほんとう|イエス|マル|まる', 'true'],
  ],
  music: [
    // seventh chords and triads first (longest wins)
    ['メジャーセブンス|メジャーセブン|長七|長7', 'major seven'], ['マイナーセブンス|マイナーセブン|短七|短7', 'minor seven'],
    ['ドミナントセブンス|ドミナントセブン|属七|属7|属七の和音|属7の和音', 'dominant seven'],
    ['ハーフディミニッシュ|半減七|半減7|導七|導7|マイナーセブンスフラットファイブ|マイナーセブンフラットファイブ', 'half diminished'],
    ['ディミニッシュセブンス|ディミニッシュセブン|減七|減7', 'diminished seven'],
    ['長三和音|長3和音|メジャーコード|長和音', 'major'], ['短三和音|短3和音|マイナーコード|短和音', 'minor'],
    ['減三和音|減3和音|減和音', 'diminished'], ['増三和音|増3和音|増和音', 'augmented'],
    ['メジャー|長調', 'major'], ['マイナー|短調', 'minor'], ['下さい|ください|お願いします|おねがいします', ''], ['ディミニッシュト|ディミニッシュ|ディミニッシュド|減', 'diminished'],
    ['オーギュメンテッド|オーギュメント|オーグメント|増', 'augmented'], ['ドミナント|属音', 'dominant'], ['セブンス|セブン', 'seven'], ['完全|パーフェクト', 'perfect'],
    ['長', 'major'], ['短', 'minor'],
    ['明るい|あかるい', 'happy'], ['暗い|くらい|悲しい|かなしい', 'sad'],
    ['オクターブ|オクターヴ', 'octave'], ['トライトーン|三全音', 'tritone'], ['半音', 'semitone'], ['全音音階|ホールトーン', 'whole tone'], ['全音', 'whole tone'],
    ['ユニゾン', 'unison'], ['サード', 'third'], ['フィフス', 'fifth'], ['セカンド', 'second'], ['フォース', 'fourth'], ['シックスス', 'sixth'],
    ['ワン', '1'], ['ツー', '2'], ['スリー', '3'], ['フォー', '4'], ['ファイブ', '5'], ['シックス', '6'], ['エイト', '8'], ['ナイン', '9'], ['イレブン', '11'], ['サーティーン', '13'],
    ['シャープ', 'sharp'], ['フラット', 'flat'], ['ナチュラル', 'natural'],
    ['主音|トニック', 'tonic'],
    ['未解決|解決しない|解決してない|半終止|開いた|ひらいた|オープン|途中', 'open'],
    ['解決した|解決|完全終止|終止|閉じた|とじた|終わった', 'resolved'],
    ['上がって下がる|上行して下行|往復|戻る|もどる|行って戻る', 'turn'],
    ['上行|上がる|あがる|上がった|アップ|上', 'up'], ['下行|下がる|さがる|下がった|ダウン|下', 'down'],
    ['長音階|メジャースケール', 'major scale'], ['スケール|音階', 'scale'], ['ペンタトニック|ペンタ|五音音階', 'pentatonic'], ['ブルース', 'blues'],
    ['第1転回形|第一転回形|1転|第1転回', 'first inversion'], ['第2転回形|第二転回形|2転|第2転回', 'second inversion'], ['基本形|基本位置', 'root position'],
    ['根音|ルート', 'root'], ['第3音|3音|第三音', 'third'], ['第5音|5音|第五音', 'fifth'], ['転回形|転回', 'inversion'],
    ['和声的短音階', 'harmonic minor'], ['旋律的短音階', 'melodic minor'], ['自然短音階', 'natural minor'],
    ['ハーモニック', 'harmonic'], ['メロディック', 'melodic'],
    ['アイオニアン|イオニアン', 'ionian'], ['ドリアン', 'dorian'], ['フリジアン|フリギア', 'phrygian'], ['ミクソリディアン|ミクソ', 'mixolydian'], ['リディアン|リディア', 'lydian'],
    ['エオリアン|エオリア', 'aeolian'], ['ロクリアン|ロクリア', 'locrian'], ['オルタード', 'altered'], ['スーパーロクリアン', 'superlocrian'], ['ビバップ', 'bebop'],
    ['十三', '13'], ['十二', '12'], ['十一', '11'], ['十', '10'], ['一', '1'], ['二', '2'], ['三', '3'], ['四', '4'], ['五', '5'], ['六', '6'], ['七', '7'], ['八', '8'], ['九', '9'],
  ],
  notes: {
    letter: [...JA_LETTERS, ...JA_IROHA],
    solfege: [['ド', 'do'], ['レ', 're'], ['ミ', 'mi'], ['ファ', 'fa'], ['ソ', 'sol'], ['ラ', 'la'], ['シ', 'si']],
    acc: [['シャープ|嬰|半音上', 'sharp'], ['フラット|変|半音下', 'flat'], ['ナチュラル', 'natural']],
    slash: [['オン', 'over']],
  },
  lone: {
    music: [['いち', '1'], ['に', '2'], ['さん', '3'], ['よん|し', '4'], ['ご', '5'], ['ろく', '6'], ['なな|しち', '7'], ['はち', '8'], ['きゅう|く', '9'], ['じゅう', '10']],
  },
  interval: { suffix: '度' },
};

// ---------------------------------------------------------------- Korean
// Korean note names: 다 라 마 바 사 가 나 = C D E F G A B; 올림 = sharp, 내림 = flat, before the name (내림나 = B♭).
const KO_NAMES: [string, string][] = [['다', 'c'], ['라', 'd'], ['마', 'e'], ['바', 'f'], ['사', 'g'], ['가', 'a'], ['나', 'b']];
const KO_KOREAN: Rows = KO_NAMES.flatMap(([k, l]): Rows => [[`올림${k}|올림 ${k}`, `${l} sharp`], [`내림${k}|내림 ${k}`, `${l} flat`]]);
const KO_NUM: Rows = [['십삼', '13'], ['십이', '12'], ['십일', '11'], ['십', '10'], ['일', '1'], ['이', '2'], ['삼', '3'], ['사', '4'], ['오', '5'], ['육|륙', '6'], ['칠', '7'], ['팔', '8'], ['구', '9']];
const KO: LocaleSpeech = {
  cjk: true,
  commands: [
    ['다시|다시 한번|다시 한 번|한 번 더|한번 더|반복|리피트|다시 들려줘', 'again'],
    ['건너뛰기|건너뛰어|건너뛸게|넘어가|다음|스킵|패스', 'skip'],
    ['멈춰|정지|그만|스톱|중지|멈춤', 'stop'],
    ['설명|설명해|설명해줘|도움말|도와줘|도움', 'explain'],
  ],
  tf: [
    ['아니요|아니오|아니에요|아니야|아니|틀려|틀렸어|틀림|틀립니다|거짓|오답|맞지 않아|안 맞아|노', 'false'],
    ['네|예|응|맞아|맞아요|맞습니다|맞다|정답|참|그래|그렇다|진짜|예스', 'true'],
  ],
  music: [
    ['장7화음|장칠화음|메이저 세븐스|메이저세븐스|메이저 세븐|메이저세븐', 'major seven'], ['단7화음|단칠화음|마이너 세븐스|마이너세븐스|마이너 세븐|마이너세븐', 'minor seven'],
    ['딸림7화음|딸림칠화음|속7화음|속칠화음|도미넌트 세븐스|도미넌트세븐스|도미넌트 세븐|도미넌트세븐', 'dominant seven'],
    ['반감7화음|반감칠화음|반감화음|하프 디미니시|하프디미니시|하프 디미니쉬|하프디미니쉬|반감', 'half diminished'],
    ['감7화음|감칠화음|디미니시 세븐스|디미니시 세븐', 'diminished seven'],
    ['장3화음|장삼화음|장화음|메이저 코드', 'major'], ['단3화음|단삼화음|단화음|마이너 코드', 'minor'], ['감3화음|감삼화음|감화음', 'diminished'], ['증3화음|증삼화음|증화음', 'augmented'],
    ['칠화음|7화음|세븐스 코드|세븐스|세븐', 'seven'],
    ['메이저|장조', 'major'], ['마이너|단조', 'minor'], ['디미니시드|디미니쉬드|디미니시|디미니쉬|디미니쉬드', 'diminished'], ['어그먼트|오그멘티드|어그멘티드|오그먼트', 'augmented'],
    ['도미넌트|딸림음|딸림', 'dominant'], ['완전', 'perfect'], ['밝은|밝다|기쁜', 'happy'], ['어두운|어둡다|슬픈', 'sad'],
    ['옥타브', 'octave'], ['트라이톤|삼전음|셋온음', 'tritone'], ['반음', 'semitone'], ['온음음계|홀톤', 'whole tone'], ['온음', 'whole tone'], ['유니즌|동음', 'unison'],
    ['서드', 'third'], ['피프스', 'fifth'], ['세컨드', 'second'], ['포스', 'fourth'],
    ['샵|샤프|샾|올림', 'sharp'], ['플랫|플렛|내림', 'flat'], ['내추럴|제자리', 'natural'],
    ['으뜸음|토닉|으뜸', 'tonic'],
    ['미해결|해결 안 됨|해결 안됨|반종지|열린|열려|열림|오픈', 'open'], ['해결됨|해결|완전종지|종지|닫힌|닫혀|끝남', 'resolved'],
    ['올라갔다 내려|올라갔다가 내려|왕복|돌아와|돌아옴', 'turn'], ['상행|올라가|올라감|위로|업', 'up'], ['하행|내려가|내려감|아래로|다운', 'down'],
    ['장음계|메이저 스케일', 'major scale'], ['스케일|음계', 'scale'], ['펜타토닉|5음음계|오음음계|펜타', 'pentatonic'], ['블루스', 'blues'],
    ['제1전위|1전위|첫째 자리바꿈|제1자리바꿈|첫 번째 전위', 'first inversion'], ['제2전위|2전위|둘째 자리바꿈|제2자리바꿈|두 번째 전위', 'second inversion'],
    ['기본형|기본 위치|기본위치', 'root position'], ['근음|루트|밑음', 'root'], ['3음|제3음|삼음', 'third'], ['5음|제5음|오음', 'fifth'], ['전위|자리바꿈', 'inversion'],
    ['화성단음계|화성 단음계|하모닉 마이너|하모닉마이너', 'harmonic minor'], ['가락단음계|가락 단음계|선율단음계|멜로딕 마이너|멜로딕마이너', 'melodic minor'], ['자연단음계|자연 단음계|내추럴 마이너', 'natural minor'],
    ['아이오니안|이오니안', 'ionian'], ['도리안', 'dorian'], ['프리지안|프리지아', 'phrygian'], ['믹솔리디안|믹소리디안|믹솔', 'mixolydian'], ['리디안', 'lydian'],
    ['에올리안', 'aeolian'], ['로크리안|로크리언', 'locrian'], ['얼터드|올터드', 'altered'], ['슈퍼 로크리안|슈퍼로크리안', 'superlocrian'], ['비밥', 'bebop'],
    ['첫 번째|첫번째|첫째', 'first'], ['두 번째|두번째|둘째', 'second'], ['세 번째|세번째|셋째', 'third'], ['네 번째|네번째|넷째', 'fourth'], ['다섯 번째|다섯번째|다섯째', 'fifth'],
    ['여섯 번째|여섯번째|여섯째', 'sixth'], ['일곱 번째|일곱번째|일곱째', 'seventh'], ['여덟 번째|여덟번째|여덟째', 'eighth'],
    ['하나', '1'], ['다섯', '5'], ['여섯', '6'], ['일곱', '7'], ['여덟', '8'], ['아홉', '9'], ['열하나', '11'], ['열셋', '13'],
    ['원', '1'], ['투', '2'], ['쓰리', '3'], ['파이브', '5'], ['식스', '6'], ['에잇', '8'], ['나인', '9'], ['일레븐', '11'], ['써틴', '13'],
  ],
  notes: {
    letter: [['에프', 'f'], ['에이', 'a'], ...KO_KOREAN],
    solfege: [['도', 'do'], ['레', 're'], ['미', 'mi'], ['파', 'fa'], ['솔', 'sol'], ['라', 'la'], ['시', 'si']],
    acc: [['샵|샤프|샾|올림', 'sharp'], ['플랫|플렛|내림', 'flat'], ['내추럴|제자리', 'natural']],
    slash: [['온', 'over']],
  },
  tokens: {
    // single syllables only as whole words: "이" is also a particle, "장" also a page …
    music: [...KO_NUM, ['둘', '2'], ['셋', '3'], ['넷', '4'], ['열', '10'], ['장', 'major'], ['단', 'minor'], ['증', 'augmented'], ['감', 'diminished']],
    // the letters as Korean writes them (씨 = C, 이 = E …); letter naming only, see tableFor
    notes: [['씨', 'c'], ['디', 'd'], ['이', 'e'], ['지|쥐', 'g'], ['비', 'b']],
  },
  interval: {
    quality: [['장', 'major'], ['단', 'minor'], ['증', 'augmented'], ['감', 'diminished']],
    suffix: '도',
    nums: KO_NUM,
  },
};

// ---------------------------------------------------------------- Chinese (Mandarin, simplified + common traditional)
const ZH_ACC_PREFIX: Rows = ['c', 'd', 'e', 'f', 'g', 'a', 'b'].flatMap((l): Rows => [[`升${l}|#${l}`, `${l} sharp`], [`降${l}|b${l}`, `${l} flat`]]);
const ZH: LocaleSpeech = {
  cjk: true,
  commands: [
    ['重复|重複|再来一次|再來一次|再听一次|再聽一次|再一次|再来|再放一次|再弹一次', 'again'],
    ['跳过|跳過|下一个|下一個|下一题|下一題|下一首', 'skip'],
    ['停止|暂停|暫停|别弹了|停', 'stop'],
    ['解释|解釋|帮助|幫助|说明|說明|帮我', 'explain'],
  ],
  tf: [
    ['不对|不對|不是|不正确|不正確|错误|錯誤|错了|錯了|假的|假|错|錯|否', 'false'],
    ['没错|沒錯|对的|對的|对|對|是的|是|正确|正確|真的|真|好的|嗯', 'true'],
  ],
  music: [
    ['大小七和弦|大小七|属七和弦|屬七和弦|属七|屬七|属7|屬7', 'dominant seven'],
    ['大七和弦|大七|大大七', 'major seven'], ['小七和弦|小小七|小七', 'minor seven'],
    ['半减七和弦|半減七和弦|半减七|半減七|半减|半減', 'half diminished'], ['减七和弦|減七和弦|减减七|减七|減七', 'diminished seven'],
    ['七和弦|七和絃', 'seven'],
    ['大三和弦|大和弦|大调|大調', 'major'], ['小三和弦|小和弦|小调|小調', 'minor'], ['减三和弦|減三和弦|减和弦', 'diminished'], ['增三和弦|增和弦', 'augmented'],
    ['大三', 'major third'], ['小三', 'minor third'],
    ['属音|屬音|属|屬|属和弦|屬和弦', 'dominant'],
    ['明亮|快乐|快樂|开心|開心', 'happy'], ['暗淡|悲伤|悲傷|伤心|傷心', 'sad'],
    ['八度', 'octave'], ['三全音', 'tritone'], ['半音', 'semitone'], ['全音阶|全音階', 'whole tone'], ['全音', 'whole tone'], ['同度|一度', 'unison'],
    ['升', 'sharp'], ['降', 'flat'], ['还原|還原', 'natural'],
    ['主音', 'tonic'],
    ['未解决|未解決|没解决|沒解決|没有解决|沒有解決|半终止|半終止|开放|開放|悬着|懸著', 'open'],
    ['已解决|已解決|解决了|解決了|解决|解決|完满终止|完滿終止|正格终止|正格終止|终止|終止|封闭|封閉|闭合|閉合', 'resolved'],
    ['先上后下|先上後下|往返|上去又下来|回来|回來', 'turn'], ['上行|向上|往上|上升', 'up'], ['下行|向下|往下|下降', 'down'],
    ['大调音阶|大調音階|大音阶', 'major scale'], ['音阶|音階', 'scale'], ['五声音阶|五聲音階|五声调式|五聲調式|五声|五聲', 'pentatonic'], ['布鲁斯|藍調|蓝调|布魯斯', 'blues'],
    ['第一转位|第一轉位|六和弦', 'first inversion'], ['第二转位|第二轉位|四六和弦', 'second inversion'], ['原位', 'root position'],
    ['根音', 'root'], ['三音', 'third'], ['五音', 'fifth'], ['转位|轉位', 'inversion'],
    ['和声小调|和聲小調', 'harmonic minor'], ['旋律小调|旋律小調', 'melodic minor'], ['自然小调|自然小調', 'natural minor'],
    ['伊奥尼亚|伊奧尼亞|爱奥尼亚', 'ionian'], ['多利亚|多利亞|多里亚', 'dorian'], ['弗里几亚|弗里幾亞|弗里吉亚|弗利几亚', 'phrygian'], ['混合利底亚|混合利底亞|混合里底亚', 'mixolydian'],
    ['利底亚|利底亞|里底亚', 'lydian'], ['爱奥利亚|愛奧利亞|艾奥利亚', 'aeolian'], ['洛克里亚|洛克里亞|洛克利亚', 'locrian'], ['变化音阶|變化音階|altered', 'altered'], ['比波普', 'bebop'],
    ['大', 'major'], ['小', 'minor'], ['增', 'augmented'], ['减|減', 'diminished'], ['纯|純', 'perfect'],
    ['十三', '13'], ['十二', '12'], ['十一', '11'], ['十', '10'], ['一', '1'], ['二|两|兩', '2'], ['三', '3'], ['四', '4'], ['五', '5'], ['六', '6'], ['七', '7'], ['八', '8'], ['九', '9'],
  ],
  notes: {
    // Spoken Latin letters as Chinese recognizers sometimes write them (unverified).
    letter: [...ZH_ACC_PREFIX, ['西', 'c'], ['迪|弟', 'd'], ['伊|衣', 'e'], ['艾夫|爱夫|艾弗', 'f'], ['吉|鸡|機|机', 'g'], ['诶|欸|艾', 'a'], ['比|必|笔', 'b']],
    solfege: [['哆|多', 'do'], ['来|來|瑞', 're'], ['咪|米', 'mi'], ['发|發', 'fa'], ['唆|嗦|索|梭', 'sol'], ['拉|啦', 'la'], ['西|希', 'si']],
    acc: [['升|sheng', 'sharp'], ['降|jiang', 'flat'], ['还原|還原', 'natural']],
    slash: [['在低音|低音|over|转|轉', 'over']],
  },
  interval: { suffix: '度' },
};

const SPEECH: Partial<Record<LocaleCode, LocaleSpeech>> = { es: ES, pt: PT, fr: FR, it: IT, de: DE, ja: JA, ko: KO, zh: ZH };

/** Locales whose spoken answers go through this file (all but Hebrew and English). */
export const LOCALIZED_SPEECH = Object.keys(SPEECH) as LocaleCode[];

// ---------------------------------------------------------------- matching machinery
type Table = { map: Map<string, string>; re: RegExp | null; maxWords: number };
const tableCache = new Map<string, Table>();

function expand(rows: Rows, fold: (s: string) => string): Map<string, string> {
  const m = new Map<string, string>();
  for (const [keys, v] of rows) for (const k of keys.split('|')) {
    const f = fold(k);
    if (f && !m.has(f)) m.set(f, v);
  }
  return m;
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function tableFor(code: LocaleCode, sp: LocaleSpeech, domain: SpeechDomain, naming: InputNaming, part: 'main' | 'lone' | 'tokens'): Table {
  const key = `${code}:${domain}:${naming}:${part}`;
  const hit = tableCache.get(key);
  if (hit) return hit;
  let rows: Rows;
  if (part === 'lone') rows = sp.lone?.[domain as 'music' | 'tf'] ?? [];
  else if (part === 'tokens') rows = domain === 'notes' && naming !== 'letter' ? [] : sp.tokens?.[domain] ?? [];
  else if (domain === 'notes') {
    const names = naming === 'solfege' ? sp.notes.solfege : naming === 'german' ? (sp.notes.german ?? sp.notes.letter) : sp.notes.letter;
    rows = [...sp.commands, ...names, ...sp.notes.acc, ...(sp.notes.slash ?? [])];
  } else rows = [...sp.commands, ...(domain === 'tf' ? sp.tf : sp.music)];
  if (part === 'main' && sp.neg && domain !== 'notes') rows = [...rows, [sp.neg, NEG]];
  if (part === 'main' && sp.article && domain === 'music') rows = [...rows, [sp.article, ART]];
  const fold = sp.cjk ? foldCjk : foldLatin;
  const map = expand(rows, fold);
  const keys = [...map.keys()].sort((a, b) => b.length - a.length);
  const t: Table = {
    map,
    re: sp.cjk && keys.length ? new RegExp(keys.map(escapeRe).join('|'), 'g') : null,
    maxWords: Math.max(1, ...keys.map((k) => k.split(' ').length)),
  };
  tableCache.set(key, t);
  return t;
}

const INTERVAL_NOUNS = new Set(['unison', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'octave', 'ninth', 'eleventh', 'thirteenth', 'chord', 'triad', 'scale', 'pentatonic']);
const INTERVAL_ADJ = new Set(['major', 'minor', 'perfect', 'augmented', 'diminished', 'dominant']);
const SCALE_ADJ = new Set(['harmonic', 'melodic', 'natural', 'pentatonic']);

/** Romance order → English order: "third major" → "major third", "minor harmonic" → "harmonic minor". */
function reorder(ws: string[]): string[] {
  const out = [...ws];
  for (let i = 0; i + 1 < out.length; i++) {
    const a = out[i];
    const b = out[i + 1];
    if ((INTERVAL_NOUNS.has(a) && INTERVAL_ADJ.has(b)) || ((a === 'minor' || a === 'major') && SCALE_ADJ.has(b) && b !== 'pentatonic')) {
      out[i] = b;
      out[i + 1] = a;
      i++;
    }
  }
  return out;
}

/** A negation word followed by more words is "not" ("no es correcto" → "not … correct"); alone it is "no". */
function negations(ws: string[]): string[] {
  return ws.map((w, i) => (w === NEG ? (i + 1 < ws.length ? 'not' : 'no') : w));
}

function latinPass(text: string, sp: LocaleSpeech, code: LocaleCode, domain: SpeechDomain, naming: InputNaming): string {
  const folded = foldLatin(text);
  const lone = tableFor(code, sp, domain, naming, 'lone').map.get(folded);
  if (lone !== undefined) return lone;
  const t = tableFor(code, sp, domain, naming, 'main');
  const toks = folded.split(' ').filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < toks.length; ) {
    let matched = false;
    for (let n = Math.min(t.maxWords, toks.length - i); n >= 1; n--) {
      const v = t.map.get(toks.slice(i, i + n).join(' '));
      if (v !== undefined) {
        out.push(...v.split(' ').filter(Boolean));
        i += n;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    const w = toks[i++];
    if (domain === 'notes' ? NOTE_BLOCK.has(w) : BLOCK_WORDS.has(w)) continue;
    out.push(w);
  }
  const isNum = (w: string | undefined) => !!w && /^\d+$/.test(w);
  let ws = negations(out).flatMap((w, i, a) => (w !== ART ? [w] : a.length === 1 || i === a.length - 1 || isNum(a[i + 1]) || isNum(a[i - 1]) ? ['1'] : []));
  if (sp.reorder && domain === 'music') ws = reorder(ws);
  return ws.join(' ');
}

function cjkPass(text: string, sp: LocaleSpeech, code: LocaleCode, domain: SpeechDomain, naming: InputNaming): string {
  let s = foldCjk(text).trim();
  // A lone answer, with the polite ending off ("にです", "오요").
  const bare = s.replace(/[。、！？!?.\s]+$/u, '').replace(/(です|だよ|だ|입니다|이에요|예요|이요|요)$/u, '');
  const lone = tableFor(code, sp, domain, naming, 'lone').map.get(bare);
  if (lone !== undefined) return lone;
  const t = tableFor(code, sp, domain, naming, 'main');
  if (t.re) s = s.replace(t.re, (m) => ` ${t.map.get(m) ?? m} `);
  if (domain === 'music' && sp.interval) {
    const q = expand(sp.interval.quality ?? [], foldCjk);
    const nums = expand(sp.interval.nums ?? [], foldCjk);
    const alt = (m: Map<string, string>) => [...m.keys()].sort((x, y) => y.length - x.length).map(escapeRe);
    const qAlt = alt(q).join('|');
    const nAlt = ['\\d+', ...alt(nums)].join('|');
    const re = new RegExp(`${qAlt ? `(${qAlt})?` : '()?'}\\s*(${nAlt})\\s*${escapeRe(sp.interval.suffix)}`, 'gu');
    s = s.replace(re, (_m, ql: string | undefined, nl: string) => {
      const n = Number(/^\d+$/.test(nl) ? nl : nums.get(nl));
      const quality = ql ? q.get(ql) : undefined;
      // 1度 is the unison as an interval and "first" as a degree; both words, each parser takes its own.
      const noun = n === 1 ? 'unison first' : ORD[n] ?? String(n);
      return ` ${quality ? `${quality} ` : ''}${noun} `;
    });
  }
  const tok = tableFor(code, sp, domain, naming, 'tokens');
  const ws = s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => tok.map.get(w.replace(/(입니다|이에요|예요|이요|요|です)$/u, '')) ?? w)
    // what is left in the native script is filler (particles, "です", "是"…): drop it; Latin letters, digits and ♯/♭ words stay
    .map((w) => w.replace(/[^\x00-\x7f]+/g, ' ').trim())
    .filter(Boolean);
  // 降B / 升F / 変ロ / 내림나: the accidental comes first in these languages; English order is letter, accidental.
  const out = ws.join(' ').split(' ').filter(Boolean);
  if (domain === 'notes') {
    for (let i = 0; i + 1 < out.length; i++) {
      if ((out[i] === 'sharp' || out[i] === 'flat') && NOTE_WORD.has(out[i + 1]) && (i === 0 || !NOTE_WORD.has(out[i - 1]))) {
        [out[i], out[i + 1]] = [out[i + 1], out[i]];
        i++;
      }
    }
  }
  return out.join(' ');
}
const NOTE_WORD = new Set(['c', 'd', 'e', 'f', 'g', 'a', 'b', 'do', 're', 'mi', 'fa', 'sol', 'la', 'si']);

/**
 * Rewrite a transcript in `lang` into the English/Hebrew vocabulary the exercise parsers understand.
 * Hebrew and English (and any locale without a table) come back unchanged.
 */
export function localizeTranscript(text: string, lang: LocaleCode | null | undefined, domain: SpeechDomain, naming: InputNaming = 'letter'): string {
  const sp = lang ? SPEECH[lang] : undefined;
  if (!sp || !lang) return text;
  return sp.cjk ? cjkPass(text, sp, lang, domain, naming) : latinPass(text, sp, lang, domain, naming);
}

/** Does this language need the rewrite? (he / en never do.) */
export const needsLocalizing = (lang: LocaleCode | null | undefined): boolean => !!lang && !!SPEECH[lang];
