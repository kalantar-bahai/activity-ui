// The activity words both apps use. `code` is cluster-notebook's activityType.
import type { ActivityTypeCode } from './types';

export const ACTIVITY_TYPES: { code: ActivityTypeCode; plural: string; singular: string }[] = [
  { code: 'cc', plural: "Children's Classes", singular: "Children's class" },
  { code: 'jyg', plural: 'Junior Youth Groups', singular: 'Junior youth group' },
  { code: 'sc', plural: 'Study Circles', singular: 'Study circle' },
];

export function activityTypeFromParam(param: string | null): (typeof ACTIVITY_TYPES)[number] | null {
  return ACTIVITY_TYPES.find(t => t.code === param) ?? null;
}

// What an activity's facilitators are called (owner, Q279): a study circle's tutors, a children's class's teachers, a
// junior youth group's animators.
export type FacilitatorWords = { one: string; a: string; many: string; Many: string; doing: string };
const FACILITATOR_WORDS: Record<ActivityTypeCode, FacilitatorWords> = {
  sc: { one: 'tutor', a: 'a tutor', many: 'tutors', Many: 'Tutors', doing: 'tutoring' },
  cc: { one: 'teacher', a: 'a teacher', many: 'teachers', Many: 'Teachers', doing: 'teaching' },
  jyg: { one: 'animator', a: 'an animator', many: 'animators', Many: 'Animators', doing: 'animating' },
};
export function facilitatorWords(code: ActivityTypeCode | null | undefined): FacilitatorWords {
  return FACILITATOR_WORDS[code ?? 'cc'] ?? FACILITATOR_WORDS.cc;
}

// What its participants are called on the complete steps: a study circle's participants, a junior youth group's junior
// youth, a children's class's children (coordinator 2026-12-24, with Q279).
export type ParticipantWords = { a: string; many: string; Many: string };
const PARTICIPANT_WORDS: Record<ActivityTypeCode, ParticipantWords> = {
  sc: { a: 'a participant', many: 'participants', Many: 'Participants' },
  jyg: { a: 'a junior youth', many: 'junior youth', Many: 'Junior youth' },
  cc: { a: 'a child', many: 'children', Many: 'Children' },
};
export function participantWords(code: ActivityTypeCode | null | undefined): ParticipantWords {
  return PARTICIPANT_WORDS[code ?? 'cc'] ?? PARTICIPANT_WORDS.cc;
}

// Deleting an activity (coordinator 2026-12-29; owner: fewer words): the button names the type, the notice says when.
export function activityDeleteLabel(code: ActivityTypeCode): string {
  const singular = ACTIVITY_TYPES.find(t => t.code === code)?.singular ?? 'activity';
  return `Delete ${singular.toLowerCase()}`;
}
const DELETE_NOTICE = "Only for a duplicate, or one created by mistake. If it's ending early, suspend it instead.";
// One text for every type today, kept per type so a type's own wording can follow.
const DELETE_NOTICES: Record<ActivityTypeCode, string> = { sc: DELETE_NOTICE, cc: DELETE_NOTICE, jyg: DELETE_NOTICE };
export function activityDeleteNotice(code: ActivityTypeCode): string {
  return DELETE_NOTICES[code] ?? DELETE_NOTICE;
}

// A roster's bin (#77, owner 2026-12-30): deleting someone added by mistake, as against unticking someone who stopped.
const ACTIVITY_NOUN: Record<ActivityTypeCode, string> = { sc: 'circle', jyg: 'group', cc: 'class' };
export function binConfirmText(name: string, code: ActivityTypeCode | null | undefined): string {
  return `Delete ${name} from this ${ACTIVITY_NOUN[code ?? 'cc'] ?? 'activity'}? Only if they were added by mistake. To show they stopped coming, untick instead.`;
}
// The bin under a completed item (cluster-notebook #801; coordinator 2026-12-30): no "untick", which means "not
// completed" there.
export function itemBinConfirmText(name: string, item: string): string {
  return `Delete ${name} from ${item}? Only if they were added by mistake.`;
}
export function binLabel(name: string): string {
  return `Delete ${name}`;
}
