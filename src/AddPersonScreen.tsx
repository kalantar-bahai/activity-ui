'use client';

import { useState } from 'react';
import FlowScreen from './FlowScreen';
import { ActivityPersonSearch } from './PersonSearch';
import type { ActivityRole, ActivityTypeCode, OwnerShown } from './types';
import { facilitatorWords } from './words';

// "+ Add" for facilitators (tutors, teachers or animators) or participants: the cluster search. One tap adds; a
// refusal stays on this screen. With allowNew, someone not found can be added with the add-person form; SRP doesn't
// have them, so they are kept on the activity here only and marked not in SRP on the roster.
// onAdd resolves to the refusal to show, or null once added.
export function AddPersonScreen({ owner, role, code, title, currentIds, onAdd, onCancel, busy, allowNew }: {
  owner: OwnerShown; role: ActivityRole; code: ActivityTypeCode; title: string; currentIds: string[]; allowNew: boolean;
  onAdd: (id: string) => Promise<{ error: string } | null>; onCancel: () => void; busy: boolean;
}) {
  const [error, setError] = useState('');
  const who = role === 'FACILITATOR' ? facilitatorWords(code).a : 'a participant';

  async function add(p: { id: string; name: string }) {
    if (busy) return;
    if (currentIds.includes(p.id)) { setError(`${p.name} is already ${who}.`); return; }
    const refused = await onAdd(p.id);
    setError(refused?.error ?? '');
  }

  return (
    <FlowScreen title={`Add ${who}`} onBack={onCancel} error={error}>
      <div style={{ fontSize: 14, color: '#4a5568' }}>{title}</div>
      <ActivityPersonSearch owner={owner} allowNew={allowNew} onPick={p => void add(p)} />
    </FlowScreen>
  );
}
