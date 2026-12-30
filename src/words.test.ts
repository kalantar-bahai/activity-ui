import { describe, expect, test } from 'vitest';
import { ACTIVITY_TYPES, activityDeleteLabel, activityDeleteNotice, activityTypeFromParam, facilitatorWords, participantWords, binConfirmText, binLabel } from './words';

describe('activity types', () => {
  test("the three educational kinds, by cluster-notebook's code", () => {
    expect(ACTIVITY_TYPES.map(t => [t.code, t.plural])).toEqual([
      ['cc', "Children's Classes"], ['jyg', 'Junior Youth Groups'], ['sc', 'Study Circles'],
    ]);
  });

  test('reads the address back, and nothing else', () => {
    expect(activityTypeFromParam('jyg')?.plural).toBe('Junior Youth Groups');
    expect(activityTypeFromParam('dg')).toBeNull();
    expect(activityTypeFromParam(null)).toBeNull();
  });
});


describe('facilitatorWords (owner, Q279)', () => {
  test('a study circle has tutors, a children\'s class teachers, a junior youth group animators', () => {
    expect(facilitatorWords('sc')).toEqual({ one: 'tutor', a: 'a tutor', many: 'tutors', Many: 'Tutors', doing: 'tutoring' });
    expect(facilitatorWords('cc')).toEqual({ one: 'teacher', a: 'a teacher', many: 'teachers', Many: 'Teachers', doing: 'teaching' });
    expect(facilitatorWords('jyg')).toEqual({ one: 'animator', a: 'an animator', many: 'animators', Many: 'Animators', doing: 'animating' });
  });
});

describe('participantWords (coordinator 2026-12-24, Q279)', () => {
  test("a study circle's participants, a junior youth group's junior youth, a children's class's children", () => {
    expect(participantWords('sc')).toEqual({ a: 'a participant', many: 'participants', Many: 'Participants' });
    expect(participantWords('jyg')).toEqual({ a: 'a junior youth', many: 'junior youth', Many: 'Junior youth' });
    expect(participantWords('cc')).toEqual({ a: 'a child', many: 'children', Many: 'Children' });
  });
});

// The activity delete (coordinator 2026-12-29, for neighborhood-updater #637 and tutor-tracker #124): one copy of its words.
describe('activity delete words', () => {
  test("the button names the type, in the type's own words", () => {
    expect(activityDeleteLabel('sc')).toBe('Delete study circle');
    expect(activityDeleteLabel('cc')).toBe("Delete children's class");
    expect(activityDeleteLabel('jyg')).toBe('Delete junior youth group');
  });
  test('the notice, short, the same for every type', () => {
    for (const code of ['sc', 'cc', 'jyg'] as const) {
      expect(activityDeleteNotice(code)).toBe("Only for a duplicate, or one created by mistake. If it's ending early, suspend it instead.");
    }
  });
});

describe('binConfirmText and binLabel (#77)', () => {
  test('names the person and the type, and says to untick instead', () => {
    expect(binConfirmText('Ada Example', 'sc')).toBe('Delete Ada Example from this circle? Only if they were added by mistake. To show they stopped coming, untick instead.');
    expect(binConfirmText('Ada Example', 'jyg')).toContain('from this group?');
    expect(binConfirmText('Ada Example', 'cc')).toContain('from this class?');
    expect(binLabel('Ada Example')).toBe('Delete Ada Example');
  });
});
