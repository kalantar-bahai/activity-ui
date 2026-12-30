'use client';

// Completing an item, suspending, and correcting a completed item (#21, moved from nucleus-assistant's
// components/ActivityFlows.tsx, the same steps and words, for every type). Each sends through `send`, as CreateFlow
// does; whether it is offered at all is allowedActions', from cluster-notebook's flags only.
import { useEffect, useState } from 'react';
import type { ActivityChangeBody } from './changeBody';
import { useActivityUi } from './context';
import { cancelAction, type Send } from './CreateFlow';
import { localToday } from './dates';
import { DateField } from './DateField';
import {
  completeEdited, completionChoices, continuingChoices, defaultNextStart, hiddenCompletionLine, hiddenContinuingLine, itemPeople, nextItemChoices, validateCompletion,
  type CompletionChoice, type EndingActivity, type EndingStudyItem, type ItemPerson, type PersonLook,
} from './ending';
import { endedRemovable, validateActivityDates } from './finishedEdits';
import FlowScreen from './FlowScreen';
import { ownerBody } from './owner';
import { ActivityPersonSearch } from './PersonSearch';
import { RemoveButton } from './RemoveButton';
import { personName, removeLabel } from './roster';
import { FIELD, HEAD, INPUT, LINK, NOTE, ROW } from './styles';
import type { ActivityRole, ActivityTypeCode, OwnerShown, Roster, StudyItem } from './types';
import { facilitatorWords, participantWords } from './words';

const noun = (a: EndingActivity) => (a.activityType === 'cc' ? 'class' : a.activityType === 'jyg' ? 'group' : 'circle');

// Someone added on the "who completed" step: took part but wasn't recorded.
type Added = { id: string; name: string; role: ActivityRole; inSrp: boolean };

// A person as the app draws names (#25): its PersonName, with the not-in-SRP dot and Possible match.
function Name({ name, look }: { name: string; look?: PersonLook }) {
  const { PersonName } = useActivityUi();
  return <PersonName name={name} inSrp={look?.inSrp ?? true} archived={look?.archived} possibleMatch={look?.possibleMatch} />;
}

// The app's guide above "Who completed it" (owner's Q31 2A), when it gives one.
function Guide({ activity, item }: { activity: EndingActivity; item: EndingStudyItem }) {
  const { CompletionGuide } = useActivityUi();
  if (!CompletionGuide || !item.name) return null;
  return <CompletionGuide activityId={activity.id} code={activity.activityType} studyItem={item.name} itemStartDate={item.startDate} />;
}

