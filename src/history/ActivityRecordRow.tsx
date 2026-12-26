import type { ActivityLine } from './activityRecord';

// One entry in a person's history (activity-ui #31), as nucleus-assistant's Full list draws it: the icon (🎓 facilitating,
// 📖 taking part), the title, and the grey detail line (book, title, dates). Optional: count ("6 of 8 completed"), a
// source note ("from SRP's records"), done false (not completed: grey), and href or onOpen to open the activity.
const GREY = '#718096';
const SMALL = { fontSize: 12, color: GREY } as const;
const OPEN = { background: 'none', border: 'none', padding: 0, font: 'inherit', color: '#2b6cb0', cursor: 'pointer', textAlign: 'left', minHeight: 44 } as const;

export function ActivityRecordRow({ line, count, note, done, href, onOpen, expanded }: {
  line: ActivityLine; count?: string; note?: string; done?: boolean; href?: string; onOpen?: () => void;
  // For a row that opens in place (#44): whether it is open, as aria-expanded on the onOpen button. Left out: none.
  expanded?: boolean;
}) {
  const title = href ? <a href={href} style={{ color: '#2b6cb0', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{line.title}</a>
    : onOpen ? <button type="button" onClick={onOpen} aria-expanded={expanded} style={OPEN}>{line.title}</button>
    : line.title;
  return (
    <div style={{ display: 'flex', gap: 6, fontSize: 13, ...(done === false ? { color: GREY } : {}) }}>
      <span aria-hidden="true">{line.icon}</span>
      <div>
        <div>{title}</div>
        {line.detail && <div style={SMALL}>{line.detail}</div>}
        {count && <div style={SMALL}>{count}</div>}
        {note && <div style={SMALL}>{note}</div>}
      </div>
    </div>
  );
}
