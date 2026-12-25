import { describe, expect, test } from 'vitest';
import { btn, formBtn } from './shared';

// btn is imported by other screens (#11): it stays as it was; only the person form's buttons grow.
describe('btn and formBtn', () => {
  test('btn keeps its 13px and no minimum height', () => {
    const s = btn('white', '#4a5568', '#cbd5e0');
    expect(s.fontSize).toBe(13);
    expect(s).not.toHaveProperty('minHeight');
    expect(s.padding).toBe('4px 10px');
  });
  test('formBtn is btn at 16px and 44px high', () => {
    expect(formBtn('white', '#4a5568', '#cbd5e0')).toEqual({ ...btn('white', '#4a5568', '#cbd5e0'), fontSize: 16, minHeight: 44 });
  });
});
