'use client';

import { useRef, useState } from 'react';
import { findRows, flatOptions, nextActive, type FindGroup } from './findOptions';
import { formBtn } from './person/shared';

// One choice from a long list, by typing (#13, owner 2026-12-25): on a phone a native drop-down of every nucleus and
// locality, or every book, has to be scrolled through. It works and looks like nucleus-assistant's home search (owner,
// on #13): its "Search…" box, its matching (searchByName) and its result rows. As in TagPicker, the list sits in the
// flow under the box (not a popover, so a dialog's scrolling never clips it); about 10 rows show and it scrolls. Before
// typing the whole list shows, to browse. Tapping a row picks it; the box then shows the choice with ✕ to clear it.

const LABEL: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: '#2d3748' };
// The home search box and its result rows (.picker-item) and group heads ("People", "Addresses"), inline.
const INPUT: React.CSSProperties = { width: '100%', boxSizing: 'border-box', minHeight: 44, padding: '6px 10px', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 16 };
const CHOSEN: React.CSSProperties = { ...INPUT, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '0 0 0 10px', background: 'white', color: '#2d3748' };
const ROW_HEIGHT = 48;
const ROW: React.CSSProperties = { display: 'flex', alignItems: 'center', minHeight: 44, boxSizing: 'border-box', padding: '10px 14px', marginBottom: 4, border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, color: '#2d3748', cursor: 'pointer' };
const GROUP: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: '#4a5568', padding: '8px 4px 4px' };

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
          <input type="search" id={id} role="combobox" aria-expanded={rows.length > 0} aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={rows.length ? `${id}-o${at}` : undefined} value={text} disabled={disabled || loading}
            autoComplete="off" placeholder={loading ? 'Loading…' : 'Search…'} style={INPUT}
            ref={el => { if (el && focusNext.current) { focusNext.current = false; el.focus(); } }}
            onChange={ev => { setText(ev.target.value); setActive(0); }} onKeyDown={onKey} />
          {rows.length > 0 && (
            <div id={listId} role="listbox" aria-label={`${label} choices`}
              style={{ maxHeight: ROW_HEIGHT * 10, overflowY: 'auto' }}>
              {shown.map((g, gi) => {
                const options = g.options.map((o, oi) => {
                  const i = starts[gi] + oi;
                  return (
                    <div key={o.value} id={`${id}-o${i}`} role="option" aria-selected={i === at}
                      onMouseDown={ev => ev.preventDefault()} onClick={() => pick(o.value)}
                      style={{ ...ROW, background: i === at ? '#ebf8ff' : 'white', borderColor: i === at ? '#4299e1' : '#e2e8f0' }}>{o.label}</div>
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
          {text.trim() && rows.length === 0 && <div style={{ fontSize: 12, color: '#718096', padding: '6px 4px' }}>No match.</div>}
        </>
      )}
      {error && <div role="alert" style={{ fontSize: 13, color: '#c53030' }}>{error}</div>}
    </div>
  );
}
