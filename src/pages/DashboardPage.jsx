import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { C, S, FONT } from '../lib/tokens'
import { Spinner } from '../components/Spinner'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

function fmt(n) { return n == null ? '—' : Math.round(n).toLocaleString() }
function fmtPct(n) { return n == null ? '—' : n.toFixed(1) + '%' }
function fmtMonth(m) { if (!m) return ''; const [y, mo] = m.split('-'); return `${y}年${parseInt(mo)}月` }

function downloadCSV(month, data) {
  const rows = [
    ['タナハラさん', `${fmtMonth(month)} 月次レポート`],
    [],
    ['【サマリー】'],
    ['売上高', data.totalSales],
    ['仕入れ総額', data.totalPurchases],
    ['原価率', data.costRate != null ? (data.costRate / 100).toFixed(4) : ''],
    [],
    ['【品目別在庫】'],
    ['品目', 'カテゴリ', '単価', '在庫数', '在庫金額'],
    ...data.itemTable.map(r => [r.name, r.category, Math.round(r.unitPrice), r.quantity, Math.round(r.inventoryValue)]),
    [],
    ['【仕入れカテゴリ別】'],
    ['カテゴリ', '仕入れ額'],
    ...data.categoryData.map(r => [r.name, r.amount]),
  ]
  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const bom = '\uFEFF'
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = `tanahara_${month}.csv`; a.click()
  URL.revokeObjectURL(url)
}

function KpiCard({ label, value, color }) {
  return (
    <div style={{ ...S.card, flex: 1, minWidth: 140 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: C.sub, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: color || C.text, letterSpacing: '-0.5px' }}>{value}</div>
    </div>
  )
}

