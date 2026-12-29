'use client';

import { useState, type CSSProperties } from 'react';
import { INPUT } from './styles';

// A confirmed delete at the bottom of a page (#60; the pattern of nucleus-assistant's nucleus Danger Zone): a red card,
// closed until tapped, the app's warning, what goes with it, and "Type <name> to confirm" before the red button works.
// The app decides whether to show it (cluster-notebook's canDelete) and makes the call.

// What goes with it, from cluster-notebook's counts; each part left out when zero.
export type DeleteCount = { gatherings?: number; notes?: number };

const part = (n: number | undefined, one: string, many: string) => (n && n > 0 ? `${n} ${n === 1 ? one : many}` : null);

// "2 gatherings and 1 note go with it"; null when nothing does.
export function deleteCountLine(count: DeleteCount | undefined): string | null {
  const parts = [part(count?.gatherings, 'gathering', 'gatherings'), part(count?.notes, 'note', 'notes')].filter(Boolean);
  return parts.length ? `${parts.join(' and ')} go with it` : null;
}

// cluster-notebook's Activity.deleteImpact (#762; null unless canDelete), as the count: its gatherings, and every note
// that goes with it, the gatherings' notes and the tutor notes (null while tutor notes are kept).
export type ActivityDeleteImpact = { gatherings: number; gatheringNotes: number; tutorNotes: number | null };
export function deleteZoneCount(impact: ActivityDeleteImpact | null | undefined): DeleteCount | undefined {
  return impact ? { gatherings: impact.gatherings, notes: impact.gatheringNotes + (impact.tutorNotes ?? 0) } : undefined;
}

// The typed name matches (spaces round it don't count).
export const deleteConfirmed = (typed: string, name: string) => typed.trim() === name.trim() && name.trim() !== '';

const RED = '#c53030';
const CARD: CSSProperties = { border: '1px solid #fed7d7', borderRadius: 8, background: 'white', overflow: 'hidden' };
const HEADER: CSSProperties = {
  width: '100%', minHeight: 44, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px',
  background: '#fff5f5', border: 'none', color: RED, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4,
  cursor: 'pointer', textAlign: 'left',
};
const NOTICE: CSSProperties = { fontSize: 13, color: '#744210', background: '#fffbeb', border: '1px solid #f6e05e', borderRadius: 6, padding: '8px 12px', margin: 0 };
const LABEL: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, fontWeight: 700, color: RED };

export function DeleteZone({ name, notice, buttonLabel, onDelete, busy = false, error = null, count, defaultOpen = false }: {
  name: string; notice: string; buttonLabel: string; onDelete: () => void; busy?: boolean; error?: string | null;
  count?: DeleteCount; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [typed, setTyped] = useState('');
  const ready = deleteConfirmed(typed, name) && !busy;
  const goes = deleteCountLine(count);
  return (
    <section style={CARD}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} style={HEADER}>
        <span>Danger Zone</span><span aria-hidden="true">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12 }}>
          <p style={NOTICE}>{notice}</p>
          {goes && <p style={{ fontSize: 13, color: '#2d3748', margin: 0 }}>{goes}</p>}
          <label style={LABEL}>
            Type “{name}” to confirm
            <input type="text" value={typed} onChange={e => setTyped(e.target.value)} placeholder={name} style={{ ...INPUT, fontWeight: 400, color: '#2d3748' }} />
          </label>
          <button type="button" disabled={!ready} onClick={onDelete} style={{
            minHeight: 44, fontSize: 15, fontWeight: 600, padding: '8px 16px', borderRadius: 6, border: 'none', color: 'white',
            background: ready ? RED : '#a0aec0', cursor: ready ? 'pointer' : 'default',
          }}>
            {busy ? 'Deleting…' : buttonLabel}
          </button>
          {error && <div role="alert" style={{ fontSize: 13, color: RED }}>{error}</div>}
        </div>
      )}
    </section>
  );
}
