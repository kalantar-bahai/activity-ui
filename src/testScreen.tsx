import type { ScreenProps } from './context';

// Tests only: a Screen that shows what it was given, as attributes.
export const testScreen = ({ title, meta, backLabel, children }: ScreenProps) => (
  <section data-title={title} data-meta={meta ?? ''} data-back={backLabel}>{children}</section>
);
