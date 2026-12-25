import { useEffect, useRef, useState } from 'react';
import { useActivityUi } from '../context';
import { followSrpCheck, type SrpFollow } from './srpCheck';

// A person's check (activity-ui #33), through the client's srpActivities slot. It asks once, the first time `enabled` is
// true (nucleus-assistant: the person's Activities opened; tutor-tracker: the study-history page), and then only reads
// every 15 s until done, for at most 3 minutes (#368); it keeps the answer after. Try again asks once more. Never on page
// load by itself (coordinator, 2026-12-06): asking again while polling queued each failed check again.
export type PersonCheck = { state: SrpFollow; tryAgain: () => void };

export function usePersonCheck(individualId: string, inSrp: boolean, enabled: boolean): PersonCheck {
  const slot = useActivityUi().client.srpActivities;
  // The latest slot, read when asking: a client made anew on each render must never ask again.
  const slotRef = useRef(slot);
  useEffect(() => { slotRef.current = slot; });
  const hasSlot = Boolean(slot);
  // Once enabled, it stays on: closing and opening again keeps the answer instead of asking again.
  const [go, setGo] = useState(enabled);
  if (enabled && !go) setGo(true);
  const [state, setState] = useState<SrpFollow>({ s: null, error: null, gaveUp: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const calls = slotRef.current;
    if (!go || !inSrp || !calls) return;
    let live = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    void followSrpCheck({
      ask: async () => ({ ...await calls.check(individualId), gaveUp: false }),
      read: async () => ({ ...await calls.read(individualId), gaveUp: false }),
      wait: ms => new Promise<void>(done => { const t = setTimeout(() => { timers.delete(t); done(); }, ms); timers.add(t); }),
      now: () => Date.now(), live: () => live, show: setState,
    });
    return () => { live = false; timers.forEach(clearTimeout); };
  }, [individualId, inSrp, attempt, hasSlot, go]);

  // After a failure, re-render once the cooldown is over, for Try again.
  const [, setTick] = useState(0);
  const retryAfter = state.s?.status === 'FAILED' ? state.s.retryAfter ?? null : null;
  useEffect(() => {
    if (!retryAfter) return;
    const ms = Date.parse(retryAfter) - Date.now();
    if (ms <= 0) return;
    const t = setTimeout(() => setTick(n => n + 1), ms + 500);
    return () => clearTimeout(t);
  }, [retryAfter]);

  const tryAgain = () => { setState({ s: null, error: null, gaveUp: false }); setAttempt(a => a + 1); };
  return { state: hasSlot && inSrp ? state : NONE, tryAgain };
}
const NONE: SrpFollow = { s: { status: 'NOT_FOUND', requestedAt: '', startedAt: null, checkedAt: null, error: 'NOT_IN_SRP', entries: [], books: [] }, error: null, gaveUp: false };
