// The grey line under a person search (#19, owner 2026-12-25): without it, the wait, an empty answer and a search
// that may not look here all showed nothing, as if there were no search. answeredFor: the text whose answer is shown.
// An error shows instead, as it is.
export function searchNote(query: string, answeredFor: string | null, count: number, error: string): 'Searching…' | 'No one found' | null {
  if (!query || error) return null;
  if (answeredFor !== query) return 'Searching…';
  return count === 0 ? 'No one found' : null;
}
