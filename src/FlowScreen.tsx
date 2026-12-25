'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useActivityUi } from './context';

interface Props {
  title: string;
  // "Step 2 of 3"; left out for a one-screen flow.
  step?: { at: number; of: number };
  // ← Back: the previous step, or out of the flow on the first.
  onBack: () => void;
  backLabel?: string;
  children: ReactNode;
  // Left out where the screen's own content acts (a search that adds on a tap); ← Back leaves it.
  primary?: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean };
  secondary?: { label: string; onClick: () => void; disabled?: boolean };
  // Cancel, under the secondary (#21): where a flow needs both, as Complete's last step ("The class ends instead").
  cancel?: { onClick: () => void; disabled?: boolean };
  error?: string;
  // Something has been entered or chosen: leaving by the header's buttons asks first.
  dirty?: boolean;
}

const BTN: CSSProperties = {
  width: '100%', minHeight: 48, borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer', border: 'none',
};

// The header's stay: true to stay. Asks only when something has been entered.
export function leaveGuard(dirty: boolean, ask: (q: string) => boolean = q => window.confirm(q)) {
  return () => dirty && !ask('Discard your changes?');
}

// One screen of a guided change: a full page, not a popup, so the phone keyboard never hides the form. The app's
// Screen gives the header and the card; the primary action sits under the content.
export default function FlowScreen({ title, step, onBack, backLabel = 'Back', children, primary, secondary, cancel, error, dirty = false }: Props) {
  const { Screen } = useActivityUi();
  return (
    <Screen title={title} onBack={onBack} backLabel={backLabel} stay={leaveGuard(dirty)}
      meta={step ? `Step ${step.at} of ${step.of}` : undefined}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {children}
        {error && <div role="alert" style={{ color: '#c53030', fontSize: 14 }}>{error}</div>}
        {primary && (
          <button type="button" onClick={primary.onClick} disabled={primary.disabled}
            style={{ ...BTN, background: primary.danger ? '#c53030' : '#2b6cb0', color: 'white', opacity: primary.disabled ? 0.6 : 1 }}>
            {primary.label}
          </button>
        )}
        {secondary && (
          <button type="button" onClick={secondary.onClick} disabled={secondary.disabled}
            style={{ ...BTN, fontWeight: 500, background: 'white', color: '#2a4365', border: '1px solid #cbd5e0' }}>
            {secondary.label}
          </button>
        )}
        {cancel && (
          <button type="button" onClick={cancel.onClick} disabled={cancel.disabled}
            style={{ ...BTN, fontWeight: 500, background: 'white', color: '#2a4365', border: '1px solid #cbd5e0' }}>
            Cancel
          </button>
        )}
      </div>
    </Screen>
  );
}
