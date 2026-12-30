'use client';

// Editing a finished activity, and an activity's dates (#68; cluster-notebook #767). Each sends through `send`, as the
// ending screens do; whether it is offered at all is editActions', from cluster-notebook's changeKinds only.
import { useState } from 'react';
import { cancelAction, type Send } from './CreateFlow';
import { localToday } from './dates';
import { DateField } from './DateField';
import { validateActivityDates } from './finishedEdits';
import FlowScreen from './FlowScreen';
import { ownerBody } from './owner';
import type { OwnerShown } from './types';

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
