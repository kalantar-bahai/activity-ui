import { searchByName } from './searchByName';

// The type-to-find picker's rows (#13): single-choice lists, in labelled groups (Nuclei, Localities).
export type FindOption = { value: string; label: string };
export type FindGroup = { label?: string; options: FindOption[] };

// Before typing, every row, so someone who doesn't know the name can browse. Then, in each group, the home search's
// rule (searchByName); groups left empty are dropped.
export function findRows(groups: FindGroup[], text: string): FindGroup[] {
  if (!text.trim()) return groups;
  return groups.map(g => ({ ...g, options: searchByName(g.options, text, o => o.label) })).filter(g => g.options.length > 0);
}

export const flatOptions = (groups: FindGroup[]): FindOption[] => groups.flatMap(g => g.options);

// ArrowDown and ArrowUp move the highlighted row, wrapping round.
export function nextActive(at: number, key: 'ArrowDown' | 'ArrowUp', count: number): number {
  if (count === 0) return 0;
  return key === 'ArrowDown' ? (at + 1) % count : (at - 1 + count) % count;
}

// Where the highlight starts when the list opens on a choice (#29): its row, else the first.
export function indexOfValue(rows: FindOption[], value: string): number {
  const at = rows.findIndex(r => r.value === value);
  return at < 0 ? 0 : at;
}
