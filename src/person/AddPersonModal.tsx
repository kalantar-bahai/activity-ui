'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useActivityUi } from '../context';
import { createSearchSchedule } from '../searchSchedule';
import type { FoundPerson, OwnerShown } from '../types';
import { findMatches } from './matches';
import { searchNote } from '../searchNote';
import type { Match, PersonDetails } from './types';
import Modal from './Modal';
import { formBtn } from './shared';
import { splitStartName } from './addPerson';
import { PersonDetailsEditor } from './PersonDetailsEditor';
import { askHowKnown, once } from './howKnown';

// Add person (coordinator 2026-12-12): one form for making someone, with full entry. It is Edit details itself
// (PersonDetailsEditor's create), so the fields, their order and their parts are the same; only First name is needed,
// and Neighborhood may stay empty. One Save makes them, all or nothing. While the name is typed, people it may already
// be show under it; tapping one opens them instead (onExisting). A Cluster choice only when the user may add in several.
// startName / startNucleus: what the place it's opened from already knows (Home: nothing).
export function matchQuery(name: { firstName: string; familyName: string }): string {
  const q = [name.firstName.trim(), name.familyName.trim()].filter(Boolean).join(' ');
  return q.length >= 2 ? q : '';
}

// An "Already here?" row as the app draws a person: where they are is their place.
const foundPerson = (m: Match): FoundPerson => ({ id: m.id, name: m.name, place: m.where, homeNucleus: m.nucleus ?? null, inSrp: m.inSrp });

export function MatchList({ people, onPick }: { people: Match[]; onPick: (m: Match) => void }) {
  const { PersonLine } = useActivityUi();
  if (people.length === 0) return null;
  return (
    <div role="group" aria-label="Already here?" style={{ display: 'flex', flexDirection: 'column', border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 8px' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#4a5568', padding: '4px 2px' }}>Already here?</div>
      {people.map(p => (
        <button key={p.id} type="button" onClick={() => onPick(p)}
          style={{ textAlign: 'left', background: 'none', border: 'none', padding: '6px 2px', cursor: 'pointer', minWidth: 0, minHeight: 44 }}>
          <PersonLine person={foundPerson(p)} />
        </button>
      ))}
    </div>
  );
}

// "Already here?" with a grey line in place of its rows (#19).
function MatchNote({ note }: { note: string }) {
  return (
    <div role="group" aria-label="Already here?" style={{ display: 'flex', flexDirection: 'column', border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 8px' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#4a5568', padding: '4px 2px' }}>Already here?</div>
      <div role="status" style={{ fontSize: 12, color: '#718096', padding: '2px 2px 6px' }}>{note}</div>
    </div>
  );
}

// People the name may already be: Home's search (findPeople), a moment after typing stops; only the latest answers.
function Matches({ name, tutor, at, onPick }: { name: { firstName: string; familyName: string }; tutor: boolean; at: OwnerShown | null; onPick: (m: Match) => void }) {
  const { client } = useActivityUi();
  const query = matchQuery(name);
  const [found, setFound] = useState<{ query: string; people: Match[]; failed?: boolean }>({ query: '', people: [] });
  const [schedule] = useState(() => createSearchSchedule(300));
  useEffect(() => schedule(query, (q, isLatest) => {
    if (!q) return;
    void findMatches(client, tutor, at, q).then(people => {
      if (isLatest()) setFound({ query: q, people });
    // A failure still shows nothing, as before; it only stops Searching….
    }, () => { if (isLatest()) setFound({ query: q, people: [], failed: true }); });
  }), [query, schedule, client, tutor, at]);
  const people = found.query === query ? found.people : [];
  // #19: Searching… while it waits, No one found for an empty answer, so a search is seen to happen.
  const note = searchNote(query, found.query || null, people.length, found.query === query && found.failed ? 'failed' : '');
  if (note) return <MatchNote note={note} />;
  return <MatchList people={people} onPick={onPick} />;
}

