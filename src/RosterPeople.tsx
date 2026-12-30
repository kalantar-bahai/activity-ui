'use client';

import { Fragment, useState, type CSSProperties } from 'react';
import { useActivityUi } from './context';
import { othersLines, personName, removeLabel } from './roster';
import { RemoveButton, RemoveConfirm } from './RemoveButton';
import type { ActivityTypeCode, Roster, RosterPerson } from './types';

const MUTED: CSSProperties = { fontSize: 13, color: '#718096' };

// Who may be taken off: cluster-notebook's canRemove (cn #626), for someone with a record here. Confirmed with
// cluster-notebook 2026-12-24: true wherever the caller may remove that person now (an editor: everyone on an open
// activity; a tutor of an open circle: everyone on it); false on a completed activity and on the study items' rosters.
export function removable(p: Roster['people'][number]): boolean {
  return p.canRemove === true && Boolean(p.individualId);
}

// Owner (#68): unticking a finished circle's tutor takes the book's credit from them in SRP; one line says so.
export const NO_CREDIT_TEXT = 'SRP no longer credits them for the book.';

// A finished activity's "Current" tick, 44px to tap (#68), exported for an app that draws its own rows (#73). With
// noCredit (a finished circle's tutor), one line under it once unticked.
export function CurrentTick({ name, current, onChange, noCredit = false }: {
  name: string; current: boolean; onChange: (current: boolean) => void; noCredit?: boolean;
}) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 44, fontSize: 13, color: '#4a5568' }}>
        <input type="checkbox" aria-label={`${name} current`} checked={current} onChange={e => onChange(e.target.checked)} style={{ width: 20, height: 20 }} />Current
      </label>
      {noCredit && !current && <span style={MUTED}>{NO_CREDIT_TEXT}</span>}
    </span>
  );
}

// Named people, one per line (✓ completed, ✗ not, when `marks`), then who else there is. With `onRemove`, a round
// "−" beside each person cluster-notebook says the caller may take off; `canRemove` overrides that test where the app
// knows better (a finished activity's roster, #68), and `confirmRemove` asks once, in that line, before onRemove (per
// person when a function, undefined for none: a waiting add is cancelled at once, #75). With
// `onCurrent`, a "Current" tick where canMarkCurrent (#68).
export function RosterPeople({ roster, marks = false, onRemove, canRemove = removable, confirmRemove, onCurrent, role = 'participant', code }: {
  roster: Roster; marks?: boolean; onRemove?: (id: string) => void; canRemove?: (p: RosterPerson) => boolean; confirmRemove?: string | ((p: RosterPerson) => string | undefined);
  onCurrent?: (id: string, current: boolean) => void; role?: 'facilitator' | 'participant'; code?: ActivityTypeCode;
}) {
  const { PersonName } = useActivityUi();
  const others = othersLines(roster);
  const [asking, setAsking] = useState<string | null>(null);
  const tap = (id: string, ask: string | undefined) => (ask ? setAsking(id) : onRemove?.(id));
  if (roster.people.length === 0 && others.length === 0) return <div style={MUTED}>No one recorded.</div>;
  return (
    <div style={{ fontSize: 14, color: '#2d3748', lineHeight: 1.6 }}>
      {roster.people.map((p, i) => {
        const name = personName(p) || 'Someone';
        const mark = marks && p.completed !== null ? (p.completed ? ' ✓' : ' ✗') : '';
        const label = removeLabel(name, role, code);
        const tick = onCurrent && p.canMarkCurrent === true && p.individualId;
        const current = p.current !== false;
        const ask = typeof confirmRemove === 'function' ? confirmRemove(p) : confirmRemove;
        return (
          <Fragment key={p.individualId ?? `srp-${i}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: onRemove || tick ? 44 : undefined }}>
            <span style={{ display: 'flex', flexDirection: 'column' }}>
              <span><PersonName name={name} inSrp={p.inSrp ?? true} archived={Boolean(p.archivedAt)} possibleMatch={Boolean(p.possibleMatch)} />{mark}</span>
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {tick && (
                <CurrentTick name={name} current={current} onChange={on => onCurrent(p.individualId!, on)} noCredit={role === 'facilitator' && code === 'sc'} />
              )}
              {onRemove && canRemove(p) && (
                <RemoveButton label={label} onClick={() => tap(p.individualId!, ask)} />
              )}
            </span>
          </div>
          {ask && onRemove && asking !== null && asking === p.individualId && (
            <RemoveConfirm text={ask} onRemove={() => { setAsking(null); onRemove(p.individualId!); }} onCancel={() => setAsking(null)} />
          )}
          </Fragment>
        );
      })}
      {others.map(line => <div key={line} style={MUTED}>{line}</div>)}
    </div>
  );
}
