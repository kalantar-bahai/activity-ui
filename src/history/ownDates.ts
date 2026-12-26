import type { ActivityRecord } from './activityRecord';

// How a person's own date was recorded (cluster-notebook's RosterDateSource): APP, exact; SRP_READ, seen in a read of
// SRP that day, so approximate.
export type RosterDateSource = 'APP' | 'SRP_READ';
// A person's own dates on an activity, from their latest period in that role; null or left out when not recorded.
export type OwnDates = { joinedOn?: string | null; joinedHow?: RosterDateSource | null; leftOn?: string | null; leftHow?: RosterDateSource | null };

// A history row with the person's own dates (#48; tutor desk Q51), the same in both apps. They cover the person's whole
// time on the activity, so they narrow the row rather than replace it: the later start and the earlier end. A row still
// going that they left ends that day and reads "· left", as does an ended row they left before its end, unless they
// completed it. "about" only when the date shown is their own and was read from SRP. With none, the row as it is.
export function withOwnDates<R extends ActivityRecord>(r: R, own: OwnDates): R {
  const joined = own.joinedOn && (!r.startDate || own.joinedOn > r.startDate) ? own.joinedOn : null;
  const left = own.leftOn && (!r.endDate || own.leftOn < r.endDate) ? own.leftOn : null;
  const out: R = { ...r, startApprox: Boolean(joined) && own.joinedHow === 'SRP_READ', endApprox: Boolean(left) && own.leftHow === 'SRP_READ' };
  if (joined) Object.assign(out, { startDate: joined, startPrecision: 'DAY' });
  if (left) Object.assign(out, { endDate: left, endPrecision: 'DAY', current: false, left: r.left || !(r.personCompleted ?? r.completed) });
  return out;
}
