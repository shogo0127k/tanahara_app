import { C } from '../lib/tokens'

export const CATEGORIES = ['すべて', '食材', '飲料', '調味料', '消耗品', 'その他']

export function CatPills({ value, onChange, items }) {
  const cats = items
    ? ['すべて', ...new Set(items.map(i => i.category))]
    : CATEGORIES
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
      {cats.map(c => (
        <button key={c} onClick={() => onChange(c)} style={{
          border: 'none', borderRadius: 20, padding: '5px 14px', fontSize: 13,
          fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
          background: value === c ? C.accent : C.border,
          color: value === c ? '#fff' : C.sub, transition: 'all .12s',
        }}>{c}</button>
      ))}
    </div>
  )
}
