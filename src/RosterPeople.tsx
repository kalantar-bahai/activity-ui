'use client';

import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { useActivityUi } from './context';
import { othersLines, personName, removeLabel } from './roster';
import { BinButton, RemoveButton, RemoveConfirm } from './RemoveButton';
import { binLabel } from './words';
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

// #77 (owner 2026-12-30), one roster for every activity: each row's checkbox ("Current" open, "Completed" finished)
// and bin (delete someone added by mistake). Which rows get them, and what each sends, is the app's, from
// cluster-notebook's changeKinds (rosterControls); a control the caller may not use is hidden. Someone unticked stays
// listed, greyed. confirm(p): the line asked before onDelete, undefined to delete at once (a waiting add, cancelled).
// show (#81): draw the box, disabled, where it can't be changed, so the state is still seen; without it, a box shows
// only where can.
export type RosterCheck = {
  label: 'Current' | 'Completed'; checked: (p: RosterPerson) => boolean; can: (p: RosterPerson) => boolean; show?: (p: RosterPerson) => boolean;
  onChange: (id: string, on: boolean) => void;
};
// #79: what an app adds to those rows. name wraps the drawn name (a link to the person, a line under it); aside is drawn
// left of the checkbox (a progress count). With either, the name side may shrink and wrap and the controls never do, so
// a wrapped name never runs under the checkbox or bin. With neither, the rows are as before.
export type RosterRow = { name?: (p: RosterPerson, name: ReactNode) => ReactNode; aside?: (p: RosterPerson) => ReactNode };
export type RosterBin = { can: (p: RosterPerson) => boolean; confirm: (p: RosterPerson) => string | undefined; onDelete: (id: string) => void };

const BOX: CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, minHeight: 44, fontSize: 13, color: '#4a5568' };

// Named people, one per line (✓ completed, ✗ not, when `marks`), then who else there is. With `onRemove`, a round
// "−" beside each person cluster-notebook says the caller may take off; `canRemove` overrides that test where the app
// knows better (a finished activity's roster, #68), and `confirmRemove` asks once, in that line, before onRemove (per
// person when a function, undefined for none: a waiting add is cancelled at once, #75). With
// `onCurrent`, a "Current" tick where canMarkCurrent (#68). With `check` and `bin` (#77), the new rows instead; marks,
// onRemove, canRemove, confirmRemove, onCurrent and CurrentTick are kept only until nucleus-assistant and tutor-tracker
// have moved to them, then removed.
export function RosterPeople({ roster, marks = false, onRemove, canRemove = removable, confirmRemove, onCurrent, role = 'participant', code, check, bin, row }: {
  roster: Roster; marks?: boolean; check?: RosterCheck; bin?: RosterBin; row?: RosterRow; onRemove?: (id: string) => void; canRemove?: (p: RosterPerson) => boolean; confirmRemove?: string | ((p: RosterPerson) => string | undefined);
  onCurrent?: (id: string, current: boolean) => void; role?: 'facilitator' | 'participant'; code?: ActivityTypeCode;
}) {
  const { PersonName } = useActivityUi();
  const others = othersLines(roster);
  const [asking, setAsking] = useState<string | null>(null);
  const slots = Boolean(row?.name || row?.aside);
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
        if (check || bin) {
          const id = p.individualId;
          const on = check ? check.checked(p) : true;
          const changeable = Boolean(check && id && check.can(p));
          const box = check && (changeable || check.show?.(p));
          const binned = bin && id && bin.can(p);
          const binAsk = binned ? bin.confirm(p) : undefined;
          const drawnName = <PersonName name={name} inSrp={p.inSrp ?? true} archived={Boolean(p.archivedAt)} possibleMatch={Boolean(p.possibleMatch)} />;
          return (
            <Fragment key={id ?? `srp-${i}`}>
            <div data-unticked={on ? undefined : 'true'} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: box || binned ? 44 : undefined }}>
              <span style={{ opacity: on ? 1 : 0.55, ...(slots ? { minWidth: 0, overflowWrap: 'anywhere' } : {}) }}>
                {row?.name ? row.name(p, drawnName) : drawnName}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, ...(slots ? { flexShrink: 0 } : {}) }}>
                {row?.aside?.(p)}
                {box && (
                  <label style={BOX}>
                    <input type="checkbox" aria-label={`${name} ${check.label.toLowerCase()}`} checked={on} disabled={!changeable}
                      onChange={e => { if (changeable && id) check.onChange(id, e.target.checked); }} style={{ width: 20, height: 20 }} />{check.label}
                  </label>
                )}
                {binned && <BinButton label={binLabel(name)} onClick={() => (binAsk ? setAsking(id) : bin.onDelete(id))} />}
              </span>
            </div>
            {binned && binAsk && asking === id && (
              <RemoveConfirm text={binAsk} verb="Delete" onRemove={() => { setAsking(null); bin.onDelete(id); }} onCancel={() => setAsking(null)} />
            )}
            </Fragment>
          );
        }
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
