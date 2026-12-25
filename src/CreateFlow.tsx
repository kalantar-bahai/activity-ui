'use client';

import { useEffect, useState } from 'react';
import type { ActivityChangeBody } from './changeBody';
import { useActivityUi } from './context';
import { formatDate, localToday } from './dates';
import { DateField } from './DateField';
import FlowScreen, { leaveGuard } from './FlowScreen';
import { ActivityPersonSearch } from './PersonSearch';
import { areaChoiceBody, ownerBody, ownerName } from './owner';
import { FindPicker } from './FindPicker';
import { FIELD, HEAD, NOTE, ROW } from './styles';
import type { ActivityTypeCode, OwnerShown, StudyItem } from './types';
import { facilitatorWords } from './words';

// The pickers' labels, as the step's other fields (FIELD).
const PICK_LABEL: React.CSSProperties = { fontSize: FIELD.fontSize, color: FIELD.color };

// Sends one change; resolves to SRP's or cluster-notebook's refusal to show, or null once it is accepted.
export type Send = (body: ActivityChangeBody) => Promise<string | null>;

// Someone picked for a new activity: what the app's PersonName needs to draw them, so its not-in-SRP dot shows (#11).
type Picked = { id: string; name: string; inSrp: boolean; archived?: boolean; possibleMatch?: boolean };

// People picked for a new activity: a list with "−", and the cluster search.
export function PickPeople({ owner, people, setPeople, what, allowNew }: { allowNew: boolean; owner: OwnerShown; people: Picked[]; setPeople: (p: Picked[]) => void; what: string }) {
  const { PersonName } = useActivityUi();
  return (
    <>
      {people.length === 0 && <div style={NOTE}>No {what} yet.</div>}
      {people.map(p => (
        <div key={p.id} style={{ ...ROW, justifyContent: 'space-between' }}>
          <span><PersonName name={p.name} inSrp={p.inSrp} archived={p.archived} possibleMatch={p.possibleMatch} /></span>
          <button type="button" aria-label={`Remove ${p.name}`} onClick={() => setPeople(people.filter(x => x.id !== p.id))}
            style={{ width: 36, height: 36, borderRadius: 18, border: '1px solid #cbd5e0', background: 'white', fontSize: 20, cursor: 'pointer' }}>−</button>
        </div>
      ))}
      <ActivityPersonSearch owner={owner} allowNew={allowNew}
        onPick={p => { if (!people.some(x => x.id === p.id)) setPeople([...people, p]); }} />
    </>
  );
}

// Cancel, on every step (#15, owner 2026-12-25): an easy way out of the whole flow, where ← Back goes one step at a
// time. Like Back, it asks "Discard your changes?" first once something was entered; off while saving.
export function cancelAction(dirty: boolean, saving: boolean, onClose: () => void, ask?: (q: string) => boolean) {
  return { label: 'Cancel', disabled: saving, onClick: () => { if (!leaveGuard(dirty, ask)()) onClose(); } };
}

