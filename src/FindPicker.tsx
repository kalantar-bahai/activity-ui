'use client';

import { useRef, useState } from 'react';
import { findRows, flatOptions, nextActive, type FindGroup } from './findOptions';
import { formBtn } from './person/shared';

// One choice from a long list, by typing (#13, owner 2026-12-25): on a phone a native drop-down of every nucleus and
// locality, or every book, has to be scrolled through. It follows TagPicker: a box saying "Type to find", the list in
// the flow under it (not a popover, so a dialog's scrolling never clips it), about 10 rows that scroll, matching that
// ignores case and accents. Before typing the whole list shows, to browse. Tapping a row picks it; the box then shows
// the choice with ✕ to clear it.

const LABEL: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: '#2d3748' };
const INPUT: React.CSSProperties = { fontSize: 16, padding: '8px 10px', borderRadius: 6, border: '1px solid #cbd5e0', width: '100%', boxSizing: 'border-box', minHeight: 44 };
const CHOSEN: React.CSSProperties = { ...INPUT, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '0 0 0 10px', background: 'white', color: '#2d3748' };
const ROW_HEIGHT = 44;
const ROW: React.CSSProperties = { display: 'flex', alignItems: 'center', minHeight: ROW_HEIGHT, boxSizing: 'border-box', padding: '0 12px', fontSize: 16, cursor: 'pointer', borderBottom: '1px solid #edf2f7' };
const GROUP: React.CSSProperties = { padding: '6px 12px', fontSize: 12, fontWeight: 600, color: '#4a5568', textTransform: 'uppercase', letterSpacing: 0.3, background: '#f7fafc' };

export function FindPicker({ id, label, groups, value, onChange, disabled = false, loading = false, required = false, error, labelStyle = LABEL }: {
  id: string; label: string; groups: FindGroup[]; value: string; onChange: (value: string) => void;
  disabled?: boolean; loading?: boolean; required?: boolean; error?: string; labelStyle?: React.CSSProperties;
}) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  // ✕ opens the box even where '' is itself a choice (a locality Area's own locality).
  const [open, setOpen] = useState(false);
  const focusNext = useRef(false);
  const listId = `${id}-list`;
  const chosen = flatOptions(groups).find(o => o.value === value);

  const shown = findRows(groups, text);
  const rows = flatOptions(shown);
  const at = Math.min(active, Math.max(rows.length - 1, 0));
  const pick = (v: string) => { onChange(v); setText(''); setActive(0); setOpen(false); };
  const clear = () => { focusNext.current = true; setOpen(true); setText(''); setActive(0); if (value !== '') onChange(''); };
  const onKey = (ev: React.KeyboardEvent<HTMLInputElement>) => {
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && rows.length) { ev.preventDefault(); setActive(nextActive(at, ev.key, rows.length)); }
    // Enter would otherwise submit nothing useful; it picks the highlighted row.
    else if (ev.key === 'Enter') { ev.preventDefault(); if (rows[at]) pick(rows[at].value); }
    // Escape clears what was typed, and is kept from closing the dialog.
    else if (ev.key === 'Escape' && text) { ev.preventDefault(); ev.stopPropagation(); setText(''); setActive(0); }
  };

  // Each group's first row's place in the flat list, for the highlighted row and its id.
  const starts = shown.map((_, gi) => shown.slice(0, gi).reduce((sum, g) => sum + g.options.length, 0));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={id} style={labelStyle}>{label}{required && ' *'}</label>
      {chosen && !open ? (
        <div style={CHOSEN}>
          <span id={id}>{chosen.label}</span>
          <button type="button" disabled={disabled} aria-label={`Clear ${label}`} onClick={clear}
            style={{ ...formBtn('transparent', '#4a5568'), border: 'none', minWidth: 44 }}>✕</button>
        </div>
      ) : (
        <>
          <input id={id} role="combobox" aria-expanded={rows.length > 0} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={rows.length ? `${id}-o${at}` : undefined} value={text} disabled={disabled || loading}
            autoComplete="off" placeholder={loading ? 'Loading…' : 'Type to find'} style={INPUT}
            ref={el => { if (el && focusNext.current) { focusNext.current = false; el.focus(); } }}
            onChange={ev => { setText(ev.target.value); setActive(0); }} onKeyDown={onKey} />
          {rows.length > 0 && (
            <div id={listId} role="listbox" aria-label={`${label} choices`}
              style={{ maxHeight: ROW_HEIGHT * 10, overflowY: 'auto', border: '1px solid #cbd5e0', borderRadius: 6 }}>
              {shown.map((g, gi) => {
                const options = g.options.map((o, oi) => {
                  const i = starts[gi] + oi;
                  return (
                    <div key={o.value} id={`${id}-o${i}`} role="option" aria-selected={i === at}
                      onMouseDown={ev => ev.preventDefault()} onClick={() => pick(o.value)}
                      style={{ ...ROW, background: i === at ? '#ebf8ff' : 'white', color: '#2d3748' }}>{o.label}</div>
                  );
                });
                return g.label ? (
                  <div key={g.label} role="group" aria-labelledby={`${id}-g${gi}`}>
                    <div id={`${id}-g${gi}`} role="presentation" style={GROUP}>{g.label}</div>
                    {options}
                  </div>
                ) : <div key={`g${gi}`} role="group">{options}</div>;
              })}
            </div>
          )}
          {text.trim() && rows.length === 0 && <div style={{ fontSize: 13, color: '#718096' }}>Nothing found.</div>}
        </>
      )}
      {error && <div role="alert" style={{ fontSize: 13, color: '#c53030' }}>{error}</div>}
    </div>
  );
}
