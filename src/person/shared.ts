// The button style the app's other screens share (exported to them): left as it was.
export function btn(background: string, color: string, border = background): React.CSSProperties {
  return { padding: '4px 10px', borderRadius: 6, border: `1px solid ${border}`, background, color, fontSize: 13, cursor: 'pointer' };
}
// The person form's buttons: btn at 16px and at least 44px high, so iPhones don't zoom and it is easy to tap (#11).
export function formBtn(background: string, color: string, border = background): React.CSSProperties {
  return { ...btn(background, color, border), fontSize: 16, minHeight: 44 };
}
