'use client';

import type { CSSProperties } from 'react';
import { useActivityUi } from './context';
import { othersLines, personName, removeLabel } from './roster';
import type { ActivityTypeCode, Roster } from './types';

const MUTED: CSSProperties = { fontSize: 13, color: '#718096' };
const ROUND: CSSProperties = {
  width: 36, height: 36, minWidth: 36, borderRadius: 18, border: '1px solid #cbd5e0', background: 'white', color: '#4a5568', fontSize: 20, lineHeight: '20px', cursor: 'pointer',
};

// Who may be taken off: cluster-notebook's canRemove (cn #626), for someone with a record here. Confirmed with
// cluster-notebook 2026-12-24: true wherever the caller may remove that person now (an editor: everyone on an open
// activity; a tutor of an open circle: everyone on it); false on a completed activity and on the study items' rosters.
export function removable(p: Roster['people'][number]): boolean {
  return p.canRemove === true && Boolean(p.individualId);
}

// Named people, one per line (✓ completed, ✗ not, when `marks`), then who else there is. With `onRemove`, a round
// "−" beside each person cluster-notebook says the caller may take off.
export function RosterPeople({ roster, marks = false, onRemove, role = 'participant', code }: {
  roster: Roster; marks?: boolean; onRemove?: (id: string) => void; role?: 'facilitator' | 'participant'; code?: ActivityTypeCode;
}) {
  const { PersonName } = useActivityUi();
  const others = othersLines(roster);
  if (roster.people.length === 0 && others.length === 0) return <div style={MUTED}>No one recorded.</div>;
  return (
    <div style={{ fontSize: 14, color: '#2d3748', lineHeight: 1.6 }}>
      {roster.people.map((p, i) => {
        const name = personName(p) || 'Someone';
        const mark = marks && p.completed !== null ? (p.completed ? ' ✓' : ' ✗') : '';
        const label = removeLabel(name, role, code);
        return (
          <div key={p.individualId ?? `srp-${i}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: onRemove ? 44 : undefined }}>
            <span><PersonName name={name} inSrp={p.inSrp ?? true} archived={Boolean(p.archivedAt)} possibleMatch={Boolean(p.possibleMatch)} />{mark}</span>
            {onRemove && removable(p) && (
              <button type="button" style={ROUND} aria-label={label} title={label} onClick={() => onRemove(p.individualId!)}>−</button>
            )}
          </div>
        );
      })}
      {others.map(line => <div key={line} style={MUTED}>{line}</div>)}
    </div>
  );
}
