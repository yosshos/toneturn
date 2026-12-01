// The legal pages: privacy policy, terms of use, children's notice (closed-beta safety floor, owner 2026-12-01).
// DRAFTS for the owner's legal review (src/engine/safety.ts LEGAL_DRAFT): every page shows a visible DRAFT banner and
// ends with the open points the review must settle. Written from what the app actually stores (the code and
// supabase/migrations as of 2026-12-01), plainly, without legal filler. Contact is the in-app "Contact support" form:
// no personal email is published. English and Hebrew here; the other locales go through the catalogs (translate()),
// which fall back to the English text.

export type LegalDoc = 'privacy' | 'terms' | 'children';
export interface LegalSection {
  h: string;
  p: string[];
}
export interface LegalPage {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  /** Open points for the legal review (shown while LEGAL_DRAFT is on). */
  review: string[];
}

export const LEGAL_UPDATED = '2026-12-01';

const EN: Record<LegalDoc, LegalPage> = {
  privacy: {
    title: 'Privacy policy',
    updated: `Draft of ${LEGAL_UPDATED}`,
    intro: 'The 7th Sense is a music practice app: ear training, theory and instrument practice. This page says what the app keeps about you, where, why, and how to remove it.',
    sections: [
      {
        h: 'Without an account',
        p: [
          'You can use the app without signing in. Then everything stays on this device, in the browser’s storage: your settings, progress and practice results, your recordings and takes, your own charts, drills and licks.',
          'Nothing of it is sent to us. Settings → Account → Erase this device removes it.',
        ],
      },
      {
        h: 'With an account (Google sign-in)',
        p: [
          'Signing in keeps your progress across devices. Google tells us your email address, your name and the address of your Google profile picture. We do not receive your Google password.',
          'We then store on our server: your profile (nickname, flag, picture icon and colour, and a profile photo only if you upload one), your privacy choices, your year of birth, your time zone and your app settings; your practice results (what you practised, when, how accurately and how fast, XP), your streak days, game bests, drill progress and progress snapshots.',
          'If you use them: friends and friend requests, blocks and reports, duels, the weekly league, duets, nudges, cheers and gifts, online rooms and their quick messages, shared licks and phrases (with their audio clip only when you choose to attach it), classes, assignments, submissions and teacher comments, and the notes of starred takes when you turn on their sync.',
        ],
      },
      {
        h: 'Recordings and the microphone',
        p: [
          'The microphone is used only while an exercise listens. Recordings and takes stay on this device unless you share one yourself.',
          'Answering by voice uses your browser’s speech service; in Chrome and Edge that audio may be processed online by the browser maker, under their terms.',
        ],
      },
      {
        h: 'The AI coach',
        p: [
          'When you ask for an explanation, a hint or a practice note, our server sends a short summary of what the app measured (for example the topic, the keys and the tempo) to Anthropic, which runs the Claude model that writes the answer. Your name and email are not sent. Anthropic does not use this data to train its models under its commercial terms.',
          'We count AI requests per player per day to apply the daily limit. First-turn explanations are kept, without any user id, so the next player asking the same question gets the same answer.',
        ],
      },
      {
        h: 'Notifications',
        p: ['If you allow notifications, your browser gives us a push address, which we store to send practice reminders, class and friend notices. Turning notifications off in Settings removes it.'],
      },
      {
        h: 'What others see',
        p: [
          'Friends see your nickname, flag and picture, and your levels and activity as “Share my stats” allows. The league shows strangers your nickname only, or “Player” when you are young, your age is unknown, or you chose to be anonymous.',
          'A teacher whose class you join sees your practice for their assignments, your XP, streak, league and levels.',
        ],
      },
      {
        h: 'Who processes the data',
        p: [
          'Supabase hosts the database, sign-in and stored files. Netlify serves the app. Anthropic answers AI coach requests. Google provides sign-in. Your browser maker delivers notifications and, if you answer by voice, may process speech.',
          'We use no analytics, no advertising and no tracking cookies. The app stores its data in your browser’s local storage, not in cookies.',
        ],
      },
      {
        h: 'Why we keep it',
        p: ['To run the app you asked for: keep your progress, show it to you, adapt the practice to it, and run the social and class features you use. We do not sell personal data and do not use it for advertising.'],
      },
      {
        h: 'How long',
        p: ['As long as your account exists. When you delete your account, its data is deleted from the database and its stored files at once.'],
      },
      {
        h: 'Your rights',
        p: [
          'Download my data: Settings → Account gives you one file with what this device keeps and what the server keeps about you.',
          'Delete account: Settings → Account → Delete account removes your account, every row that names you and your stored files, then erases this device.',
          'Correct: change your profile and settings in the app. A wrong year of birth can be fixed through Contact support.',
        ],
      },
      {
        h: 'Contact',
        p: ['Signed in: Settings → Account → Contact support. We do not publish a personal email address.'],
      },
    ],
    review: [
      'The operator’s legal name and country, and the governing law.',
      'Where Supabase stores the data (region) and whether backups keep deleted data for a period; add that period here.',
      'The legal bases per purpose (contract, consent for notifications and the microphone) if EU/UK users are admitted.',
      'Update this page if error logging or payments are added before launch.',
      'Confirm Anthropic’s current data-use terms for API requests.',
    ],
  },
  terms: {
    title: 'Terms of use',
    updated: `Draft of ${LEGAL_UPDATED}`,
    intro: 'These terms apply to the closed beta of The 7th Sense. By using the app you accept them.',
    sections: [
      {
        h: 'The closed beta',
        p: [
          'The beta is by invitation, free of charge, and for people aged 13 or older. Features may change, break or be removed, and progress may be reset while the app is in beta.',
          'Classes are open only to players aged 13 or older.',
        ],
      },
      {
        h: 'Your account',
        p: ['Keep your sign-in to yourself. You are responsible for what is done with your account. You can delete it at any time in Settings → Account.'],
      },
      {
        h: 'Behaviour',
        p: [
          'Be respectful. Do not harass or impersonate anyone, do not use offensive nicknames or photos, and do not try to contact children you do not know.',
          'Do not upload audio or text you have no right to share. Do not try to break, overload or reverse-engineer the service, or to read other players’ data.',
          'Block and Report are on every screen that shows another player. Reports are reviewed by the app’s operator. We may hide content, reset a nickname or close an account that breaks these rules.',
        ],
      },
      {
        h: 'Your content',
        p: ['What you create stays yours. When you share a lick, a phrase or a recording, you let the people you shared it with hear and use it inside the app, until you remove it.'],
      },
      {
        h: 'Music and measurements',
        p: [
          'The exercises, original tunes and texts in the app belong to its operator or are used with permission.',
          'Scores, levels and AI notes are practice aids. They are not a formal assessment or a certificate.',
        ],
      },
      {
        h: 'No warranty',
        p: ['The beta is provided as it is, without warranties. As far as the law allows, the operator is not liable for lost progress or for indirect damage.'],
      },
      {
        h: 'Changes',
        p: ['We may update these terms. A material change is shown in the app before it applies.'],
      },
      {
        h: 'Contact',
        p: ['Signed in: Settings → Account → Contact support.'],
      },
    ],
    review: [
      'The operator’s legal name, country, governing law and courts.',
      'The liability and warranty wording under that law (consumer protection may limit it).',
      'Terms for payments and the teacher plan before either is sold.',
    ],
  },
  children: {
    title: 'Notice about children',
    updated: `Draft of ${LEGAL_UPDATED}`,
    intro: 'The closed beta is for people aged 13 or older. This notice explains how the app protects younger players and how a parent can act.',
    sections: [
      {
        h: 'Age',
        p: [
          'The app asks for the year of birth once, before the first social step: friends, the league, classes, online rooms or sharing. Until it is answered, the app treats the player as young.',
          'Classes need an age of 13 or older.',
        ],
      },
      {
        h: 'Young-player mode',
        p: [
          'Under 13, or while the age is unknown: no profile photo, friend requests by code only, challenges and messages from friends only, no quick messages in games, no activity feed, no sharing outside the app, “Player” instead of the nickname in the league and in rooms, and only levels (not activity) shared with friends.',
          'Without an account, nothing leaves the device.',
        ],
      },
      {
        h: 'Parents',
        p: [
          'If your child under 13 has an account, you can delete it with them: Settings → Account → Delete account removes the account and every row and file that names it.',
          'You can also send a request through Settings → Account → Contact support on the child’s account. The parent link for teachers’ reports is switched off for now.',
        ],
      },
      {
        h: 'What we do not do',
        p: ['No advertising, no selling of data, no free chat between players, no private messages between students.'],
      },
    ],
    review: [
      'Whether under-13 accounts are refused at sign-up during the beta, or only placed in young-player mode.',
      'Verifiable parental consent (US COPPA, 2025 rule) before any under-13 use outside the beta; the age of consent per country (up to 16 in parts of the EU).',
      'How the operator verifies a parent’s deletion request made outside the child’s account.',
    ],
  },
};

