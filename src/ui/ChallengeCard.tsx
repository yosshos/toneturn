// The monthly challenge card (SPEC-BADGES P05, §3.3): this month's area, its three tiers as I · II · III with their
// thresholds, the reached tiers filled, a bar to the next one (≤ 92 %). No "x / y" counter, no metal names. It opens
// the challenges screen. The value comes from the caller (the one challenge function the badge P05 also reads).

import { challengeFor } from '../engine/ranks';
import { domainTopic } from './labels';
import type { Lang } from '../engine/badgeTypes';
import { tierRoman } from '../engine/badgeText';
import '../badges.css';

const T = {
  title: { en: 'Challenge of the month', he: 'אתגר החודש' },
  goal: { en: 'Right answers this month: {a}', he: 'תשובות נכונות החודש: {a}' },
};

export function ChallengeCard({ month, value, lang, onOpen }: { month: string; value: number; lang: Lang; onOpen?: () => void }) {
  const ch = challengeFor(month);
  const tier = ch.tiers.filter((t) => value >= t).length;
  const next = tier < 3 ? ch.tiers[tier] : null;
  const p = next === null ? 1 : Math.min(0.92, value / next);
  const a = domainTopic(ch.area, lang);
  const body = (
    <>
      <h2 className="bdg-h">
        {T.title[lang]}: {a}
      </h2>
      <p className="field-hint">{T.goal[lang].replace('{a}', a)}</p>
      <ol aria-hidden="true">
        {ch.tiers.map((t, i) => (
          <li key={i} className={tier > i ? 'got' : ''}>
            {tierRoman(i + 1)} · <bdi dir="ltr">{t}</bdi>
          </li>
        ))}
      </ol>
      <span className="bdg-bar" aria-hidden="true">
        <span style={{ width: `${Math.round(100 * p)}%`, maxWidth: next === null ? '100%' : undefined }} />
      </span>
    </>
  );
  return (
    <section className="set-card bdg-challenge" data-challenge-card={month}>
      {onOpen ? (
        <button type="button" className="bdg-challenge-btn" onClick={onOpen}>
          {body}
        </button>
      ) : (
        body
      )}
    </section>
  );
}
