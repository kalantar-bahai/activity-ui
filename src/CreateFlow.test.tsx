import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreateFlow, PickPeople, cancelAction } from './CreateFlow';
import { ActivityUiProvider } from './context';
import { testUi } from './testUi';

const render = (el: React.ReactNode, value = testUi()) => renderToStaticMarkup(<ActivityUiProvider value={value}>{el}</ActivityUiProvider>);

describe('CreateFlow, step 1', () => {
  test('a study circle at the page\'s nucleus: where, the start date, the book while it loads, then tutors', () => {
    const html = render(<CreateFlow owner={{ nucleus: 'Maple Court' }} code="sc" singular="Study circle" send={async () => null} onClose={() => {}} allowNew={false} />);
    expect(html).toContain('data-title="New study circle"');
    expect(html).toContain('data-meta="Step 1 of 4"');
    expect(html).toContain('Study circle at <strong>Maple Court</strong>');
    expect(html).toContain('Start date');
    expect(html).toContain('Book');
    expect(html).toContain('Loading…');
    expect(html).toContain('Next: tutors');
  });
  test('a children\'s class names grades and teachers; a junior youth group texts and animators', () => {
    expect(render(<CreateFlow owner={{ nucleus: 'N' }} code="cc" singular="Children's class" send={async () => null} onClose={() => {}} allowNew={false} />))
      .toMatch(/Grade[\s\S]*Next: teachers/);
    expect(render(<CreateFlow owner={{ nucleus: 'N' }} code="jyg" singular="Junior youth group" send={async () => null} onClose={() => {}} allowNew={false} />))
      .toMatch(/Text[\s\S]*Next: animators/);
  });
  test("a cluster's page with several localities asks which", () => {
    const html = render(<CreateFlow owner={{ place: 'c1', name: 'Example Cluster', cluster: 'Example Cluster' }} code="sc" singular="Study circle"
      send={async () => null} onClose={() => {}} allowNew={false} localities={[{ id: 'l1', name: 'Sampleton' }, { id: 'l2', name: 'Testville' }]} />);
    expect(html).toContain('>Locality</label>');
    expect(html).toContain('placeholder="Search…"');
    expect(html).toMatch(/role="option"[^>]*>Testville</);
    expect(html).not.toContain('<select');
  });
  test("an Area's page offers the nuclei it includes and, on a cluster Area, its localities", () => {
    const html = render(<CreateFlow owner={{ nucleus: 'North Side' }} code="cc" singular="Children's class" send={async () => null} onClose={() => {}} allowNew={false}
      area={{ nuclei: ['Alder'], localityName: null, localities: [{ id: 'l1', name: 'Sampleton' }] }} />);
    expect(html).toMatch(/>Nuclei<[\s\S]*role="option"[^>]*>Alder<[\s\S]*>Localities<[\s\S]*role="option"[^>]*>Sampleton</);
    expect(html).not.toContain('<select');
  });
  // #13: on a locality Area, its locality is where it goes unless one of its nuclei is chosen; the box shows it.
  test("a locality Area's page shows its locality chosen; tapping it offers the nuclei instead", () => {
    const html = render(<CreateFlow owner={{ nucleus: 'North Side' }} code="cc" singular="Children's class" send={async () => null} onClose={() => {}} allowNew={false}
      area={{ nuclei: ['Alder'], localityName: 'Sampleton', localities: null }} />);
    expect(html).toMatch(/<button type="button" id="new-activity-where"[^>]*aria-haspopup="listbox" aria-expanded="false"[^>]*><span[^>]*>Sampleton<\/span><span aria-hidden="true"[^>]*>▾<\/span><\/button>/);
  });
  test('the book is found by typing too: a box that says Loading… until the books come', () => {
    const html = render(<CreateFlow owner={{ nucleus: 'N' }} code="sc" singular="Study circle" send={async () => null} onClose={() => {}} allowNew={false} />);
    expect(html).toContain('>Book</label>');
    expect(html).toContain('placeholder="Loading…"');
    expect(html).not.toContain('<select');
  });
});

// #11: someone just added in the steps showed no not-in-SRP dot, as only {id, name} was kept.
describe('PickPeople', () => {
  test("a picked person is drawn with SRP's dot through the app's PersonName", () => {
    const html = render(<PickPeople owner={{ nucleus: 'N' }} allowNew what="tutors" setPeople={() => {}}
      people={[{ id: 'p1', name: 'Ada Example', inSrp: false }, { id: 'p2', name: 'Ben Sample', inSrp: true }]} />);
    expect(html).toContain('data-name="Ada Example" data-srp="false"');
    expect(html).toContain('data-name="Ben Sample" data-srp="true"');
  });
});

// #15 (owner 2026-12-25): a Cancel on every step, under Next or Save, that leaves the whole flow.
describe('CreateFlow, Cancel', () => {
  test('step 1 shows Cancel under Next', () => {
    const html = render(<CreateFlow owner={{ nucleus: 'N' }} code="sc" singular="Study circle" send={async () => null} onClose={() => {}} allowNew={false} />);
    expect(html).toMatch(/Next: tutors<\/button><button[^>]*>Cancel<\/button>/);
  });
  test('nothing changed: leaves at once, asking nothing', () => {
    let closed = 0; let asked = 0;
    cancelAction(false, false, () => { closed++; }, () => { asked++; return false; }).onClick();
    expect([closed, asked]).toEqual([1, 0]);
  });
  test('something changed: asks "Discard your changes?" first, and stays on No', () => {
    let closed = 0; const asked: string[] = [];
    const no = cancelAction(true, false, () => { closed++; }, q => { asked.push(q); return false; });
    no.onClick();
    expect([closed, asked]).toEqual([0, ['Discard your changes?']]);
    cancelAction(true, false, () => { closed++; }, () => true).onClick();
    expect(closed).toBe(1);
  });
  test('off while saving', () => {
    expect(cancelAction(true, true, () => {}).disabled).toBe(true);
    expect(cancelAction(true, false, () => {}).disabled).toBe(false);
    expect(cancelAction(false, false, () => {}).label).toBe('Cancel');
  });
});

// #17: an app with its own screen before the flow (tutor-tracker's Where list) sends Cancel elsewhere than step 1's Back.
describe('CreateFlow, onCancel', () => {
  test('Cancel goes to onCancel when given, else onClose; Back stays on onClose', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('./CreateFlow.tsx', import.meta.url), 'utf8');
    expect(src).toContain('secondary={cancelAction(dirty, saving, onCancel ?? onClose)}');
    expect(src).toContain('if (step === 1) onClose();');
  });
  test('accepted as a prop', () => {
    const html = render(<CreateFlow owner={{ nucleus: 'N' }} code="sc" singular="Study circle" send={async () => null} onClose={() => {}} onCancel={() => {}} allowNew={false} />);
    expect(html).toContain('>Cancel</button>');
  });
});

// #27: moving on a step is not a change; only the values are.
test("CreateFlow's dirty is its values, not the step", async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('./CreateFlow.tsx', import.meta.url), 'utf8');
  const line = src.split('\n').find(l => l.includes('const dirty ='))!;
  expect(line).not.toContain('step');
  for (const v of ['start !== startedOn', "areaChoice !== ''", 'studyItem !== null', 'teachers.length > 0', 'participants.length > 0']) expect(line).toContain(v);
});
test('the ending flows use completeEdited, not the step', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('./EndingFlows.tsx', import.meta.url), 'utf8');
  expect(src).not.toMatch(/const dirty = step/);
  expect(src).toContain('const dirty = completeEdited({');
});