const HE: Record<LegalDoc, LegalPage> = {
  privacy: {
    title: 'מדיניות פרטיות',
    updated: `טיוטה מ־${LEGAL_UPDATED}`,
    intro: 'החוש ה־7 היא אפליקציה לאימון מוזיקלי: אימון שמיעה, תיאוריה ונגינה. בעמוד הזה כתוב מה האפליקציה שומרת עליכם, איפה, למה, ואיך מוחקים.',
    sections: [
      {
        h: 'בלי חשבון',
        p: [
          'אפשר להשתמש באפליקציה בלי להתחבר. אז הכול נשאר במכשיר הזה, באחסון של הדפדפן: ההגדרות, ההתקדמות ותוצאות האימון, ההקלטות והביצועים, דפי האקורדים, התרגילים והליקים שלכם.',
          'שום דבר מזה לא נשלח אלינו. הגדרות ← חשבון ← מחיקת הנתונים במכשיר מוחקת אותו.',
        ],
      },
      {
        h: 'עם חשבון (התחברות עם Google)',
        p: [
          'התחברות שומרת את ההתקדמות בין מכשירים. Google מעבירה לנו את כתובת האימייל, השם וכתובת תמונת הפרופיל שלכם ב־Google. את הסיסמה ל־Google אנחנו לא מקבלים.',
          'בשרת נשמרים: הפרופיל (כינוי, דגל, סמל וצבע, ותמונת פרופיל רק אם העליתם), בחירות הפרטיות, שנת הלידה, אזור הזמן והגדרות האפליקציה; תוצאות האימון (מה תרגלתם, מתי, באיזה דיוק ובאיזו מהירות, XP), ימי הרצף, השיאים במשחקים, ההתקדמות בתרגילים ותמונות מצב של ההתקדמות.',
          'אם אתם משתמשים בהם: חברים ובקשות חברות, חסימות ודיווחים, דו־קרבות, הליגה השבועית, רצפים זוגיים, תזכורות, מחיאות כפיים ומתנות, חדרים מקוונים והודעות מהירות, ליקים ומשפטים ששיתפתם (עם קטע השמע רק אם בחרתם לצרף), כיתות, משימות, הגשות והערות מורים, וההערות של ביצועים מסומנים אם הפעלתם את הסנכרון שלהן.',
        ],
      },
      {
        h: 'הקלטות ומיקרופון',
        p: [
          'המיקרופון פועל רק בזמן שתרגיל מקשיב. הקלטות וביצועים נשארים במכשיר, אלא אם שיתפתם אחד בעצמכם.',
          'מענה בקול משתמש בשירות הדיבור של הדפדפן; ב־Chrome וב־Edge ייתכן שהשמע יעובד ברשת אצל יצרן הדפדפן, לפי התנאים שלו.',
        ],
      },
      {
        h: 'המאמן (בינה מלאכותית)',
        p: [
          'כשאתם מבקשים הסבר, רמז או הערת אימון, השרת שלנו שולח סיכום קצר של מה שהאפליקציה מדדה (למשל הנושא, הסולמות והטמפו) ל־Anthropic, שמפעילה את מודל Claude שכותב את התשובה. השם והאימייל שלכם לא נשלחים. לפי התנאים המסחריים שלה, Anthropic לא מאמנת את המודלים שלה על המידע הזה.',
          'אנחנו סופרים בקשות לכל שחקן בכל יום כדי לאכוף את המגבלה היומית. הסבר ראשון לשאלה נשמר בלי שום מזהה משתמש, כדי שהשחקן הבא שישאל אותה יקבל אותה תשובה.',
        ],
      },
      {
        h: 'התראות',
        p: ['אם אישרתם התראות, הדפדפן נותן לנו כתובת התראה, שנשמרת כדי לשלוח תזכורות אימון והודעות מהכיתה ומחברים. כיבוי ההתראות בהגדרות מוחק אותה.'],
      },
      {
        h: 'מה אחרים רואים',
        p: [
          'חברים רואים את הכינוי, הדגל והתמונה, ואת הרמות והפעילות לפי מה ש״שיתוף הנתונים שלי״ מאפשר. בליגה זרים רואים רק את הכינוי, או ״Player״ כשאתם צעירים, כשהגיל לא ידוע או כשבחרתם להיות אנונימיים.',
          'מורה שהצטרפתם לכיתה שלו רואה את האימון במשימות שלו, את ה־XP, הרצף, הליגה והרמות.',
        ],
      },
      {
        h: 'מי מעבד את המידע',
        p: [
          'Supabase מארחת את מסד הנתונים, ההתחברות והקבצים. Netlify מגישה את האפליקציה. Anthropic עונה לבקשות המאמן. Google מספקת את ההתחברות. יצרן הדפדפן מעביר התראות, ואם עונים בקול, ייתכן שהוא מעבד דיבור.',
          'אין אצלנו אנליטיקה, אין פרסום ואין עוגיות מעקב. האפליקציה שומרת את המידע באחסון המקומי של הדפדפן, לא בעוגיות.',
        ],
      },
      {
        h: 'למה אנחנו שומרים',
        p: ['כדי להפעיל את מה שביקשתם: לשמור את ההתקדמות, להציג אותה, להתאים אליה את האימון, ולהפעיל את הכלים החברתיים והכיתתיים שבהם אתם משתמשים. אנחנו לא מוכרים מידע אישי ולא משתמשים בו לפרסום.'],
      },
      {
        h: 'כמה זמן',
        p: ['כל עוד החשבון קיים. כשמוחקים את החשבון, המידע שלו נמחק מיד ממסד הנתונים ומהקבצים השמורים.'],
      },
      {
        h: 'הזכויות שלכם',
        p: [
          'להוריד את הנתונים: הגדרות ← חשבון נותנת קובץ אחד עם מה שהמכשיר שומר ומה שהשרת שומר עליכם.',
          'למחוק את החשבון: הגדרות ← חשבון ← מחיקת החשבון מוחקת את החשבון, כל שורה שמזכירה אתכם ואת הקבצים השמורים, ואז את הנתונים במכשיר.',
          'לתקן: משנים את הפרופיל וההגדרות באפליקציה. שנת לידה שגויה מתקנים דרך פנייה לתמיכה.',
        ],
      },
      {
        h: 'יצירת קשר',
        p: ['כשאתם מחוברים: הגדרות ← חשבון ← פנייה לתמיכה. אנחנו לא מפרסמים כתובת אימייל אישית.'],
      },
    ],
    review: [
      'השם המשפטי של המפעיל, המדינה והדין החל.',
      'איפה Supabase שומרת את המידע (אזור), והאם גיבויים שומרים מידע שנמחק לתקופה; להוסיף את התקופה כאן.',
      'הבסיס החוקי לכל מטרה (חוזה, הסכמה להתראות ולמיקרופון) אם יתקבלו משתמשים מהאיחוד האירופי ובריטניה.',
      'לעדכן את העמוד אם יתווספו רישום שגיאות או תשלומים לפני ההשקה.',
      'לאשר את תנאי השימוש העדכניים של Anthropic בבקשות API.',
    ],
  },
  terms: {
    title: 'תנאי שימוש',
    updated: `טיוטה מ־${LEGAL_UPDATED}`,
    intro: 'התנאים האלה חלים על גרסת הבטא הסגורה של החוש ה־7. השימוש באפליקציה הוא הסכמה להם.',
    sections: [
      {
        h: 'הבטא הסגורה',
        p: [
          'הבטא בהזמנה בלבד, בחינם, ולבני 13 ומעלה. בזמן הבטא כלים יכולים להשתנות, להישבר או לרדת, וההתקדמות עשויה להתאפס.',
          'כיתות פתוחות רק לבני 13 ומעלה.',
        ],
      },
      {
        h: 'החשבון שלכם',
        p: ['שמרו את ההתחברות לעצמכם. אתם אחראים למה שנעשה בחשבון. אפשר למחוק אותו בכל רגע בהגדרות ← חשבון.'],
      },
      {
        h: 'התנהגות',
        p: [
          'שמרו על כבוד. אל תטרידו ואל תתחזו לאף אחד, אל תשתמשו בכינויים או בתמונות פוגעניים, ואל תנסו ליצור קשר עם ילדים שאינכם מכירים.',
          'אל תעלו שמע או טקסט שאין לכם זכות לשתף. אל תנסו לשבור, להעמיס או לפרק את השירות, או לקרוא מידע של שחקנים אחרים.',
          'חסימה ודיווח זמינים בכל מסך שמציג שחקן אחר. מפעיל האפליקציה בודק את הדיווחים. אנחנו רשאים להסתיר תוכן, לאפס כינוי או לסגור חשבון שמפר את הכללים.',
        ],
      },
      {
        h: 'התוכן שלכם',
        p: ['מה שאתם יוצרים נשאר שלכם. כשאתם משתפים ליק, משפט או הקלטה, אתם מרשים למי ששיתפתם לשמוע ולהשתמש בהם בתוך האפליקציה, עד שתסירו אותם.'],
      },
      {
        h: 'מוזיקה ומדידות',
        p: [
          'התרגילים, המנגינות המקוריות והטקסטים באפליקציה שייכים למפעיל או משמשים ברשות.',
          'ציונים, רמות והערות המאמן הם כלי עזר לאימון. הם אינם הערכה רשמית ואינם תעודה.',
        ],
      },
      {
        h: 'בלי אחריות',
        p: ['הבטא ניתנת כמות שהיא, בלי אחריות. ככל שהחוק מתיר, המפעיל אינו אחראי להתקדמות שאבדה או לנזק עקיף.'],
      },
      {
        h: 'שינויים',
        p: ['ייתכן שנעדכן את התנאים. שינוי מהותי יוצג באפליקציה לפני שייכנס לתוקף.'],
      },
      {
        h: 'יצירת קשר',
        p: ['כשאתם מחוברים: הגדרות ← חשבון ← פנייה לתמיכה.'],
      },
    ],
    review: [
      'השם המשפטי של המפעיל, המדינה, הדין החל ומקום השיפוט.',
      'נוסח האחריות וההגבלות לפי אותו דין (הגנת הצרכן עשויה להגביל אותו).',
      'תנאים לתשלומים ולמנוי המורה לפני שאחד מהם יימכר.',
    ],
  },
  children: {
    title: 'הודעה לגבי ילדים',
    updated: `טיוטה מ־${LEGAL_UPDATED}`,
    intro: 'הבטא הסגורה מיועדת לבני 13 ומעלה. ההודעה הזו מסבירה איך האפליקציה מגינה על שחקנים צעירים ומה הורה יכול לעשות.',
    sections: [
      {
        h: 'גיל',
        p: [
          'האפליקציה שואלת על שנת הלידה פעם אחת, לפני הצעד החברתי הראשון: חברים, הליגה, כיתות, חדרים מקוונים או שיתוף. עד שעונים, האפליקציה מתייחסת לשחקן כצעיר.',
          'כיתות דורשות גיל 13 ומעלה.',
        ],
      },
      {
        h: 'מצב שחקן צעיר',
        p: [
          'מתחת לגיל 13, או כשהגיל לא ידוע: בלי תמונת פרופיל, בקשות חברות רק בקוד, אתגרים והודעות רק מחברים, בלי הודעות מהירות במשחקים, בלי פיד פעילות, בלי שיתוף מחוץ לאפליקציה, ״Player״ במקום הכינוי בליגה ובחדרים, ורק רמות (לא פעילות) משותפות עם חברים.',
          'בלי חשבון, שום דבר לא יוצא מהמכשיר.',
        ],
      },
      {
        h: 'הורים',
        p: [
          'אם לילד שלכם מתחת לגיל 13 יש חשבון, אפשר למחוק אותו יחד איתו: הגדרות ← חשבון ← מחיקת החשבון מוחקת את החשבון וכל שורה וקובץ שמזכירים אותו.',
          'אפשר גם לשלוח בקשה דרך הגדרות ← חשבון ← פנייה לתמיכה בחשבון של הילד. קישור ההורים לדוחות המורה כבוי בינתיים.',
        ],
      },
      {
        h: 'מה אנחנו לא עושים',
        p: ['בלי פרסום, בלי מכירת מידע, בלי צ׳אט חופשי בין שחקנים, בלי הודעות פרטיות בין תלמידים.'],
      },
    ],
    review: [
      'האם בזמן הבטא חשבונות של מתחת לגיל 13 נחסמים בהרשמה, או רק עוברים למצב שחקן צעיר.',
      'הסכמת הורים מאומתת (COPPA בארה״ב, הכלל של 2025) לפני כל שימוש של מתחת לגיל 13 מחוץ לבטא; גיל ההסכמה בכל מדינה (עד 16 בחלק ממדינות האיחוד האירופי).',
      'איך המפעיל מאמת בקשת מחיקה של הורה שנשלחת שלא מחשבון הילד.',
    ],
  },
};

export const LEGAL_TEXT: Record<'en' | 'he', Record<LegalDoc, LegalPage>> = { en: EN, he: HE };

/** Short labels for links and the draft banner. */
export const LEGAL_LABELS = {
  en: { privacy: 'Privacy', terms: 'Terms', children: 'Children', draft: 'DRAFT: not yet reviewed by a lawyer. The final text may change.', review: 'Open points for the legal review', close: 'Close', updated: 'Updated' },
  he: { privacy: 'פרטיות', terms: 'תנאי שימוש', children: 'ילדים', draft: 'טיוטה: עוד לא נבדקה על ידי עורך דין. הנוסח הסופי עשוי להשתנות.', review: 'נקודות פתוחות לבדיקה המשפטית', close: 'סגירה', updated: 'עודכן' },
} as const;
