// nucleus-assistant's home search rule (owner 2026-11-28): things whose name contains the text, in any case, sorted by
// name. A blank text matches nothing. Kept here as a plain module so every app's lists match alike (#13, owner
// 2026-12-25); accent folding is added only if the home search gets it too.
export function searchByName<T>(items: T[], query: string, name: (item: T) => string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return items.filter(i => name(i).toLowerCase().includes(q)).sort((a, b) => name(a).localeCompare(name(b)));
}
