import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { C, S, FONT } from '../lib/tokens'
import { Spinner } from '../components/Spinner'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { CatPills, CATEGORIES } from '../components/CatPills'

const FREE_LIMIT = 30

export function MasterPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [cat, setCat] = useState('すべて')
  const [form, setForm] = useState(null) // null | { id?, name, group_name, category, unit, unit_price }
  const [deleteTarget, setDeleteTarget] = useState(null)
  const toast = useToast()

  useEffect(() => { loadItems() }, [])

  async function loadItems() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data, error } = await supabase.from('items').select('*').eq('user_id', user.id).order('category').order('name')
    if (error) toast('データの取得に失敗しました')
    else setItems(data || [])
    setLoading(false)
  }

  const filtered = cat === 'すべて' ? items : items.filter(i => i.category === cat)

  async function handleSave() {
    if (!form.name || !form.category || !form.unit || !form.unit_price) { toast('全項目を入力してください'); return }
    if (isNaN(Number(form.unit_price)) || Number(form.unit_price) < 0) { toast('単価は0以上の数値を入力してください'); return }

    const { data: { user } } = await supabase.auth.getUser()

    if (!form.id && items.length >= FREE_LIMIT) { toast(`品目は${FREE_LIMIT}件まで登録できます`); return }

    const payload = {
      name: form.name,
      group_name: form.group_name || form.name,
      category: form.category,
      unit: form.unit,
      unit_price: Number(form.unit_price),
      user_id: user.id,
    }

    if (form.id) {
      const { error } = await supabase.from('items').update(payload).eq('id', form.id)
      if (error) { toast('更新に失敗しました'); return }
    } else {
      const { error } = await supabase.from('items').insert(payload)
      if (error) { toast('登録に失敗しました'); return }
    }
    setForm(null)
    loadItems()
  }

  async function handleDelete() {
    const { error } = await supabase.from('items').delete().eq('id', deleteTarget.id)
    if (error) toast('削除に失敗しました')
    setDeleteTarget(null)
    loadItems()
  }

  const sf = (k, v) => setForm(p => ({ ...p, [k]: v }))

  if (loading) return <Spinner />

  return (
    <div style={{ fontFamily: FONT }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: C.text, letterSpacing: '-0.5px' }}>品目マスタ</h1>
          <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>PC推奨 · {items.length}/{FREE_LIMIT}件</div>
        </div>
        <button onClick={() => setForm({ name:'', group_name:'', category:'食材', unit:'', unit_price:'' })} style={S.btnP}>+ 追加</button>
      </div>

      <CatPills value={cat} onChange={setCat} items={items} />

      {filtered.length === 0 ? (
        <div style={{ ...S.card, textAlign: 'center', padding: 40, color: C.muted, fontSize: 14 }}>品目がありません</div>
      ) : (
        <div style={S.card}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  {['品目名', 'グループ', 'カテゴリ', '単位', '定価', ''].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: ['定価'].includes(h) ? 'right' : 'left', color: C.sub, fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td style={{ padding: '10px', color: C.text, fontWeight: 500 }}>{item.name}</td>
                    <td style={{ padding: '10px', color: C.sub, fontSize: 12 }}>{item.group_name}</td>
                    <td style={{ padding: '10px', color: C.sub }}>{item.category}</td>
                    <td style={{ padding: '10px', color: C.sub }}>{item.unit}</td>
                    <td style={{ padding: '10px', textAlign: 'right', color: C.text }}>¥{Number(item.unit_price).toLocaleString()}</td>
                    <td style={{ padding: '10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button onClick={() => setForm({ ...item, unit_price: String(item.unit_price) })} style={{ ...S.btnG, padding: '5px 12px', fontSize: 12, marginRight: 6 }}>編集</button>
                      <button onClick={() => setDeleteTarget(item)} style={{ ...S.btnD, padding: '5px 12px', fontSize: 12 }}>削除</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {form && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500, padding: 24, fontFamily: FONT }}>
          <div style={{ ...S.card, maxWidth: 440, width: '100%', padding: 28 }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: C.text, marginBottom: 20 }}>{form.id ? '品目を編集' : '品目を追加'}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={S.lbl}>品目名</label>
                <input style={S.input} value={form.name} onChange={e => sf('name', e.target.value)} placeholder="例: 醤油A（業務スーパー）" />
              </div>
              <div>
                <label style={S.lbl}>グループ名 <span style={{ fontWeight: 400, color: C.muted }}>(集計用・省略で品目名と同じ)</span></label>
                <input style={S.input} value={form.group_name} onChange={e => sf('group_name', e.target.value)} placeholder="例: 醤油" />
              </div>
              <div>
                <label style={S.lbl}>カテゴリ</label>
                <select style={S.input} value={form.category} onChange={e => sf('category', e.target.value)}>
                  {CATEGORIES.filter(c => c !== 'すべて').map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={S.lbl}>単位</label>
                <input style={S.input} value={form.unit} onChange={e => sf('unit', e.target.value)} placeholder="例: 本、kg、個" />
              </div>
              <div>
                <label style={S.lbl}>定価（目安）</label>
                <input style={S.input} type="number" inputMode="decimal" min="0" value={form.unit_price} onChange={e => sf('unit_price', e.target.value)} placeholder="280" />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 24 }}>
              <button onClick={() => setForm(null)} style={S.btnG}>キャンセル</button>
              <button onClick={handleSave} style={S.btnP}>{form.id ? '更新' : '登録'}</button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <Modal
          title="品目を削除"
          message={`「${deleteTarget.name}」を削除しますか？関連する棚卸し・仕入れデータも削除されます。`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
          confirmLabel="削除"
          danger
        />
      )}
    </div>
  )
}
