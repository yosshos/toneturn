// All tools (SPEC-DESIGN-PASS §6.3): every practice tool of every course, grouped Pitch · Time · Listen. The course's
// strip (Practice, the side menu, the menu sheet) shows at most three of them and this page last; nothing else lists
// the rest. The entries and groups are navRegistry.ts's (one registry).

import { Card, Row, RowIcon, Rows } from './kit';
import { Icon } from './icons';
import { TOOL_GROUPS, type NavId } from './navRegistry';

type Lang = 'he' | 'en';

export function AllToolsScreen({ lang, onOpen, onBack }: { lang: Lang; onOpen: (id: NavId) => void; onBack: () => void }) {
  const he = lang === 'he';
  return (
    <main className="panel-screen all-tools" data-all-tools="1">
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label={he ? 'חזרה' : 'Back'}>
          <Icon k="back" />
        </button>
        <h1>{he ? 'כל הכלים' : 'All tools'}</h1>
      </header>
      {TOOL_GROUPS.map((g) => (
        <Card key={g.id} title={g.name[lang]} flush data-tool-group={g.id}>
          <Rows label={g.name[lang]}>
            {g.tools.map((t) => (
              <Row key={t.id} icon={<RowIcon k={t.id} />} name={t.label[lang]} onClick={() => onOpen(t.id)} chevron data-tool={t.id} />
            ))}
          </Rows>
        </Card>
      ))}
    </main>
  );
}
