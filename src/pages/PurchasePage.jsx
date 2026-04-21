import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { C, S, FONT } from '../lib/tokens'
import { Spinner } from '../components/Spinner'
import { useToast } from '../components/Toast'
import { CatPills } from '../components/CatPills'

export function PurchasePage() {
  const [items, setItems] = useState([])
  const [entries, setEntries] = useState({}) // itemId -> { quantity, total_price }
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [cat, setCat] = useState('すべて')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [history, setHistory] = useState([])
  const toast = useToast()

  useEffect(() => { loadItems() }, [])
  useEffect(() => { if (items.length > 0) loadHistory() }, [date, items])

  async function loadItems() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('items').select('*').eq('user_id', user.id).order('category').order('name')
    setItems(data || [])
    setLoading(false)
  }

  async function loadHistory() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('purchases').select('*, items(name, unit)').eq('user_id', user.id).eq('date', date)
    setHistory(data || [])
  }

  async function handleSave() {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const toSave = Object.entries(entries).filter(([, v]) => v.quantity || v.total_price)

    if (toSave.length === 0) { toast('数量または金額を入力してください'); setSaving(false); return }

    for (const [item_id, v] of toSave) {
      if (!v.quantity || !v.total_price) { toast('数量と金額の両方を入力してください'); setSaving(false); return }
    }

    const inserts = toSave.map(([item_id, v]) => ({
      user_id: user.id, item_id, date,
      quantity: Number(v.quantity),
      total_price: Number(v.total_price),
    }))

    const { error } = await supabase.from('purchases').insert(inserts)
    if (error) toast('保存に失敗しました')
    else {
      toast('保存しました', 'success')
      setEntries({})
      loadHistory()
    }
    setSaving(false)
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('purchases').delete().eq('id', id)
    if (error) toast('削除に失敗しました')
    else loadHistory()
  }

  const se = (itemId, key, val) => {
    setEntries(p => {
      const cur = p[itemId] || {}
      const next = { ...cur, [key]: val }
      // 数量変更時、金額が未入力なら定価×数量を自動計算
      if (key === 'quantity' && val && !cur.total_price) {
        const item = items.find(i => i.id === itemId)
        if (item?.unit_price) next.total_price = String(Math.round(Number(val) * Number(item.unit_price)))
      }
      return { ...p, [itemId]: next }
    })
  }
  const filtered = cat === 'すべて' ? items : items.filter(i => i.category === cat)

  if (loading) return <Spinner />

  return (
    <div style={{ fontFamily: FONT }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: C.text, letterSpacing: '-0.5px' }}>仕入れ入力</h1>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ ...S.input, width: 'auto', fontSize: 14, padding: '8px 12px' }} />
      </div>

      {items.length === 0 ? (
        <div style={{ ...S.card, textAlign: 'center', padding: 40, color: C.muted, fontSize: 14 }}>先に品目マスタで品目を登録してください。</div>
      ) : (
        <>
          <CatPills value={cat} onChange={setCat} items={items} />
          <div style={{ ...S.card, marginBottom: 16 }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    {['品目', 'カテゴリ', '数量', '仕入れ金額'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: ['数量', '仕入れ金額'].includes(h) ? 'right' : 'left', color: C.sub, fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(item => (
                    <tr key={item.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: '10px', color: C.text, fontWeight: 500 }}>{item.name}</td>
                      <td style={{ padding: '10px', color: C.sub }}>{item.category}</td>
                      <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                          <input type="number" min="0" step="0.1" inputMode="decimal" value={entries[item.id]?.quantity ?? ''} onChange={e => se(item.id, 'quantity', e.target.value)} style={{ ...S.input, width: 80, textAlign: 'right', padding: '8px 10px' }} placeholder="0" />
                          <span style={{ color: C.muted, fontSize: 12, minWidth: 24 }}>{item.unit}</span>
                        </div>
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                          <span style={{ color: C.muted, fontSize: 12 }}>¥</span>
                          <input type="number" inputMode="decimal" min="0" value={entries[item.id]?.total_price ?? ''} onChange={e => se(item.id, 'total_price', e.target.value)} style={{ ...S.input, width: 100, textAlign: 'right', padding: '8px 10px' }} placeholder="0" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 28 }}>
            <button onClick={handleSave} disabled={saving} style={{ ...S.btnP, opacity: saving ? 0.7 : 1 }}>
              {saving ? '保存中...' : '保存する'}
            </button>
          </div>

          {history.length > 0 && (
            <div style={S.card}>
              <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>{date} の仕入れ記録</div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    {['品目', '数量', '金額', ''].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: ['数量', '金額'].includes(h) ? 'right' : 'left', color: C.sub, fontWeight: 600, fontSize: 12 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map(r => (
                    <tr key={r.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: '10px', color: C.text }}>{r.items?.name}</td>
                      <td style={{ padding: '10px', textAlign: 'right', color: C.sub }}>{r.quantity}{r.items?.unit}</td>
                      <td style={{ padding: '10px', textAlign: 'right', color: C.text, fontWeight: 600 }}>¥{Number(r.total_price).toLocaleString()}</td>
                      <td style={{ padding: '10px', textAlign: 'right' }}>
                        <button onClick={() => handleDelete(r.id)} style={{ ...S.btnD, padding: '4px 10px', fontSize: 12 }}>削除</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
