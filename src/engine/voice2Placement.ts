// SPEC-VOICE-2 §4.2 / §4.7: the path ratings of the planned voice levels 2401–2455 (built in §7 stage 10), plugged in at
// the END of levelPlacement's PLACEMENT_TABLES. Each rating is chosen so the interim rule (tierOfRating(r, 'voice')) gives
// the level's tier (a verified basis where voiceTier.ts VOICE_TIER has one, else the author's proposal), and so
// monotoneFamily never lifts it in its family's new order (V2-MAP-1, V2-MAP-2). The items' difficulty never places the
// level. Pure data.

export const VOICE2_PLACEMENT: Record<string, number> = {
  // §4.7.1 Expression & control (v-artic 2401–2404; v-dyn; v-vib)
  'vocal:2401': 840,
  'vocal:2407': 820, // RSL G1
  'vocal:2402': 920,
  'vocal:2405': 940, // RSL G2
  'vocal:2403': 1080,
  'vocal:2406': 1090,
  'vocal:2404': 1170,
  'vocal:2408': 1180,
  'vocal:2409': 1300,
  'vocal:2410': 1320,
  // §4.7.2 Time at T0–T2 (v-time, before 1101)
  'vocal:2411': 720,
  'vocal:2412': 760,
  'vocal:2413': 820,
  'vocal:2414': 850, // RSL G1
  'vocal:2415': 900, // RSL G2
  'vocal:2416': 950,
  // §4.7.3 Sight-reading: the entry, then sightGen 6–12
  'vocal:2431': 820, // RSL G1
  'vocal:2433': 840,
  'vocal:2432': 900, // RSL G2
  'vocal:2434': 920,
  'vocal:2435': 1210,
  'vocal:2436': 1225,
  'vocal:2437': 1290,
  'vocal:2438': 1310,
  'vocal:2439': 1350,
  'vocal:2440': 1390,
  'vocal:2441': 1490,
  // §4.7.4 Harmony (v-harmony)
  'vocal:2421': 900,
  'vocal:2422': 950,
  'vocal:2423': 1100, // proposal 3 ([S14] not verified)
  'vocal:2424': 1180,
  'vocal:2425': 1300,
  // §4.7.5 Improvisation (v-impro)
  'vocal:2451': 1120, // RSL G4
  'vocal:2452': 1180, // RSL G5
  'vocal:2455': 1200, // RSL G5
  'vocal:2453': 1360,
  'vocal:2454': 1380,
};

/** The tier each planned level is meant to have (§4.7 "T" columns: the verified basis or the proposal), for V2-MAP-1. */
export const VOICE2_TIER_PLAN: Record<string, number> = {
  'vocal:2401': 1, 'vocal:2407': 1, 'vocal:2402': 2, 'vocal:2405': 2, 'vocal:2403': 3, 'vocal:2406': 3, 'vocal:2404': 4, 'vocal:2408': 4, 'vocal:2409': 5, 'vocal:2410': 5,
  'vocal:2411': 0, 'vocal:2412': 0, 'vocal:2413': 1, 'vocal:2414': 1, 'vocal:2415': 2, 'vocal:2416': 2,
  'vocal:2431': 1, 'vocal:2433': 1, 'vocal:2432': 2, 'vocal:2434': 2, 'vocal:2435': 4, 'vocal:2436': 4, 'vocal:2437': 5, 'vocal:2438': 5, 'vocal:2439': 6, 'vocal:2440': 6, 'vocal:2441': 7,
  'vocal:2421': 2, 'vocal:2422': 2, 'vocal:2423': 3, 'vocal:2424': 4, 'vocal:2425': 5,
  'vocal:2451': 3, 'vocal:2452': 4, 'vocal:2455': 4, 'vocal:2453': 6, 'vocal:2454': 6,
};
