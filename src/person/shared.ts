// The button style the person form's fields share: 16px and at least 44px high, so iPhones don't zoom and it is easy to tap (#11).
export function btn(background: string, color: string, border = background): React.CSSProperties {
  return { padding: '4px 10px', borderRadius: 6, border: `1px solid ${border}`, background, color, fontSize: 16, minHeight: 44, cursor: 'pointer' };
}
