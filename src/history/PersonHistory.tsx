import { ActivityRecordRow } from './ActivityRecordRow';
import type { ActivityRecord } from './activityRecord';
import { historyLines, historyStatus, type HistoryRetry } from './historyLines';
import type { PersonCheck } from './usePersonCheck';

// A person's history as one list (activity-ui #33; owner, Q287): the app's rows and what the check found, then the
// status line. open: how to open one of the app's activities (a link or a tap); the check's finds don't open.
export function PersonHistory({ records, check, now = new Date(), open, retry, timeZone }: {
  records: ActivityRecord[]; check: PersonCheck; now?: Date; retry?: HistoryRetry; timeZone?: string;
  open?: (activityId: string) => { href?: string; onOpen?: () => void } | undefined;
}) {
  const own = new Set(records.map(r => r.activityId));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {historyLines(records, check.state, now).map(h => (
        <ActivityRecordRow key={h.line.key} line={h.line} note={h.note ?? undefined}
          {...(open && h.activityId && own.has(h.activityId) && h.line.key.startsWith('own:') ? open(h.activityId) : {})} />
      ))}
      <HistoryStatus check={check} now={now} retry={retry} timeZone={timeZone} />
    </div>
  );
}

// The one line under a person's history: "Looking for additional records…", "Checked 5 min ago", "Couldn't check."
// with Try again; nothing when there is nothing to say. retry 'auto' (#40): the app asks again by itself, so no Try again,
// and a failure says when, in timeZone.
export function HistoryStatus({ check, now = new Date(), retry, timeZone }: { check: PersonCheck; now?: Date; retry?: HistoryRetry; timeZone?: string }) {
  const st = historyStatus(check.state, now, { retry, timeZone });
  if (!st.text) return null;
  const again = st.tryAgain && (
    <button type="button" onClick={check.tryAgain}
      style={{ background: 'none', border: 'none', padding: 0, fontSize: 12, color: '#2b6cb0', cursor: 'pointer' }}>Try again</button>
  );
  return st.alert
    ? <div role="alert" style={{ fontSize: 12, color: '#9b2c2c' }}>{st.text} {again}</div>
    : <div aria-live="polite" style={{ fontSize: 12, color: '#718096' }}>{st.text}{again && <> {again}</>}</div>;
}
