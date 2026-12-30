import { formatDate } from './dates';

// An activity's top line (#77, owner 2026-12-30): its start date and state, in the dates' one wording (Q286).
// Open: "Started Sep 12, 2026". Finished: "Sep 12, 2026 – ✓ Completed Nov 12, 2026". A suspended one (cluster-notebook
// reads it as completed, with suspended set) says "Suspended", the word the history uses.
export function activityTopLine({ startDate, endDate, completed, suspended = false }: {
  startDate: string | null; endDate: string | null; completed: boolean; suspended?: boolean;
}): string {
  if (!completed) return startDate ? `Started ${formatDate(startDate)}` : 'Start date not recorded';
  const start = startDate ? formatDate(startDate) : 'Start date not recorded';
  const state = suspended ? 'Suspended' : '✓ Completed';
  return `${start} – ${state}${endDate ? ` ${formatDate(endDate)}` : ''}`;
}
