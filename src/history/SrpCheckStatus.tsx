import { useEffect, useRef, useState } from 'react';
import { useActivityUi } from '../context';
import {
  canRetrySrpCheck, followSrpCheck, srpActivityEntries, srpBookLines, srpEmptyText, srpGaveUpText, srpStatusText, type SrpFollow,
} from './srpCheck';

// A person's activities as SRP lists them, beyond those the app already lists (activity-ui #31, from nucleus-assistant's
// "Also in SRP", #323). The app mounts it only when the person's activities (or study history) are opened, so SRP is
// asked only then (coordinator, 2026-12-06): once, and then only read every 15 s until it is done, not found or failed,
// for at most a few minutes (#368). Asking again while polling queued each failed check again, and logged the worker in
// to SRP every 30 s. Try again, after a failure, asks once more. Its calls are the client's srpActivities slot.
export function SrpCheckStatus({ individualId, inSrp, ownActivityIds }: {
  individualId: string; inSrp: boolean;
  // Activities the app already lists, left out here.
  ownActivityIds: string[];
}) {
  const slot = useActivityUi().client.srpActivities;
  // The latest slot, read when asking: a client made anew on each render must never ask SRP again.
  const slotRef = useRef(slot);
  useEffect(() => { slotRef.current = slot; });
  const hasSlot = Boolean(slot);
  const [state, setState] = useState<SrpFollow>({ s: null, error: null, gaveUp: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const calls = slotRef.current;
    if (!inSrp || !calls) return;
    let live = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    void followSrpCheck({
      ask: async () => ({ ...await calls.check(individualId), gaveUp: false }),
      read: async () => ({ ...await calls.read(individualId), gaveUp: false }),
      wait: ms => new Promise<void>(done => { const t = setTimeout(() => { timers.delete(t); done(); }, ms); timers.add(t); }),
      now: () => Date.now(), live: () => live, show: setState,
    });
    return () => { live = false; timers.forEach(clearTimeout); };
  }, [individualId, inSrp, attempt, hasSlot]);

  // After a failure, show Try again once cluster-notebook's cooldown is over (re-render then, for the button).
  const [, setTick] = useState(0);
  const retryAfter = state.s?.status === 'FAILED' ? state.s.retryAfter ?? null : null;
  useEffect(() => {
    if (!retryAfter) return;
    const ms = Date.parse(retryAfter) - Date.now();
    if (ms <= 0) return;
    const t = setTimeout(() => setTick(n => n + 1), ms + 500);
    return () => clearTimeout(t);
  }, [retryAfter]);

  if (!hasSlot) return null;
  if (!inSrp) return <div style={MUTED}>Not in SRP yet, so SRP has no activities for them.</div>;
  const tryAgain = () => { setState({ s: null, error: null, gaveUp: false }); setAttempt(a => a + 1); };
  return <SrpCheckView state={state} ownActivityIds={ownActivityIds} now={new Date()} onTryAgain={tryAgain} />;
}

const MUTED = { fontSize: 12, color: '#718096' } as const;

// What SrpCheckStatus draws for a given state of the check.
export function SrpCheckView({ state, ownActivityIds, now, onTryAgain }: {
  state: SrpFollow; ownActivityIds: string[]; now: Date; onTryAgain: () => void;
}) {
  const again = (
    <button type="button" onClick={onTryAgain}
      style={{ background: 'none', border: 'none', padding: 0, fontSize: 12, color: '#2b6cb0', cursor: 'pointer' }}>Try again</button>
  );
  if (state.error) {
    return (
      <div role="alert" style={{ fontSize: 12, color: '#9b2c2c', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span>{state.error}</span>
        {again}
      </div>
    );
  }
  const s = state.s;
  const entries = s?.status === 'DONE' ? srpActivityEntries(s.entries, new Set(ownActivityIds), now) : [];
  // Their own Books and Courses records (#363), beyond those an activity keeps.
  const books = s?.status === 'DONE' ? srpBookLines(s.books) : [];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={MUTED} aria-live="polite">
        {state.gaveUp ? srpGaveUpText : srpStatusText(s, now)}
        {canRetrySrpCheck(s, now) && <> {again}</>}
      </div>
      {s?.status === 'DONE' && entries.length === 0 && books.length === 0 && <div style={MUTED}>{srpEmptyText(s.entries.length, s.books.length)}</div>}
      {entries.map(e => (
        <div key={e.key} style={{ fontSize: 12, color: '#2d3748' }}>
          {e.lines.map((l, i) => <div key={i}>{l}</div>)}
          {e.note && <div style={{ color: '#744210' }}>{e.note}</div>}
        </div>
      ))}
      {books.length > 0 && <div style={{ ...MUTED, marginTop: 4 }}>Books and Courses</div>}
      {books.map(b => (
        <div key={b.key} style={{ fontSize: 12, color: '#2d3748' }}>
          <div>{b.line}</div>
          {b.title && <div style={MUTED}>{b.title}</div>}
        </div>
      ))}
    </div>
  );
}