// "Who completed it", shared by completing an item and correcting a completed one: tick boxes for people with a
// record here, read-only rows for the rest, the people the user can't see, and "+ Add … who wasn't recorded".
function WhoCompleted({ owner, code, item, choices, ticks, setTick, added, setAdded, others, teachers, withTeachers, allowNew }: {
  allowNew: boolean; code: ActivityTypeCode; owner: OwnerShown; item: string; choices: CompletionChoice[]; ticks: Record<string, boolean>; setTick: (key: string, on: boolean) => void;
  added: Added[]; setAdded: (a: Added[]) => void; others: number; teachers: ItemPerson[]; withTeachers: boolean;
}) {
  const [searching, setSearching] = useState<ActivityRole | null>(null);
  const known = new Set([...choices.map(c => c.key), ...added.map(a => a.id)]);
  const kids = added.filter(a => a.role === 'PARTICIPANT');
  const hidden = hiddenCompletionLine(others);
  return (
    <>
      <div style={{ fontSize: 14, color: '#4a5568' }}>
        {withTeachers
          ? <>Everyone who took part during {item}, including those no longer coming. Untick anyone who did not complete it.</>
          : <>Everyone recorded in {item}. Tick those who completed it and untick those who did not.</>}
      </div>
      <div>
        {choices.map(c => (
          <label key={c.key} style={ROW}>
            {c.readOnly
              ? <span aria-hidden style={{ width: 20, textAlign: 'center' }}>✓</span>
              : <input type="checkbox" checked={ticks[c.key] ?? c.done} onChange={e => setTick(c.key, e.target.checked)} style={{ width: 20, height: 20 }} />}
            <span style={{ display: 'flex', flexDirection: 'column' }}>
              <span><Name name={c.name} look={c.look} /></span>
              {c.note && <span style={NOTE}>{c.note}</span>}
            </span>
          </label>
        ))}
        {kids.map(a => (
          <label key={a.id} style={ROW}>
            <input type="checkbox" checked={ticks[a.id] ?? true} onChange={e => setTick(a.id, e.target.checked)} style={{ width: 20, height: 20 }} />
            <span style={{ display: 'flex', flexDirection: 'column' }}><span><Name name={a.name} look={{ inSrp: a.inSrp, archived: false, possibleMatch: false }} /></span><span style={NOTE}>added now</span></span>
          </label>
        ))}
        {hidden && <div style={{ ...NOTE, fontSize: 13, padding: '6px 0' }}>{hidden}</div>}
      </div>
      {searching === 'PARTICIPANT'
        ? <ActivityPersonSearch owner={owner} allowNew={allowNew} onCancel={() => setSearching(null)}
            onPick={p => { if (!known.has(p.id)) setAdded([...added, { id: p.id, name: p.name, role: 'PARTICIPANT', inSrp: p.inSrp }]); setSearching(null); }} />
        : <button type="button" style={LINK} onClick={() => setSearching('PARTICIPANT')}>+ Add {participantWords(code).a} who took part but wasn&apos;t recorded</button>}
      {withTeachers && (
        <div>
          <div style={HEAD}>{facilitatorWords(code).Many} during {item}</div>
          {teachers.map((t, i) => <div key={t.id ?? `srp-${i}`} style={{ ...ROW, minHeight: 32 }}><span><Name name={t.name} look={t.look} /></span></div>)}
          {added.filter(a => a.role === 'FACILITATOR').map(a => (
            <div key={a.id} style={{ ...ROW, minHeight: 32 }}><span><Name name={a.name} look={{ inSrp: a.inSrp, archived: false, possibleMatch: false }} /> (added now)</span></div>
          ))}
          {searching === 'FACILITATOR'
            ? <ActivityPersonSearch owner={owner} allowNew={allowNew} onCancel={() => setSearching(null)}
                onPick={p => { if (!known.has(p.id)) setAdded([...added, { id: p.id, name: p.name, role: 'FACILITATOR', inSrp: p.inSrp }]); setSearching(null); }} />
            : <button type="button" style={LINK} onClick={() => setSearching('FACILITATOR')}>+ Add {facilitatorWords(code).a} who wasn&apos;t recorded</button>}
        </div>
      )}
    </>
  );
}

// One person under Continuing: a tick box, or a read-only row for someone SRP holds only by name (they continue;
// coordinator 2026-12-03).
function ContinuingRow({ k, on, set }: { k: { key: string; name: string; look?: PersonLook }; on: boolean; set: (on: boolean) => void }) {
  if (k.key.startsWith('srp:')) {
    return <div style={ROW}><span aria-hidden style={{ width: 20, textAlign: 'center' }}>✓</span><span><Name name={k.name} look={k.look} /> <span style={NOTE}>(continues; change it in SRP)</span></span></div>;
  }
  return (
    <label style={ROW}>
      <input type="checkbox" checked={on} onChange={e => set(e.target.checked)} style={{ width: 20, height: 20 }} />
      <span><Name name={k.name} look={k.look} /></span>
    </label>
  );
}

// The ending screens' props. onCancel: where Cancel goes, when it isn't onClose (as CreateFlow's, #17).
type FlowProps = { owner: OwnerShown; activity: EndingActivity; send: Send; onClose: () => void; onCancel?: () => void };

