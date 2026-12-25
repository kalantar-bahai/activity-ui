'use client';

import { useRef, useState } from 'react';
import { findRows, flatOptions, indexOfValue, nextActive, type FindGroup } from './findOptions';

// One choice from a long list, by typing (#13, owner 2026-12-25): on a phone a native drop-down of every nucleus and
// locality, or every book, has to be scrolled through. It works and looks like nucleus-assistant's home search (owner,
// on #13): its "Search…" box, its matching (searchByName) and its result rows. As in TagPicker, the list sits in the
// flow under the box (not a popover, so a dialog's scrolling never clips it); about 10 rows show and it scrolls. Before
// typing the whole list shows, to browse. Tapping a row picks it. A choice shows as one full-width control with ▾
// (#29, owner): tapping it opens the search and the list, the choice marked ✓ and in view; picking, Escape or tapping
// the control again closes it. There is no ✕: these choices are required.

const LABEL: React.CSSProperties = { fontSize: 13, fontWeight: 600, color: '#2d3748' };
// The home search box and its result rows (.picker-item) and group heads ("People", "Addresses"), inline.
const INPUT: React.CSSProperties = { width: '100%', boxSizing: 'border-box', minHeight: 44, padding: '6px 10px', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 16 };
const CHOSEN: React.CSSProperties = { ...INPUT, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, background: 'white', color: '#2d3748', textAlign: 'left', cursor: 'pointer', font: 'inherit', fontSize: 16 };
const ROW_HEIGHT = 48;
const ROW: React.CSSProperties = { display: 'flex', alignItems: 'center', minHeight: 44, boxSizing: 'border-box', padding: '10px 14px', marginBottom: 4, border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, color: '#2d3748', cursor: 'pointer' };
const GROUP: React.CSSProperties = { fontSize: 12, fontWeight: 700, color: '#4a5568', padding: '8px 4px 4px' };

export function FindPicker({ id, label, groups, value, onChange, disabled = false, loading = false, required = false, error, labelStyle = LABEL }: {
  id: string; label: string; groups: FindGroup[]; value: string; onChange: (value: string) => void;
  disabled?: boolean; loading?: boolean; required?: boolean; error?: string; labelStyle?: React.CSSProperties;
}) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  // Open on a choice: the control was tapped (also where '' is itself a choice, a locality Area's own locality).
  const [open, setOpen] = useState(false);
  const focusNext = useRef(false);
  const scrollNext = useRef(false);
  // Closing a list opened on a choice gives the focus back to the control, not to the page.
  const control = useRef<HTMLButtonElement | null>(null);
  const listId = `${id}-list`;
  const chosen = flatOptions(groups).find(o => o.value === value);

  const shown = findRows(groups, text);
  const rows = flatOptions(shown);
  const at = Math.min(active, Math.max(rows.length - 1, 0));
  const pick = (v: string) => { onChange(v); setText(''); setActive(0); setOpen(false); control.current?.focus(); };
  const close = () => { setOpen(false); setText(''); setActive(0); control.current?.focus(); };
  const toggle = () => {
    if (open) { close(); return; }
    focusNext.current = true; scrollNext.current = true;
    setOpen(true); setText(''); setActive(indexOfValue(flatOptions(groups), value));
  };
  const onKey = (ev: React.KeyboardEvent<HTMLInputElement>) => {
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && rows.length) { ev.preventDefault(); setActive(nextActive(at, ev.key, rows.length)); }
    // Enter would otherwise submit nothing useful; it picks the highlighted row.
    else if (ev.key === 'Enter') { ev.preventDefault(); if (rows[at]) pick(rows[at].value); }
    // Escape clears what was typed, and is kept from closing the dialog.
    else if (ev.key === 'Escape' && text) { ev.preventDefault(); ev.stopPropagation(); setText(''); setActive(chosen ? indexOfValue(flatOptions(groups), value) : 0); }
    // With nothing typed, Escape closes a list opened on a choice, the choice unchanged.
    else if (ev.key === 'Escape' && chosen && open) { ev.preventDefault(); ev.stopPropagation(); close(); }
  };

  // Each group's first row's place in the flat list, for the highlighted row and its id.
  const starts = shown.map((_, gi) => shown.slice(0, gi).reduce((sum, g) => sum + g.options.length, 0));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={id} style={labelStyle}>{label}{required && ' *'}</label>
      {chosen && (
        <button type="button" ref={control} id={open ? `${id}-choice` : id} aria-haspopup="listbox" aria-expanded={open} disabled={disabled} onClick={toggle} style={CHOSEN}>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{chosen.label}</span><span aria-hidden="true" style={{ color: '#718096' }}>{open ? '▴' : '▾'}</span>
        </button>
      )}
      {(!chosen || open) && (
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
                      ref={o.value === value ? (el => { if (el && scrollNext.current) { scrollNext.current = false; el.scrollIntoView?.({ block: 'nearest' }); } }) : undefined}
                      style={{ ...ROW, background: i === at ? '#ebf8ff' : 'white', borderColor: i === at ? '#4299e1' : '#e2e8f0' }}>
                      {chosen && <span aria-hidden="true" style={{ width: 20, flex: 'none', color: '#2b6cb0' }}>{o.value === value ? '✓' : ''}</span>}{o.label}
                    </div>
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
