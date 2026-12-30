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

// The roster's bin (#77): delete someone added by mistake. 44px to tap; label from binLabel(name).
const BIN_ICON = (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />
  </svg>
);
export function BinButton({ label, onClick, disabled = false }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" style={{ ...HIT, color: '#718096', opacity: disabled ? 0.5 : 1, cursor: disabled ? 'default' : 'pointer' }} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      {BIN_ICON}
    </button>
  );
}

// Coordinator 2026-12-30 (#68): taking someone off a finished activity asks once, in one short line, because SRP
// takes their completion too and a re-add can't restore their dates.
export const ENDED_REMOVE_CONFIRM = 'Remove from this finished activity? Their completion goes too.';
const ASK: CSSProperties = { minHeight: 44, padding: '0 14px', borderRadius: 6, fontSize: 14, cursor: 'pointer' };

// The line under a row once its "−" is tapped: a red Remove, or Cancel.
// verb: the red button's word (Delete for the bin, #77).
export function RemoveConfirm({ text, onRemove, onCancel, verb = 'Remove' }: { text: string; onRemove: () => void; onCancel: () => void; verb?: string }) {
  return (
    <div role="group" aria-label={text} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '4px 0 8px' }}>
      <span style={{ fontSize: 13, color: '#4a5568', flexBasis: '100%' }}>{text}</span>
      <button type="button" onClick={onRemove} style={{ ...ASK, border: 'none', background: '#c53030', color: 'white' }}>{verb}</button>
      <button type="button" onClick={onCancel} style={{ ...ASK, border: '1px solid #cbd5e0', background: 'white', color: '#4a5568' }}>Cancel</button>
    </div>
  );
}
