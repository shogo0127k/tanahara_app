import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { C, S, FONT } from '../lib/tokens'
import { Spinner } from '../components/Spinner'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'

function fmtMonth(m) { if (!m) return ''; const [y, mo] = m.split('-'); return `${y}年${parseInt(mo)}月` }

export function SalesPage() {
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7))
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [amount, setAmount] = useState('')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [overwriteTarget, setOverwriteTarget] = useState(null) // 上書き確認用
  const [deleteTarget, setDeleteTarget] = useState(null)
  const toast = useToast()

  useEffect(() => { loadHistory() }, [period])

  // 期間変更時に日付を期間内に収める
  useEffect(() => {
    if (!date.startsWith(period)) setDate(period + '-01')
  }, [period])

  async function loadHistory() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('sales').select('*').eq('user_id', user.id).eq('period', period).order('date')
    setHistory(data || [])
    setLoading(false)
  }

  async function handleSave() {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) { toast('売上金額を入力してください'); return }
    const existing = history.find(h => h.date === date)
    if (existing) {
      setOverwriteTarget(existing)
      return
    }
    await doSave()
  }

  async function doSave(overwrite = false) {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (overwrite && overwriteTarget) {
      const { error } = await supabase.from('sales').update({ amount: Number(amount) }).eq('id', overwriteTarget.id)
      if (error) toast('更新に失敗しました')
      else { toast('更新しました', 'success'); setAmount(''); loadHistory() }
    } else {
      const { error } = await supabase.from('sales').insert({ user_id: user.id, date, period, amount: Number(amount) })
      if (error) toast('保存に失敗しました')
      else { toast('保存しました', 'success'); setAmount(''); loadHistory() }
    }
    setOverwriteTarget(null)
    setSaving(false)
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('sales').delete().eq('id', id)
    if (error) toast('削除に失敗しました')
    else loadHistory()
    setDeleteTarget(null)
  }

  const total = history.reduce((s, r) => s + Number(r.amount), 0)
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - i)
    return d.toISOString().slice(0, 7)
  })

  if (loading) return <Spinner />

  return (
    <div style={{ fontFamily: FONT }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: C.text, letterSpacing: '-0.5px', marginBottom: 20 }}>売上入力</h1>

      <div style={{ ...S.card, marginBottom: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 140 }}>
              <label style={S.lbl}>期間</label>
              <select value={period} onChange={e => setPeriod(e.target.value)} style={S.input}>
                {months.map(m => <option key={m} value={m}>{fmtMonth(m)}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <label style={S.lbl}>日付</label>
              <input type="date" value={date} min={period + '-01'} max={period + '-31'} onChange={e => setDate(e.target.value)} style={S.input} />
            </div>
          </div>
          <div>
            <label style={S.lbl}>売上高</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: C.sub, fontWeight: 600 }}>¥</span>
              <input type="number" inputMode="decimal" min="0" value={amount} onChange={e => setAmount(e.target.value)} style={{ ...S.input }} placeholder="0" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 13, color: C.sub }}>
              {fmtMonth(period)} 累計: <span style={{ fontWeight: 700, color: C.text }}>¥{total.toLocaleString()}</span>
            </div>
            <button onClick={handleSave} disabled={saving} style={{ ...S.btnP, opacity: saving ? 0.7 : 1 }}>
              {saving ? '保存中...' : '保存する'}
            </button>
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div style={S.card}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>{fmtMonth(period)} の記録</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                {['日付', '売上高', ''].map(h => (
                  <th key={h} style={{ padding: '8px 10px', textAlign: h === '売上高' ? 'right' : 'left', color: C.sub, fontWeight: 600, fontSize: 12 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map(r => (
                <tr key={r.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: '10px', color: C.text }}>{r.date.slice(5).replace('-', '月') + '日'}</td>
                  <td style={{ padding: '10px', textAlign: 'right', color: C.text, fontWeight: 600 }}>¥{Number(r.amount).toLocaleString()}</td>
                  <td style={{ padding: '10px', textAlign: 'right' }}>
                    <button onClick={() => setDeleteTarget(r)} style={{ ...S.btnD, padding: '4px 10px', fontSize: 12 }}>削除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {overwriteTarget && (
        <Modal
          title="売上を上書き"
          message={`${overwriteTarget.date} の売上は¥${Number(overwriteTarget.amount).toLocaleString()}で登録済みです。¥${Number(amount).toLocaleString()}に上書きしますか？`}
          onConfirm={() => doSave(true)}
          onCancel={() => setOverwriteTarget(null)}
          confirmLabel="上書き"
          danger
        />
      )}

      {deleteTarget && (
        <Modal
          title="売上を削除"
          message={`${deleteTarget.date} の売上（¥${Number(deleteTarget.amount).toLocaleString()}）を削除しますか？`}
          onConfirm={() => handleDelete(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
          confirmLabel="削除"
          danger
        />
      )}
    </div>
  )
}
