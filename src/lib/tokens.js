export const C = {
  bg:      '#F1F5F9',
  surface: '#FFFFFF',
  surface2:'#F9FAFB',
  border:  '#E2E8F0',
  text:    '#0F172A',
  sub:     '#475569',
  muted:   '#94A3B8',
  accent:  '#10B981',
  accentD: '#059669',
  accentL: '#D1FAE5',
  danger:  '#EF4444',
  warn:    '#F59E0B',
}

export const S = {
  input: {
    width: '100%', boxSizing: 'border-box',
    border: `1px solid ${C.border}`, borderRadius: 8,
    padding: '11px 14px', fontSize: 15, color: C.text,
    background: C.surface, outline: 'none', fontFamily: 'inherit',
    transition: 'border-color .15s',
  },
  btnP: {
    background: C.accent, color: '#fff', border: 'none',
    borderRadius: 8, padding: '11px 22px', fontSize: 15,
    fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
    transition: 'background .15s',
  },
  btnD: {
    background: 'transparent', color: C.danger,
    border: `1px solid ${C.danger}`, borderRadius: 8,
    padding: '10px 22px', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  btnG: {
    background: C.surface, color: C.text,
    border: `1px solid ${C.border}`, borderRadius: 8,
    padding: '10px 22px', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  lbl: { display: 'block', fontSize: 13, fontWeight: 600, color: C.sub, marginBottom: 6 },
  card: {
    background: C.surface, borderRadius: 12,
    border: `1px solid ${C.border}`,
    boxShadow: '0 1px 3px rgba(15,23,42,.06)', padding: '18px',
  },
}

export const FONT = "'Inter','Noto Sans JP',sans-serif"
