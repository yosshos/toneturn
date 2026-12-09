// One device card of Settings › Instruments & devices (SPEC-DESIGN-PASS §7.3): a Paper glyph, the name, a status dot
// with a word (never colour alone), one small tonal action, live content, and the technical details folded (LTR).
import type { ReactNode } from 'react';
import { Card, Dot, RowIcon } from './kit';

type Lang = 'he' | 'en';

export function DeviceCard({ id, icon, name, ok, status, action, children, tech, lang }: { id: string; icon: string; name: string; ok: boolean; status: ReactNode; action?: ReactNode; children?: ReactNode; tech?: ReactNode; lang: Lang }) {
  return (
    <Card className="dv-card" data-device={id}>
      <div className="dv-hd">
        <RowIcon k={icon} />
        <span className="dv-tx">
          <b>{name}</b>
          <Dot ok={ok}>
            <span data-device-status={id}>{status}</span>
          </Dot>
        </span>
        {action}
      </div>
      {children}
      {tech && (
        <details className="dv-tech">
          <summary>{lang === 'he' ? 'פרטים טכניים' : 'Technical details'}</summary>
          <div className="dv-tech-b" dir="ltr">
            {tech}
          </div>
        </details>
      )}
    </Card>
  );
}
