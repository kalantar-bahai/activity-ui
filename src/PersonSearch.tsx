'use client';

import { useState } from 'react';
import { useActivityUi } from './context';
import { INPUT } from './styles';
import type { FoundPerson, OwnerShown } from './types';
import { usePeopleSearch } from './useSearch';
import { searchNote } from './searchNote';

// Search everyone in the cluster (name and place); someone not found is added with "Add “name”…": the app's
// add-person form, with the typed name, after which they are picked and the box is cleared. allowCreate false hides it; require 'srp'
// (classes, groups, study circles) asks for what SRP needs. With onCancel, Esc and a Cancel button close it; closing
// unmounts it, so what was typed is gone.
export default function PersonSearch({ at, hiddenIds = [], onPick, onCancel, placeholder = 'Find a person in this cluster…', allowCreate = true, require }: {
  // A nucleus's name, or the place the page is on.
  at: string | OwnerShown; hiddenIds?: string[]; onPick: (p: FoundPerson) => void; onCancel?: () => void; placeholder?: string; allowCreate?: boolean;
  require?: 'srp';
}) {
  const { PersonLine, AddNew } = useActivityUi();
  const owner: OwnerShown = typeof at === 'string' ? { nucleus: at } : at;
  const [input, setInput] = useState('');
  const [results, setResults] = useState<FoundPerson[]>([]);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  // The text whose answer is shown: until it matches what is typed, Searching… (#19).
  const [answeredFor, setAnsweredFor] = useState<string | null>(null);

  usePeopleSearch(input, owner, {
    found: (people, more, q) => { setResults(people); setMore(more); setError(''); setAnsweredFor(q); },
    failed: setError,
  });

  const query = input.trim();
  const note = searchNote(query, answeredFor, results.length, error);
  return (
    <div style={{ border: '1px solid #e2e8f0', borderRadius: 6, padding: 8, marginBottom: 8 }}>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <input
          autoFocus
          value={input}
          onChange={e => { setInput(e.target.value); setResults([]); setMore(false); }}
          onKeyDown={onCancel && (e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onCancel(); } })}
          placeholder={placeholder}
          aria-label="Find a person"
          // 16px so iPhones don't zoom in, and 44px high to tap (#8).
          style={{ ...INPUT, flex: 1, minWidth: 0 }}
        />
        {onCancel && (
          <button type="button" onClick={onCancel}
            style={{ flex: 'none', minHeight: 36, padding: '4px 10px', background: 'white', color: '#4a5568', border: '1px solid #cbd5e0', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>
            Cancel
          </button>
        )}
      </div>
      {query && (
        <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column' }}>
          {note && <div role="status" style={{ fontSize: 12, color: '#718096', padding: '2px' }}>{note}</div>}
          {results.map(p => (
            <button key={p.id} type="button" onClick={() => { setInput(''); setResults([]); onPick(p); }}
              style={{ textAlign: 'left', background: 'none', border: 'none', padding: '6px 2px', cursor: 'pointer', minWidth: 0 }}>
              <PersonLine person={p} note={hiddenIds.includes(p.id) ? '(hidden here)' : undefined} />
            </button>
          ))}
          {more && <div style={{ fontSize: 12, color: '#718096', padding: '2px' }}>Keep typing to narrow the list.</div>}
          {allowCreate && (
            <AddNew name={query} owner={owner} require={require}
              // The box is cleared, so "Add “name”…" is not left offering a second add (#11); they are found by searching.
              onPicked={p => afterAdd(p, () => { setInput(''); setResults([]); setMore(false); }, onPick)} />
          )}
        </div>
      )}
      {error && <div style={{ fontSize: 12, color: '#c53030', marginTop: 4 }}>{error}</div>}
    </div>
  );
}

// Someone just made with Add person: the box is cleared, then they are picked. Not left typed, which would still offer to add them.
export function afterAdd(p: FoundPerson, clear: () => void, onPick: (p: FoundPerson) => void) {
  clear();
  onPick(p);
}

// The person search for activities. With allowNew (Activity.canAddPeopleNotInSrp, or the place's
// activityPeopleNotInSrpAllowed), someone not found is added with the add-person form, asking for what SRP needs;
// without it, only people already recorded can be found and added.
export function ActivityPersonSearch({ owner, allowNew, onPick, onCancel, placeholder = 'Search everyone in the cluster' }: {
  owner: OwnerShown; allowNew: boolean; onPick: (p: { id: string; name: string; inSrp: boolean }) => void; onCancel?: () => void; placeholder?: string;
}) {
  return (
    <PersonSearch at={owner} allowCreate={allowNew} require="srp"
      placeholder={placeholder} onCancel={onCancel} onPick={p => onPick({ id: p.id, name: p.name, inSrp: p.inSrp })} />
  );
}