// Complete <item> (#259): 1 the date (default today) → 2 who completed it → 3 what comes next (default the item
// after it, starting the next day; who continues), Save, or "The class ends instead". A study circle stops after step
// 2: completing its book ends it. Cancel on every step leaves the flow (#15).
export function CompleteFlow({ owner, activity, send, onClose, onCancel }: FlowProps) {
  const { client } = useActivityUi();
  const item = activity.currentStudyItem!;
  const itemName = item.name ?? 'this';
  const isCircle = activity.activityType === 'sc';
  const steps = isCircle ? 2 : 3;
  const today = localToday(new Date());
  const people = itemPeople(item.participants);
  const choices = completionChoices(people);

  const [step, setStep] = useState(1);
  const [completedOn, setCompletedOn] = useState(today);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState<Added[]>([]);
  const [studyItems, setStudyItems] = useState<StudyItem[] | null>(null);
  const [nextItem, setNextItem] = useState<string | null>(null);
  const [nextStart, setNextStart] = useState<string | null>(null);
  const [continuing, setContinuing] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dirty = completeEdited({ completedOn, today, ticks, added: added.length, nextItem, nextStart, continuing });

  // Asked again only when the page or the type changes, not on every render's new owner object.
  const ownerKey = 'nucleus' in owner ? `n:${owner.nucleus}` : `p:${owner.place}`;
  useEffect(() => {
    if (isCircle) return;
    client.studyItems(owner, activity.activityType)
      .then(setStudyItems, (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- owner is read through ownerKey
  }, [client, ownerKey, activity.activityType, isCircle]);

  const next = nextItemChoices((studyItems ?? []).map(i => ({ id: i.name, name: i.name })), item.name);
  const chosenNext = nextItem ?? next.defaultId;
  const start = nextStart ?? defaultNextStart(completedOn, today);
  const carry = continuingChoices(people);
  const carryTeachers = continuingChoices(itemPeople(item.facilitators));
  // People the user can't see continue (coordinator 2026-12-03, as SRP does); counted from the current roster.
  const hiddenCarry = hiddenContinuingLine(activity.participants.others);

  function body(withNext: boolean): ActivityChangeBody {
    const marks = [
      ...choices.filter(c => !c.readOnly).map(c => ({ individualId: c.key, completed: ticks[c.key] ?? c.done })),
      ...added.filter(a => a.role === 'PARTICIPANT').map(a => ({ individualId: a.id, completed: ticks[a.id] ?? true })),
    ];
    return {
      ...ownerBody(owner), action: 'complete', activityId: activity.id, endDate: completedOn, marks,
      addedBefore: added.map(a => ({ individualId: a.id, role: a.role })),
      next: withNext && chosenNext
        // Teachers and children ticked under Continuing (confirmed with cluster-notebook 2026-12-03: ids of any role;
        // anyone current not listed stops). People the user can't see, and people SRP holds only by name, always continue.
        ? { studyItem: chosenNext, startDate: start, continuing: [...carryTeachers, ...carry].filter(k => continuing[k.key] ?? k.on).map(k => k.key).filter(k => !k.startsWith('srp:')) }
        : null,
    };
  }

  async function save(withNext: boolean) {
    const problem = validateCompletion({ completedOn, today, nextStart: withNext ? start : undefined });
    if (problem) { setError(problem); return; }
    if (withNext && !chosenNext) { setError('Choose what comes next.'); return; }
    setSaving(true);
    const refused = await send(body(withNext));
    setSaving(false);
    if (refused) setError(refused); else onClose();
  }

  const title = `Complete ${itemName}`;
  const back = () => { setError(''); if (step === 1) onClose(); else setStep(step - 1); };
  const cancel = cancelAction(dirty, saving, onCancel ?? onClose);

  if (step === 1) {
    return (
      <FlowScreen title={title} step={{ at: 1, of: steps }} onBack={back} error={error} dirty={dirty} cancel={cancel}
        primary={{ label: 'Next: who completed it', onClick: () => {
          const problem = validateCompletion({ completedOn, today });
          if (problem) setError(problem); else { setError(''); setStep(2); }
        } }}>
        <DateField label={`Date ${itemName} was completed`} value={completedOn} onChange={setCompletedOn} hint="Defaults to today." />
      </FlowScreen>
    );
  }
  if (step === 2) {
    return (
      <FlowScreen title={title} step={{ at: 2, of: steps }} onBack={back} error={error} dirty={dirty} cancel={cancel}
        primary={isCircle
          ? { label: saving ? 'Saving…' : `Save: ${itemName} completed, the circle ends`, onClick: () => void save(false), disabled: saving }
          : { label: 'Next: what happens now', onClick: () => { setError(''); setStep(3); } }}>
        <Guide activity={activity} item={item} />
        <WhoCompleted owner={owner} code={activity.activityType} item={itemName} choices={choices} ticks={ticks} setTick={(k, on) => setTicks({ ...ticks, [k]: on })}
          added={added} setAdded={setAdded} others={item.participants.others}
          teachers={itemPeople(item.facilitators)} withTeachers allowNew={activity.canAddPeopleNotInSrp} />
      </FlowScreen>
    );
  }
  return (
    <FlowScreen title={title} step={{ at: 3, of: steps }} onBack={back} error={error} dirty={dirty} cancel={cancel}
      primary={{ label: saving ? 'Saving…' : 'Save', onClick: () => void save(true), disabled: saving || !studyItems }}
      secondary={{ label: `The ${noun(activity)} ends instead`, onClick: () => void save(false), disabled: saving }}>
      <label style={FIELD}>
        Next, studying
        <select value={chosenNext ?? ''} onChange={e => setNextItem(e.target.value)} style={INPUT} disabled={!studyItems}>
          {!studyItems && <option value="">Loading…</option>}
          {next.options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>
      <DateField label="Starting" value={start} onChange={setNextStart} />
      <div>
        <div style={HEAD}>Continuing</div>
        <div style={{ ...NOTE, fontSize: 13, fontWeight: 600, margin: '8px 0 0' }}>{facilitatorWords(activity.activityType).Many}</div>
        {carryTeachers.length === 0 && <div style={NOTE}>No {facilitatorWords(activity.activityType).one} is current.</div>}
        {carryTeachers.map(k => <ContinuingRow key={k.key} k={k} on={continuing[k.key] ?? k.on} set={on => setContinuing({ ...continuing, [k.key]: on })} />)}
        <div style={{ ...NOTE, fontSize: 13, fontWeight: 600, margin: '8px 0 0' }}>{participantWords(activity.activityType).Many}</div>
        {carry.length === 0 && !hiddenCarry && <div style={NOTE}>No one is current.</div>}
        {carry.map(k => <ContinuingRow key={k.key} k={k} on={continuing[k.key] ?? k.on} set={on => setContinuing({ ...continuing, [k.key]: on })} />)}
        {hiddenCarry && <div style={{ ...NOTE, fontSize: 13, padding: '6px 0' }}>{hiddenCarry}</div>}
      </div>
    </FlowScreen>
  );
}

// Suspend (#259): what it does, the date, and a red button. It adds #suspended, ends the current item without marking anyone completed (people
// SRP lists without a record here keep SRP's default, completed; cluster-notebook 2026-12-03) and ends the activity.
export function SuspendFlow({ owner, activity, send, onClose, onCancel }: FlowProps) {
  const today = localToday(new Date());
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const what = noun(activity);
  const itemName = activity.currentStudyItem?.name;
  async function save() {
    const problem = validateCompletion({ completedOn: date, today });
    if (problem) { setError(problem); return; }
    setSaving(true);
    const refused = await send({ ...ownerBody(owner), action: 'suspend', activityId: activity.id, endDate: date });
    setSaving(false);
    if (refused) setError(refused); else onClose();
  }
  const dirty = date !== today;
  return (
    <FlowScreen title={`Suspend ${what}`} onBack={onClose} error={error} dirty={dirty} cancel={cancelAction(dirty, saving, onCancel ?? onClose)}
      primary={{ label: saving ? 'Saving…' : `Suspend ${what}`, onClick: () => void save(), disabled: saving, danger: true }}>
      <div style={{ fontSize: 14, color: '#2d3748', lineHeight: 1.6 }}>
        <strong>Suspending this {what} will:</strong>
        <div>• add #suspended to its comments</div>
        {itemName && <div>• end {itemName} without marking anyone as completed ({participantWords(activity.activityType).many} SRP holds only by name keep SRP&apos;s mark)</div>}
        <div>• mark the {what} completed</div>
      </div>
      <DateField label="Date" value={date} onChange={setDate} />
    </FlowScreen>
  );
}

// What Correct sends for a completed item, in this order (#68): facilitators taken off, those put on, the marks, then
// its dates last, since cluster-notebook changes an item's dates only once everyone on it is marked completed
// (ITEM_NOT_ALL_COMPLETED). The item is named by its start as it stands. Unchanged dates send nothing.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type Correction = DistributiveOmit<Extract<ActivityChangeBody, { action: 'correct' | 'itemDates' | 'itemFacilitatorAdd' | 'itemFacilitatorRemove' }>, 'nucleus' | 'place' | 'locality'>;
export function itemCorrections(activityId: string, item: { name: string | null; startDate: string | null; endDate?: string | null },
  c: { marks: { id: string; completed: boolean }[]; removed: string[]; added: string[]; start: string; end: string }): Correction[] {
  const studyItem = item.name!, itemStart = item.startDate;
  const datesChanged = c.start !== (item.startDate ?? '') || c.end !== (item.endDate ?? '');
  return [
    ...c.removed.map(individualId => ({ action: 'itemFacilitatorRemove' as const, activityId, studyItem, itemStart, individualId })),
    ...c.added.map(individualId => ({ action: 'itemFacilitatorAdd' as const, activityId, studyItem, itemStart, individualId, coFacilitator: false })),
    ...c.marks.map(m => ({ action: 'correct' as const, activityId, studyItem, itemStartDate: item.startDate!, individualId: m.id, completed: m.completed })),
    ...(datesChanged ? [{ action: 'itemDates' as const, activityId, studyItem, itemStart, startDate: c.start, endDate: c.end }] : []),
  ];
}

// A completed item's facilitators on Correct (#68): a "−" for each who may be taken off (endedRemovable), those
// added now, and "+ Add" (people in SRP only).
function ItemFacilitators({ owner, code, people, removed, setRemoved, added, setAdded }: {
  owner: OwnerShown; code: ActivityTypeCode; people: Roster; removed: string[]; setRemoved: (r: string[]) => void;
  added: { id: string; name: string }[]; setAdded: (a: { id: string; name: string }[]) => void;
}) {
  const [searching, setSearching] = useState(false);
  const words = facilitatorWords(code);
  const known = new Set([...people.people.map(p => p.individualId), ...added.map(a => a.id)]);
  return (
    <div>
      <div style={HEAD}>{words.Many}</div>
      {people.people.filter(p => !p.individualId || !removed.includes(p.individualId)).map((p, i) => {
        const name = personName(p) || 'Someone';
        return (
          <div key={p.individualId ?? `srp-${i}`} style={{ ...ROW, justifyContent: 'space-between' }}>
            <span><Name name={name} look={{ inSrp: p.inSrp ?? true, archived: Boolean(p.archivedAt), possibleMatch: Boolean(p.possibleMatch) }} /></span>
            {endedRemovable(p) && <RemoveButton label={removeLabel(name, 'facilitator', code)} onClick={() => setRemoved([...removed, p.individualId!])} />}
          </div>
        );
      })}
      {added.map(a => (
        <div key={a.id} style={{ ...ROW, justifyContent: 'space-between' }}>
          <span><Name name={a.name} /> <span style={NOTE}>added now</span></span>
          <RemoveButton label={removeLabel(a.name, 'facilitator', code)} onClick={() => setAdded(added.filter(x => x.id !== a.id))} />
        </div>
      ))}
      {searching
        ? <ActivityPersonSearch owner={owner} allowNew={false} onCancel={() => setSearching(false)}
            onPick={p => { if (!known.has(p.id)) setAdded([...added, { id: p.id, name: p.name }]); setSearching(false); }} />
        : <button type="button" style={LINK} onClick={() => setSearching(true)}>+ Add {words.a}</button>}
    </div>
  );
}

// Correct a completed item's marks (#259; coordinator 2026-12-03: "never assume the data is up to date"): the same
// "who completed" screen, for participants only. Every type: a class's or group's grade or text, and a study circle's
// finished book (#62, owner Q31). Offered when cluster-notebook gives CORRECT (allowedActions); it checks no roles. Each changed mark, and each child added, is one change to SRP.
// Confirmed with cluster-notebook 2026-12-03: a mark for someone not on the item adds them; `current` means nothing
// on a completed item.
// #68: `edits` says which parts cluster-notebook gives (CORRECT, ITEM_DATES, ITEM_FACILITATOR); by default, the marks only.
// A circle's book has no dates of its own (CIRCLE_BOOK_DATES).
export function CorrectFlow({ owner, activity, itemIndex, send, onClose, onCancel, edits = { correct: true } }: FlowProps & {
  itemIndex: number; edits?: { correct?: boolean; itemDates?: boolean; itemFacilitator?: boolean };
}) {
  const item = activity.completedStudyItems[itemIndex];
  const withDates = Boolean(edits.itemDates) && activity.activityType !== 'sc';
  const [start, setStart] = useState(item.startDate ?? '');
  const [end, setEnd] = useState(item.endDate ?? '');
  const [removed, setRemoved] = useState<string[]>([]);
  const [teachersAdded, setTeachersAdded] = useState<{ id: string; name: string }[]>([]);
  const itemName = item.name ?? 'this';
  const choices = completionChoices(itemPeople(item.participants).map(p => ({ ...p, current: true })))
    .map((c, i) => (c.readOnly ? c : { ...c, done: item.participants.people[i].completed ?? true }));
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState<Added[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    const marks = [
      ...choices.filter(c => !c.readOnly && ticks[c.key] !== undefined && ticks[c.key] !== c.done).map(c => ({ id: c.key, completed: ticks[c.key] })),
      ...added.map(a => ({ id: a.id, completed: ticks[a.id] ?? true })),
    ];
    const changes = itemCorrections(activity.id, item, {
      marks, removed, added: teachersAdded.map(t => t.id), start: withDates ? start : item.startDate ?? '', end: withDates ? end : item.endDate ?? '',
    });
    if (changes.length === 0) { onClose(); return; }
    if (changes.some(c => c.action === 'itemDates')) {
      const problem = validateActivityDates({ start, end, today: localToday(new Date()), ended: true });
      if (problem) { setError(problem); return; }
    }
    setSaving(true);
    for (const c of changes) {
      const refused = await send({ ...ownerBody(owner), ...c } as ActivityChangeBody);
      if (refused) { setSaving(false); setError(refused); return; }
    }
    setSaving(false);
    onClose();
  }
  const dirty = Object.keys(ticks).length > 0 || added.length > 0 || removed.length > 0 || teachersAdded.length > 0
    || (withDates && (start !== (item.startDate ?? '') || end !== (item.endDate ?? '')));
  return (
    <FlowScreen title={`Correct ${itemName}`} onBack={onClose} error={error} dirty={dirty} cancel={cancelAction(dirty, saving, onCancel ?? onClose)}
      primary={{ label: saving ? 'Saving…' : 'Save', onClick: () => void save(), disabled: saving }}>
      {withDates && <><DateField label="Start" value={start} onChange={setStart} /><DateField label="End" value={end} onChange={setEnd} /></>}
      {edits.itemFacilitator && (
        <ItemFacilitators owner={owner} code={activity.activityType} people={item.facilitators} removed={removed} setRemoved={setRemoved}
          added={teachersAdded} setAdded={setTeachersAdded} />
      )}
      {edits.correct && (
        <>
          <Guide activity={activity} item={item} />
          <WhoCompleted owner={owner} code={activity.activityType} item={itemName} choices={choices} ticks={ticks} setTick={(k, on) => setTicks({ ...ticks, [k]: on })}
            added={added} setAdded={a => setAdded(a.filter(x => x.role === 'PARTICIPANT'))} others={item.participants.others}
            teachers={[]} withTeachers={false} allowNew={activity.canAddPeopleNotInSrp} />
        </>
      )}
    </FlowScreen>
  );
}
