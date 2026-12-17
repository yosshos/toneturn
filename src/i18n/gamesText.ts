// Strings of the studio game frame (cover, HUD, level row). Kept apart from strings.ts (redesign 2026-11-17).
export const GAMES_TX = {
  howTo: { en: 'How to play', he: 'איך משחקים' },
  hideHowTo: { en: 'Hide', he: 'הסתרה' },
  level: { en: 'Stage', he: 'שלב' },
  chooseLevel: { en: 'Choose a stage', he: 'בחירת שלב' },
  done: { en: 'Done', he: 'סיום' },
  close: { en: 'Close', he: 'סגירה' },
  progress: { en: 'Progress', he: 'התקדמות' },
  // the play HUD and the result cards
  round: { en: 'Round', he: 'סיבוב' },
  score: { en: 'Score', he: 'ניקוד' },
  newBest: { en: 'New personal best', he: 'שיא אישי חדש' },
  tempo: { en: 'Tempo', he: 'טמפו' },
} as const;
