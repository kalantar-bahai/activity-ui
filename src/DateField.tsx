import { FIELD, INPUT, NOTE } from './styles';

export function DateField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <label style={FIELD}>
      {label}
      <input type="date" value={value} onChange={e => onChange(e.target.value)} style={INPUT} />
      {hint && <span style={NOTE}>{hint}</span>}
    </label>
  );
}
