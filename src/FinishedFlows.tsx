'use client';

// Editing a finished activity, and an activity's dates (#68; cluster-notebook #767). Each sends through `send`, as the
// ending screens do; whether it is offered at all is editActions', from cluster-notebook's changeKinds only.
import { useState } from 'react';
import type { EndedItem } from './changeBody';
import { cancelAction, type Send } from './CreateFlow';
import { formatDate, localToday } from './dates';
import { DateField } from './DateField';
import { ACTIVITY_EDIT_REFUSALS, validateActivityDates } from './finishedEdits';
import FlowScreen from './FlowScreen';
import { ownerBody } from './owner';
import { ActivityPersonSearch } from './PersonSearch';
import { ROW } from './styles';
import type { ActivityRole, ActivityTypeCode, OwnerShown } from './types';
import { facilitatorWords, participantWords } from './words';

// What the dates screen reads of an activity.
export type DatedActivity = { id: string; completed: boolean; startDate: string | null; endDate: string | null };

// The dates to send: only those changed (cluster-notebook takes null as unchanged), or null when none did. An open
// activity has no end to send.
export function datesChange(a: DatedActivity, start: string, end: string): { startDate: string | null; endDate: string | null } | null {
  const startDate = start !== (a.startDate ?? '') ? start : null;
  const endDate = a.completed && end !== (a.endDate ?? '') ? end : null;
  return startDate === null && endDate === null ? null : { startDate, endDate };
}

// "Dates": Start, and End on a finished activity; Save sends what changed.
export function ActivityDatesFlow({ owner, activity, send, onClose, onCancel }: {
  owner: OwnerShown; activity: DatedActivity; send: Send; onClose: () => void; onCancel?: () => void;
}) {
  const [start, setStart] = useState(activity.startDate ?? '');
  const [end, setEnd] = useState(activity.endDate ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const change = datesChange(activity, start, end);

  async function save() {
    if (!change) { onClose(); return; }
    const problem = validateActivityDates({ start, end, today: localToday(new Date()), ended: activity.completed });
    if (problem) { setError(problem); return; }
    setSaving(true);
    const refused = await send({ ...ownerBody(owner), action: 'dates', activityId: activity.id, ...change });
    setSaving(false);
    if (refused) setError(refused); else onClose();
  }
  const dirty = change !== null;
  return (
    <FlowScreen title="Dates" onBack={onClose} error={error} dirty={dirty} cancel={cancelAction(dirty, saving, onCancel ?? onClose)}
      primary={{ label: saving ? 'Saving…' : 'Save', onClick: () => void save(), disabled: saving }}>
      <DateField label="Start" value={start} onChange={setStart} />
      {activity.completed && <DateField label="End" value={end} onChange={setEnd} />}
    </FlowScreen>
  );
}

// What adding someone to a finished activity reads of it: its completed items, and who is on it already.
export type EndedAddActivity = {
  id: string; activityType: ActivityTypeCode; title: string; currentIds: string[];
  completedStudyItems: { name: string | null; startDate: string | null }[];
};

const repeated = (items: EndedAddActivity['completedStudyItems'], name: string | null) => items.filter(i => i.name === name).length > 1;

// The completed grades or texts to tick, by index; a repeated one says when it started.
export function endedItemChoices(items: EndedAddActivity['completedStudyItems']): { key: number; label: string }[] {
  return items.map((i, key) => ({
    key, label: repeated(items, i.name) && i.startDate ? `${i.name ?? 'Unnamed'} (${formatDate(i.startDate)})` : i.name ?? 'Unnamed',
  }));
}

// What the add sends besides who (#68, cn #767). A class or group: the items ticked (unticked = false in `ticks`),
// none listed when all are (cn puts them on every completed item), each by its start only where its name repeats; null
// when none are ticked. A circle: a participant's Completed mark; a tutor goes on the book.
export function endedAddChange(a: EndedAddActivity, role: ActivityRole, ticks: Record<number, boolean>, completed: boolean):
  { coFacilitator: boolean; items: EndedItem[] | null; completed: boolean | null } | null {
  if (a.activityType === 'sc') return { coFacilitator: false, items: null, completed: role === 'PARTICIPANT' ? completed : null };
  const items = a.completedStudyItems.flatMap((i, at) => (ticks[at] === false || !i.name ? [] : [{
    studyItem: i.name, itemStart: repeated(a.completedStudyItems, i.name) ? i.startDate : null, completed: true,
  }]));
  if (items.length === 0) return null;
  return { coFacilitator: false, items: items.length === a.completedStudyItems.length ? null : items, completed: null };
}

// "+ Add" on a finished activity: the search (people in SRP only), then, on a class or group, the completed grades or
// texts they took part in (all ticked), or, on a circle, a participant's Completed mark (ticked). Ticked means they
// took part and completed it; Correct changes that afterwards. picked: someone already chosen (tests).
export function EndedAddFlow({ owner, activity, role, send, onClose, picked: first = null }: {
  owner: OwnerShown; activity: EndedAddActivity; role: ActivityRole; send: Send; onClose: () => void;
  picked?: { id: string; name: string; inSrp: boolean } | null;
}) {
  const [picked, setPicked] = useState(first);
  const [ticks, setTicks] = useState<Record<number, boolean>>({});
  const [completed, setCompleted] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const code = activity.activityType;
  const who = role === 'FACILITATOR' ? facilitatorWords(code).a : participantWords(code).a;
  const notInSrp = picked !== null && !picked.inSrp;

  function pick(p: { id: string; name: string; inSrp: boolean }) {
    if (activity.currentIds.includes(p.id)) { setError(`${p.name} is already ${who}.`); return; }
    setError('');
    setPicked(p);
  }
  async function save() {
    if (!picked) return;
    const change = endedAddChange(activity, role, ticks, completed);
    if (!change) { setError('Tick at least one.'); return; }
    setSaving(true);
    const refused = await send({ ...ownerBody(owner), action: 'endedAdd', activityId: activity.id, individualId: picked.id, role, ...change });
    setSaving(false);
    if (refused) setError(refused); else onClose();
  }

  if (!picked) {
    return (
      <FlowScreen title={`Add ${who}`} onBack={onClose} error={error}>
        <div style={{ fontSize: 14, color: '#4a5568' }}>{activity.title}</div>
        <ActivityPersonSearch owner={owner} allowNew={false} onPick={pick} />
      </FlowScreen>
    );
  }
  return (
    <FlowScreen title={`Add ${who}`} onBack={() => setPicked(null)} error={notInSrp ? ACTIVITY_EDIT_REFUSALS.PERSON_NOT_IN_SRP : error}
      cancel={cancelAction(false, saving, onClose)}
      primary={notInSrp ? undefined : { label: saving ? 'Saving…' : 'Add', onClick: () => void save(), disabled: saving }}>
      <div style={{ fontSize: 15, color: '#2d3748' }}>{picked.name}</div>
      {!notInSrp && code !== 'sc' && endedItemChoices(activity.completedStudyItems).map(c => (
        <label key={c.key} style={ROW}>
          <input type="checkbox" checked={ticks[c.key] !== false} onChange={e => setTicks({ ...ticks, [c.key]: e.target.checked })} style={{ width: 20, height: 20 }} />
          {c.label}
        </label>
      ))}
      {!notInSrp && code === 'sc' && role === 'PARTICIPANT' && (
        <label style={ROW}>
          <input type="checkbox" checked={completed} onChange={e => setCompleted(e.target.checked)} style={{ width: 20, height: 20 }} />Completed
        </label>
      )}
    </FlowScreen>
  );
}