// "+ New <type>" (nucleus-assistant #259): 1 where and when, and what it studies → 2 tutors, teachers or animators → 3 participants
// → 4 review, Save. It is created at the page's nucleus, or at a locality in no nucleus (#538): a cluster's page asks
// which of its localities first. cluster-notebook sends it to SRP and it appears once SRP confirms it.
// area (#550): an Area's page. Where it goes: one of the nuclei it includes; else, on a locality Area, its locality
// (localityName); on a cluster Area one of its cluster's localities must be chosen.
export type AreaPlaces = { nuclei: string[]; localityName: string | null; localities: { id: string; name: string }[] | null };
// onCancel (#17): where Cancel goes, when an app shows its own screen before the flow and step 1's Back returns there
// (tutor-tracker's Where list). Left out, Cancel leaves by onClose, as Back does.
export function CreateFlow({ owner, code, singular, send, onClose, onCancel, allowNew, localities, area }: {
  owner: OwnerShown; code: ActivityTypeCode; singular: string; send: Send; onClose: () => void; onCancel?: () => void; allowNew: boolean;
  localities?: { id: string; name: string }[]; area?: AreaPlaces;
}) {
  const [areaChoice, setAreaChoice] = useState('');
  const clusterArea = Boolean(area?.localities);
  const areaBody = area && 'nucleus' in owner ? areaChoiceBody(areaChoice, owner, clusterArea) : null;
  const [step, setStep] = useState(1);
  const [localityId, setLocalityId] = useState(localities?.length === 1 ? localities[0].id : '');
  const locality = localities?.find(l => l.id === localityId);
  const areaWhere = areaBody && ('nucleus' in areaBody ? (areaChoice ? areaBody.nucleus : area?.localityName) : area?.localities?.find(l => l.id === areaBody.place)?.name);
  const where = locality?.name ?? areaWhere ?? ownerName(owner);
  const [start, setStart] = useState(localToday(new Date()));
  const [studyItems, setStudyItems] = useState<StudyItem[] | null>(null);
  // null: not touched, so the first book; '' once ✕ clears it.
  const [studyItem, setStudyItem] = useState<string | null>(null);
  const [teachers, setTeachers] = useState<Picked[]>([]);
  const [participants, setParticipants] = useState<Picked[]>([]);
  const [startedOn] = useState(start);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const { client } = useActivityUi();
  // Asked again only when the page or the type changes, not on every render's new owner object.
  const ownerKey = 'nucleus' in owner ? `n:${owner.nucleus}` : `p:${owner.place}`;
  useEffect(() => {
    client.studyItems(owner, code)
      .then(setStudyItems, (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- owner is read through ownerKey
  }, [client, ownerKey, code]);
  const chosen = studyItem ?? studyItems?.[0]?.name ?? '';
  const studies = code === 'cc' ? 'Grade' : code === 'jyg' ? 'Text' : 'Book';
  const title = `New ${singular.toLowerCase()}`;
  const back = () => { setError(''); if (step === 1) onClose(); else setStep(step - 1); };

  async function save() {
    setSaving(true);
    const refused = await send({ ...(areaBody ?? ownerBody(owner)), ...(locality ? { locality: locality.id } : {}), action: 'create', activityType: code, startDate: start, studyItem: chosen, facilitators: teachers.map(t => t.id), participants: participants.map(p => p.id) });
    setSaving(false);
    if (refused) setError(refused); else onClose();
  }

  const nextStep = () => {
    if (step === 1 && localities && !locality) { setError('Choose the locality.'); return; }
    if (step === 1 && area && !areaBody) { setError('Choose one of its nuclei or a locality.'); return; }
    if (step === 1 && !start) { setError('Enter the start date.'); return; }
    if (step === 1 && !chosen) { setError(`Choose a ${studies.toLowerCase()}.`); return; }
    setError('');
    setStep(step + 1);
  };
  const words = facilitatorWords(code);
  const labels = [`Next: ${words.many}`, 'Next: participants', 'Next: review'];
  const primary = step < 4
    ? { label: labels[step - 1], onClick: nextStep }
    : { label: saving ? 'Saving…' : 'Save', onClick: () => void save(), disabled: saving };
  const dirty = step > 1 || start !== startedOn || (localities?.length !== 1 && localityId !== '') || areaChoice !== '' || studyItem !== null || teachers.length > 0 || participants.length > 0;
  return (
    <FlowScreen title={title} step={{ at: step, of: 4 }} onBack={back} error={error} primary={primary}
      secondary={cancelAction(dirty, saving, onCancel ?? onClose)} dirty={dirty}>
      {step === 1 && (
        <>
          {area ? (
            <FindPicker id="new-activity-where" label="Where" labelStyle={PICK_LABEL} value={areaChoice} onChange={setAreaChoice} groups={[
              ...(area.localityName ? [{ options: [{ value: '', label: area.localityName }] }] : []),
              { label: 'Nuclei', options: area.nuclei.map(n => ({ value: `nucleus:${n}`, label: n })) },
              ...(area.localities ? [{ label: 'Localities', options: area.localities.map(l => ({ value: `locality:${l.id}`, label: l.name })) }] : []),
            ]} />
          ) : localities && localities.length > 1 ? (
            <FindPicker id="new-activity-locality" label="Locality" labelStyle={PICK_LABEL} value={localityId} onChange={setLocalityId}
              groups={[{ options: localities.map(l => ({ value: l.id, label: l.name })) }]} />
          ) : <div style={{ fontSize: 15, color: '#2d3748' }}>{singular} at <strong>{where}</strong></div>}
          <DateField label="Start date" value={start} onChange={setStart} />
          <FindPicker id="new-activity-study" label={studies} labelStyle={PICK_LABEL} value={chosen} onChange={setStudyItem} loading={!studyItems}
            groups={[{ options: (studyItems ?? []).map(i => ({ value: i.name, label: i.title && i.title !== i.name ? `${i.name} · ${i.title}` : i.name })) }]} />
        </>
      )}
      {step === 2 && <><div style={HEAD}>{words.Many}</div><PickPeople owner={owner} people={teachers} setPeople={setTeachers} what={words.many} allowNew={allowNew} /></>}
      {step === 3 && <><div style={HEAD}>Participants</div><PickPeople owner={owner} people={participants} setPeople={setParticipants} what="participants" allowNew={allowNew} /></>}
      {step === 4 && (
        <div style={{ fontSize: 15, color: '#2d3748', lineHeight: 1.7 }}>
          <strong>{chosen}</strong>
          <div>{where} · starts {formatDate(start)}</div>
          <div>{words.Many}: {teachers.map(t => t.name).join(', ') || 'none yet'}</div>
          <div>Participants: {participants.map(p => p.name).join(', ') || 'none yet'}</div>
        </div>
      )}
    </FlowScreen>
  );
}

