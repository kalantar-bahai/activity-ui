import type { CSSProperties } from 'react';

// The steps' inline styles: the same in both apps, and no stylesheet for an app to load.
export const FIELD: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14, color: '#2d3748' };
export const INPUT: CSSProperties = { fontSize: 16, padding: '8px 10px', border: '1px solid #a0aec0', borderRadius: 6, minHeight: 44, boxSizing: 'border-box' };
export const ROW: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 15, color: '#2d3748' };
export const NOTE: CSSProperties = { fontSize: 12, color: '#718096' };
export const LINK: CSSProperties = { background: 'none', border: 'none', padding: '8px 0', textAlign: 'left', color: '#2b6cb0', fontSize: 14, cursor: 'pointer', minHeight: 44 };
export const HEAD: CSSProperties = { fontSize: 13, fontWeight: 600, color: '#4a5568', textTransform: 'uppercase', letterSpacing: 0.3 };
