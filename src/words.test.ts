import { describe, expect, test } from 'vitest';
import { ACTIVITY_TYPES, activityTypeFromParam, facilitatorWords, participantWords } from './words';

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
