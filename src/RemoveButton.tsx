'use client';

import type { CSSProperties } from 'react';

// The roster's round "−" (#22): RosterPeople's, exported for an app that draws its own rows. 44px to tap (the owner's
// rule); it still looks like the 36px round button. label: who it takes off, usually removeLabel(name, role, code).
const HIT: CSSProperties = {
  width: 44, height: 44, minWidth: 44, padding: 0, border: 'none', background: 'none', cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
};
const ROUND: CSSProperties = {
  width: 36, height: 36, boxSizing: 'border-box', borderRadius: 18, border: '1px solid #cbd5e0', background: 'white', color: '#4a5568', fontSize: 20, lineHeight: '20px',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
};

export function RemoveButton({ label, onClick, disabled = false }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" style={{ ...HIT, opacity: disabled ? 0.5 : 1, cursor: disabled ? 'default' : 'pointer' }} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <span aria-hidden="true" style={ROUND}>−</span>
    </button>
  );
}
