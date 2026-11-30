# What the "Technique" container holds, and what to call it (2026-11-30)

This audit read the code only; nothing was edited.

## The problem
"Technique" means two different things in the app today.

- **The narrow skill-map area.** It covers scales, arpeggios, fingers and both hands at speed (SPEC-SKILL-MAP §2.1). On drums this area is already called "Rudiments". Voice has no Technique area.
- **The container for all instrument drills.** The drills hub, the Sidebar, the Practice-tab rows, the Practice rank tile, "Today's technique", the workout key block, the minutes kind `technique` (drills plus licks), the taxonomy subs "Piano technique", and the voice row "Vocal technique", which opens scat, harmony, songs and sight-singing.

The Technique area is only a small share of what the container holds:

| Instrument | Technique families | All families in the container | Share |
|---|---|---|---|
| Piano | 9 | 54 | 17 % |
| Guitar | 10 | 44 | 23 % |
| Bass | 14 | 50 | 28 % |
| Drums | 7 | 29 | 24 % |
| Voice | 0 | 28 | 0 % |

The rest is harmony and voicings, comping, time and grooves, vocabulary and lines, repertoire, reading, and playing by ear.

The progress model (PM §2.7.1) keeps area names in English while navigation stays translated. If nothing changes, Hebrew users will see "Technique" (the area) next to "טכניקה" (the container) on the same screens.

## Options for the container's name
| Option | For | Against |
|---|---|---|
| **Drills / תרגילים (recommended)** | The hub already calls its contents this ("Drills", "My drills", "Create a drill"). It matches the route id `drills`. It sits naturally under Train next to Licks and Games. It translates cleanly. | Generic. The course subtitle has to say what is inside. |
| At the piano / ליד הפסנתר (per course) | The most accurate description. The unit openers already use it. | It is a phrase rather than a name, it changes per course, the Hebrew preposition varies, and the Sidebar would still need a generic fallback. |
| Workshop / סדנה | Warm and mature. | Vague. In Hebrew it sounds like a course or an event. |
| Playing / נגינה | Natural in Hebrew. | Clashes with the Practice tab's "Play / לנגן" group and with the channel label "Played / נגינה". Rejected. |
| Practice room / חדר תרגול | — | Clashes with the Practice tab and with the practice session. Rejected. |

## Recommendation
- **Rename the container to "Drills / תרגילים" everywhere.** Each course gets a subtitle saying what it holds, for example "Scales, voicings, comping, lines, measured on the keys".
- **Other labels move with it:**
  - "Vocal technique" becomes "Voice drills / תרגילי קול".
  - The workout key block becomes "Key work / עבודה בסולם".
  - "Today's technique" becomes "Today's drills".
  - The minutes kind label becomes "Drills".
  - The taxonomy subs become "Piano drills" and so on.
- **"Technique" stays as the narrow area,** the standard term in teaching.
  - No container label may contain the word.
  - The hub's topic chips are regrouped by the skill-map areas (Technique, Harmony & voicings, Comping, …).
  - "Hand technique" becomes "Hands".
  - Drums keep "Rudiments".
- **Size of the change:** about 60 source sites in about 30 files, and about 175 catalog entries across 8 locales. Internal ids stay unchanged, because the server, SPEC-BADGES' strict id parser and the synced stores depend on them. Old release notes stay as written. This is best folded into the progress model's label pass, which already rewrites several of these sites.

## Decisions for the owner
1. Drills / תרגילים, or "At the piano / ליד הפסנתר" per course.
2. Regroup the hub's topic chips by the skill-map areas: yes or no. Recommended: yes.
