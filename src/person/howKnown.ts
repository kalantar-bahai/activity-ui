// How Add person decides whether to ask "How do you know Ben?" after Save. The question itself is the app's.

// Asked after every Save that makes a person, unless they may have no notes.
export function askHowKnown(canAddNote: boolean | undefined): boolean {
  return canAddNote !== false;
}

// A function that runs only the first time it's called.
export function once(fn: () => void): () => void {
  let done = false;
  return () => { if (!done) { done = true; fn(); } };
}
