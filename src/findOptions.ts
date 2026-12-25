import { foldText } from './person/tagOptions';

// The type-to-find picker's rows (#13): single-choice lists, in labelled groups (Nuclei, Localities).
export type FindOption = { value: string; label: string };
export type FindGroup = { label?: string; options: FindOption[] };

// Before typing, every row, so someone who doesn't know the name can browse. Then, in each group, the rows whose label
// contains the text (case and accents ignored), those starting with it first; groups left empty are dropped.
export function findRows(groups: FindGroup[], text: string): FindGroup[] {
  const want = foldText(text);
  if (!want) return groups;
  return groups.map(g => {
    const starts = g.options.filter(o => foldText(o.label).startsWith(want));
    const contains = g.options.filter(o => !foldText(o.label).startsWith(want) && foldText(o.label).includes(want));
    return { ...g, options: [...starts, ...contains] };
  }).filter(g => g.options.length > 0);
}

export const flatOptions = (groups: FindGroup[]): FindOption[] => groups.flatMap(g => g.options);

// ArrowDown and ArrowUp move the highlighted row, wrapping round.
export function nextActive(at: number, key: 'ArrowDown' | 'ArrowUp', count: number): number {
  if (count === 0) return 0;
  return key === 'ArrowDown' ? (at + 1) % count : (at - 1 + count) % count;
}