export function DashboardPage() {
  const [months, setMonths] = useState([])
  const [selectedMonth, setSelectedMonth] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [breakdown, setBreakdown] = useState('category')

  useEffect(() => { loadMonths() }, [])
  useEffect(() => { if (selectedMonth) loadData(selectedMonth) }, [selectedMonth])

  async function loadMonths() {
    const { data: { user } } = await supabase.auth.getUser()
    const [{ data: sales }, { data: purchases }] = await Promise.all([
      supabase.from('sales').select('period').eq('user_id', user.id),
      supabase.from('purchases').select('date').eq('user_id', user.id),
    ])
    const set = new Set()
    sales?.forEach(s => set.add(s.period))
    purchases?.forEach(p => set.add(p.date.slice(0, 7)))
    const sorted = [...set].sort().reverse()
    setMonths(sorted)
    if (sorted.length > 0) setSelectedMonth(sorted[0])
    else setLoading(false)
  }

  async function loadData(month) {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const [y, m] = month.split('-').map(Number)
    const prevMonth = m === 1 ? `${y-1}-12` : `${y}-${String(m-1).padStart(2,'0')}`

    const [{ data: items }, { data: inv }, { data: pur }, { data: sales }, { data: prevPur }] = await Promise.all([
      supabase.from('items').select('*').eq('user_id', user.id),
      supabase.from('inventory').select('*').eq('user_id', user.id).gte('date', month+'-01').lte('date', month+'-31'),
      supabase.from('purchases').select('*').eq('user_id', user.id).gte('date', month+'-01').lte('date', month+'-31'),
      supabase.from('sales').select('*').eq('user_id', user.id).eq('period', month),
      supabase.from('purchases').select('*').eq('user_id', user.id).gte('date', prevMonth+'-01').lte('date', prevMonth+'-31'),
    ])

    const totalSales = sales?.reduce((s, r) => s + Number(r.amount), 0) || 0
    const totalPurchases = pur?.reduce((s, r) => s + Number(r.total_price), 0) || 0
    const allPur = [...(pur||[]), ...(prevPur||[])]

    function getUnitPrice(itemId, beforeDate) {
      const sorted = allPur.filter(p => p.item_id === itemId && p.date <= beforeDate && p.quantity > 0)
        .sort((a, b) => b.date.localeCompare(a.date))
      if (sorted.length > 0) return Number(sorted[0].total_price) / Number(sorted[0].quantity)
      return Number(items?.find(i => i.id === itemId)?.unit_price || 0)
    }

    const invDates = [...new Set(inv?.map(i => i.date)||[])].sort()
    const firstDate = invDates[0] || null
    const lastDate = invDates[invDates.length-1] || null

    function calcInvValue(date) {
      if (!date) return null
      return (inv?.filter(i => i.date === date)||[]).reduce((sum, i) =>
        sum + Number(i.quantity) * getUnitPrice(i.item_id, date), 0)
    }

    const firstValue = calcInvValue(firstDate)
    const lastValue = calcInvValue(lastDate)
    const cogs = (firstValue != null && lastValue != null) ? firstValue + totalPurchases - lastValue : null
    const costRate = (cogs != null && totalSales > 0) ? (cogs / totalSales) * 100 : null

    const byCategory = {}, byItem = {}
    pur?.forEach(p => {
      const item = items?.find(i => i.id === p.item_id)
      if (!item) return
      byCategory[item.category] = (byCategory[item.category]||0) + Number(p.total_price)
      const grp = item.group_name || item.name
      byItem[grp] = (byItem[grp]||0) + Number(p.total_price)
    })
    const categoryData = Object.entries(byCategory).map(([name,amount]) => ({name,amount})).sort((a,b)=>b.amount-a.amount)
    const itemData = Object.entries(byItem).map(([name,amount]) => ({name,amount})).sort((a,b)=>b.amount-a.amount).slice(0,10)

    const alerts = []
    if (costRate != null && costRate > 35) alerts.push({ msg: `原価率が${fmtPct(costRate)}と高めです（目安: 35%以下）`, type: 'danger' })

    const itemTable = items?.map(item => {
      const lastInv = inv?.filter(i => i.item_id === item.id).sort((a,b)=>b.date.localeCompare(a.date))[0]
      const qty = lastInv ? Number(lastInv.quantity) : 0
      const unitPrice = getUnitPrice(item.id, lastDate || new Date().toISOString().slice(0,10))
      return { ...item, quantity: qty, inventoryValue: qty * unitPrice, unitPrice }
    }) || []

    setData({ totalSales, totalPurchases, costRate, firstDate, lastDate, categoryData, itemData, itemTable, alerts })
    setLoading(false)
  }

  if (loading) return <Spinner />

  return (
    <div style={{ fontFamily: FONT }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20, flexWrap:'wrap', gap:12 }}>
        <h1 style={{ fontSize:22, fontWeight:800, color:C.text, letterSpacing:'-0.5px' }}>ダッシュボード</h1>
        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
          {months.length > 0 && (
            <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ ...S.input, width:'auto', fontSize:14, padding:'8px 12px' }}>
              {months.map(m => <option key={m} value={m}>{fmtMonth(m)}</option>)}
            </select>
          )}
          {data && (
            <button onClick={() => downloadCSV(selectedMonth, data)} style={{ ...S.btnG, fontSize:13, padding:'8px 14px', display:'flex', alignItems:'center', gap:6 }}>
              ↓ CSV
            </button>
          )}
        </div>
      </div>

      {months.length === 0 ? (
        <div style={{ ...S.card, textAlign:'center', padding:48 }}>
          <div style={{ fontSize:40, marginBottom:16 }}>📊</div>
          <div style={{ fontSize:16, fontWeight:600, color:C.text, marginBottom:8 }}>データがありません</div>
          <div style={{ fontSize:13, color:C.sub }}>棚卸し・仕入れ・売上を入力すると原価率が表示されます。</div>
        </div>
      ) : data && (
        <>
          {data.alerts.map((a,i) => (
            <div key={i} style={{ padding:'10px 14px', borderRadius:8, fontSize:13, fontWeight:500, background:'#FEE2E2', color:'#991B1B', border:'1px solid #FECACA', marginBottom:12 }}>
              🚨 {a.msg}
            </div>
          ))}

          <div style={{ display:'flex', gap:12, marginBottom:16, flexWrap:'wrap' }}>
            <KpiCard label="原価率" value={fmtPct(data.costRate)} color={data.costRate > 35 ? C.danger : C.accent} />
            <KpiCard label="売上高" value={data.totalSales > 0 ? `¥${fmt(data.totalSales)}` : '—'} />
            <KpiCard label="仕入れ総額" value={`¥${fmt(data.totalPurchases)}`} />
          </div>

          {data.firstDate && (
            <div style={{ fontSize:12, color:C.muted, marginBottom:16 }}>
              {data.firstDate === data.lastDate ? `${data.firstDate} の棚卸しを使用` : `${data.firstDate} 〜 ${data.lastDate} の棚卸しを使用`}
            </div>
          )}

          {(data.categoryData.length > 0 || data.itemData.length > 0) && (
            <div style={{ ...S.card, marginBottom:16 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:8 }}>
                <div style={{ fontSize:14, fontWeight:700, color:C.text }}>仕入れ内訳</div>
                <div style={{ display:'flex', gap:6 }}>
                  {[['category','カテゴリ'],['item','品目']].map(([v,l]) => (
                    <button key={v} onClick={() => setBreakdown(v)} style={{ border:'none', borderRadius:6, padding:'5px 12px', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'inherit', background:breakdown===v?C.accent:C.border, color:breakdown===v?'#fff':C.sub }}>{l}</button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={breakdown==='category' ? data.categoryData : data.itemData} margin={{ bottom:40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                  <XAxis dataKey="name" tick={{ fontSize:11, fill:C.sub }} angle={-35} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize:11, fill:C.sub }} tickFormatter={v => `¥${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => [`¥${fmt(v)}`, '仕入れ額']} />
                  <Bar dataKey="amount" fill={C.accent} radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {data.itemTable.length > 0 && (
            <div style={S.card}>
              <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:14 }}>品目一覧</div>
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
                  <thead>
                    <tr style={{ borderBottom:`1px solid ${C.border}` }}>
                      {['品目','カテゴリ','単価','在庫数','在庫金額'].map(h => (
                        <th key={h} style={{ padding:'8px 10px', textAlign:['品目','カテゴリ'].includes(h)?'left':'right', color:C.sub, fontWeight:600, fontSize:12, whiteSpace:'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.itemTable.map(item => (
                      <tr key={item.id} style={{ borderBottom:`1px solid ${C.border}` }}>
                        <td style={{ padding:'10px', color:C.text, fontWeight:500 }}>{item.name}</td>
                        <td style={{ padding:'10px', color:C.sub }}>{item.category}</td>
                        <td style={{ padding:'10px', textAlign:'right', color:C.sub }}>¥{fmt(item.unitPrice)}</td>
                        <td style={{ padding:'10px', textAlign:'right', color:C.text }}>{item.quantity}{item.unit}</td>
                        <td style={{ padding:'10px', textAlign:'right', color:C.text, fontWeight:600 }}>¥{fmt(item.inventoryValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
