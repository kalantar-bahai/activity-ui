import { describe, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CreateFlow } from './CreateFlow';
import { ActivityUiProvider, type ActivityUi } from './context';
import { testScreen } from './testScreen';

const ui = (): ActivityUi => ({
  client: { studyItems: vi.fn(() => new Promise<never>(() => {})) },
  Screen: testScreen,
  PersonPicker: () => <input placeholder="find" />,
});
const render = (el: React.ReactNode, value = ui()) => renderToStaticMarkup(<ActivityUiProvider value={value}>{el}</ActivityUiProvider>);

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
    expect(html).toContain('Locality');
    expect(html).toContain('<option value="l2">Testville</option>');
  });
  test("an Area's page offers the nuclei it includes and, on a cluster Area, its localities", () => {
    const html = render(<CreateFlow owner={{ nucleus: 'North Side' }} code="cc" singular="Children's class" send={async () => null} onClose={() => {}} allowNew={false}
      area={{ nuclei: ['Alder'], localityName: null, localities: [{ id: 'l1', name: 'Sampleton' }] }} />);
    expect(html).toContain('<option value="nucleus:Alder">Alder</option>');
    expect(html).toContain('<option value="locality:l1">Sampleton</option>');
  });
});