// require 'srp': a class, group or study circle, where SRP needs more (Q195).
// only (Q201): the neighborhoods they may add into when that's all they may do; null for anywhere in the cluster.
export function AddPerson({ clusters, only = null, startName = '', startNucleus = null, require, atLocalities, placeOptional, at = null, onMade, onExisting, onClose }: {
  clusters: string[]; only?: string[] | null; startName?: string; startNucleus?: string | null; require?: 'srp';
  atLocalities?: { id: string; name: string }[]; placeOptional?: boolean;
  // The page the form was opened from. A tutor's "Already here?" searches there; without it a tutor sees none.
  at?: OwnerShown | null;
  onMade: (d: PersonDetails) => void; onExisting: (m: Match) => void; onClose: () => void;
}) {
  const { client, AfterCreate } = useActivityUi();
  const [cluster, setCluster] = useState(clusters[0] ?? '');
  const [form, setForm] = useState<{ cluster: string; details: PersonDetails | null; error: string }>({ cluster: '', details: null, error: '' });
  // The form is a tutor's (cluster-notebook #628): they add where they tutor, search where they are, and add no note.
  const tutor = form.details?.addsAsTutor === true;
  // After Save, "How do you know Ben?" (HowKnown, the owner's choice, Q197), unless they may have no notes. Then it goes
  // on exactly as without it, once.
  const [asking, setAsking] = useState<{ person: PersonDetails; finish: () => void } | null>(null);
  const keepOpen = useRef(false);
  const made = (d: PersonDetails) => {
    // A tutor adds no note, so is never asked how they know them.
    if (tutor || !AfterCreate || !askHowKnown(d.canAddNote)) { onMade(d); return; }
    keepOpen.current = true;
    setAsking({ person: d, finish: once(() => { onClose(); onMade(d); }) });
  };
  // The editor closes itself after Save; while asking, Add person stays (only the popup shows).
  const closeEditor = () => { if (!keepOpen.current) onClose(); };
  // What has been typed (the editor tells us): another cluster or "Already here?" asks before dropping it.
  const entered = useRef({ any: false, beyondName: false });
  const onEntered = useCallback((e: { any: boolean; beyondName: boolean }) => { entered.current = e; }, []);
  const discardOk = (what: 'any' | 'beyondName') => !entered.current[what] || window.confirm('Discard your changes?');
  useEffect(() => {
    if (!cluster) return;
    let live = true;
    client.newPersonTemplate(cluster).then(
      details => { if (live) setForm({ cluster, details, error: '' }); },
      (e: unknown) => { if (live) setForm({ cluster, details: null, error: e instanceof Error ? e.message : "Couldn't open the form." }); },
    );
    return () => { live = false; };
  }, [cluster, client]);

  const top = clusters.length > 1 && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor="add-person-cluster" style={{ fontSize: 13, fontWeight: 600, color: '#2d3748' }}>Cluster</label>
      {/* Another cluster has its own items and neighborhoods, so the form starts again: ask first. */}
      <select id="add-person-cluster" value={cluster} onChange={e => { if (discardOk('any')) setCluster(e.target.value); }}
        style={{ fontSize: 16, padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e0', width: '100%', minHeight: 44, boxSizing: 'border-box' }}>
        {clusters.map(c => <option key={c} value={c}>{c}</option>)}
      </select>
    </div>
  );
  // The form couldn't be opened: say so in a dialog that closes, so "+ Add" works again.
  if (form.error && form.cluster === cluster) {
    return (
      <Modal portal onBackdropClick={onClose} onEscape={onClose} role="dialog" aria-modal="true" aria-label="Add person"
        style={{ background: 'white', borderRadius: 10, width: '100%', maxWidth: 420, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="alert" style={{ fontSize: 14, color: '#c53030' }}>{form.error}</div>
        <button type="button" autoFocus onClick={onClose} style={{ ...formBtn('white', '#4a5568', '#cbd5e0'), alignSelf: 'flex-end' }}>Close</button>
      </Modal>
    );
  }
  if (asking && AfterCreate) return <AfterCreate person={asking.person} onDone={asking.finish} />;
  if (!form.details || form.cluster !== cluster) return null;
  return (
    // Keyed by cluster: another cluster has its own items, so the form starts again.
    <PersonDetailsEditor key={cluster} nucleus={null} details={form.details} inSrp={false} householdSize={0}
      onSaved={() => {}} onClose={closeEditor}
      create={{
        cluster, only, start: startName.trim() ? splitStartName(startName) : undefined, startNucleus, require, top: top || undefined, atLocalities, placeOptional,
        // recheck: asked again after a create whose answer was lost. Opening someone drops what was typed beyond the name: ask.
        belowName: (name, recheck) => <Matches key={recheck} name={name} tutor={tutor} at={at} onPick={m => { if (!discardOk('beyondName')) return; onClose(); onExisting(m); }} />,
        onMade: made, onEntered,
      }} />
  );
}
