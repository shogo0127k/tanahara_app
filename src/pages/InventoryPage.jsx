import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { C, S, FONT } from '../lib/tokens'
import { Spinner } from '../components/Spinner'
import { useToast } from '../components/Toast'
import { CatPills } from '../components/CatPills'

export function InventoryPage() {
  const [items, setItems] = useState([])
  const [inventory, setInventory] = useState({}) // itemId -> quantity
  const [prevInventory, setPrevInventory] = useState({}) // itemId -> { quantity, date }
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [cat, setCat] = useState('すべて')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  useEffect(() => { loadItems() }, [])
  useEffect(() => { if (items.length > 0) loadInventory() }, [date, items])

  async function loadItems() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('items').select('*').eq('user_id', user.id).order('category').order('name')
    setItems(data || [])
    setLoading(false)
  }

  async function loadInventory() {
    const { data: { user } } = await supabase.auth.getUser()
    const [{ data: current }, { data: prev }] = await Promise.all([
      supabase.from('inventory').select('*').eq('user_id', user.id).eq('date', date),
      supabase.from('inventory').select('*').eq('user_id', user.id).lt('date', date).order('date', { ascending: false }),
    ])

    const cur = {}
    current?.forEach(i => { cur[i.item_id] = String(i.quantity) })
    setInventory(cur)

    const prevMap = {}
    prev?.forEach(i => {
      if (!prevMap[i.item_id]) prevMap[i.item_id] = { quantity: i.quantity, date: i.date }
    })
    setPrevInventory(prevMap)
  }

  async function handleSave() {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const entries = Object.entries(inventory).filter(([, v]) => v !== '')
    if (entries.length === 0) { toast('数量を入力してください'); setSaving(false); return }

    const upserts = entries.map(([item_id, quantity]) => ({
      user_id: user.id, item_id, date, quantity: Number(quantity),
    }))

    const { error } = await supabase.from('inventory').upsert(upserts, { onConflict: 'user_id,item_id,date' })
    if (error) toast('保存に失敗しました')
    else { toast('保存しました', 'success'); loadInventory() }
    setSaving(false)
  }

  const filtered = cat === 'すべて' ? items : items.filter(i => i.category === cat)

  if (loading) return <Spinner />

  return (
    <div style={{ fontFamily: FONT }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: C.text, letterSpacing: '-0.5px' }}>棚卸し入力</h1>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ ...S.input, width: 'auto', fontSize: 14, padding: '8px 12px' }} />
      </div>

      {items.length === 0 ? (
        <div style={{ ...S.card, textAlign: 'center', padding: 40, color: C.muted, fontSize: 14 }}>先に品目マスタで品目を登録してください。</div>
      ) : (
        <>
          <CatPills value={cat} onChange={setCat} items={items} />
          <div style={S.card}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    {['品目', 'カテゴリ', '前回在庫', '数量'].map(h => (
                      <th key={h} style={{ padding: '8px 10px', textAlign: ['前回在庫', '数量'].includes(h) ? 'right' : 'left', color: C.sub, fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(item => (
                    <tr key={item.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: '10px', color: C.text, fontWeight: 500 }}>{item.name}</td>
                      <td style={{ padding: '10px', color: C.sub }}>{item.category}</td>
                      <td style={{ padding: '10px', textAlign: 'right', color: C.muted, fontSize: 12 }}>
                        {prevInventory[item.id] ? `${prevInventory[item.id].quantity}${item.unit} (${prevInventory[item.id].date})` : '—'}
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                          <input
                            type="number" min="0" step="0.1" inputMode="decimal"
                            value={inventory[item.id] ?? ''}
                            onChange={e => setInventory(p => ({ ...p, [item.id]: e.target.value }))}
                            style={{ ...S.input, width: 90, textAlign: 'right', padding: '8px 10px' }}
                            placeholder="0"
                          />
                          <span style={{ color: C.muted, fontSize: 12, minWidth: 24 }}>{item.unit}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 12, color: C.muted }}>空欄の品目はスキップされます。入力した分だけ保存できます。</div>
            <button onClick={handleSave} disabled={saving} style={{ ...S.btnP, opacity: saving ? 0.7 : 1 }}>
              {saving ? '保存中...' : '保存する'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
