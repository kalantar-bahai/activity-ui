import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreateFlow, PickPeople } from './CreateFlow';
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
    expect(html).toContain('placeholder="Type to find"');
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
  test("a locality Area's page shows its locality chosen, with ✕ to choose a nucleus instead", () => {
    const html = render(<CreateFlow owner={{ nucleus: 'North Side' }} code="cc" singular="Children's class" send={async () => null} onClose={() => {}} allowNew={false}
      area={{ nuclei: ['Alder'], localityName: 'Sampleton', localities: null }} />);
    expect(html).toMatch(/<span id="new-activity-where">Sampleton<\/span>/);
    expect(html).toContain('aria-label="Clear Where"');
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
