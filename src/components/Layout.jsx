import { useLocation, useNavigate } from 'react-router-dom'
import { C, FONT } from '../lib/tokens'

const NAV = [
  { path: '/',          label: 'ダッシュボード', icon: <IChart /> },
  { path: '/inventory', label: '棚卸し',         icon: <IBox />   },
  { path: '/purchase',  label: '仕入れ',         icon: <ICart />  },
  { path: '/sales',     label: '売上',           icon: <IYen />   },
  { path: '/master',    label: '品目',           icon: <IList />  },
  { path: '/mypage',    label: 'マイページ',     icon: <IUser />  },
]

function IChart() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg> }
function IBox()   { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg> }
function ICart()  { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg> }
function IYen()   { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L6 10h12L12 2z"/><line x1="6" y1="14" x2="18" y2="14"/><line x1="6" y1="18" x2="18" y2="18"/><line x1="12" y1="10" x2="12" y2="22"/></svg> }
function IList()  { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg> }
function IUser()  { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> }

export function Layout({ children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: C.bg, fontFamily: FONT }}>
      {/* PC サイドナビ */}
      <nav style={{
        width: 224, background: C.surface, borderRight: `1px solid ${C.border}`,
        position: 'fixed', top: 0, left: 0, height: '100vh',
        display: 'flex', flexDirection: 'column', padding: '20px 12px',
        boxSizing: 'border-box',
      }} className="side-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 8px', marginBottom: 24 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <span style={{ color: '#fff', fontWeight: 900, fontSize: 12 }}>棚原</span>
          </div>
          <span style={{ fontWeight: 800, fontSize: 15, color: C.text, letterSpacing: '-0.3px' }}>タナハラさん</span>
        </div>
        {NAV.map(n => {
          const active = n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)
          return (
            <button key={n.path} onClick={() => navigate(n.path)} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
              fontFamily: 'inherit', fontSize: 14, fontWeight: active ? 600 : 500,
              background: active ? C.accentL : 'transparent',
              color: active ? C.accentD : C.sub,
              marginBottom: 2, transition: 'all .12s', textAlign: 'left',
            }}>
              {n.icon}{n.label}
            </button>
          )
        })}
      </nav>

      {/* メインコンテンツ */}
      <main style={{ marginLeft: 224, flex: 1, padding: '28px 32px', maxWidth: 'calc(780px + 224px)', boxSizing: 'border-box' }} className="main-content">
        <div style={{ maxWidth: 780 }}>
          {children}
        </div>
      </main>

      {/* スマホ タブバー */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: C.surface, borderTop: `1px solid ${C.border}`,
        display: 'flex', height: 56, paddingBottom: 'env(safe-area-inset-bottom)',
      }} className="tab-bar">
        {NAV.map(n => {
          const active = n.path === '/' ? pathname === '/' : pathname.startsWith(n.path)
          return (
            <button key={n.path} onClick={() => navigate(n.path)} style={{
              flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', gap: 3, border: 'none', cursor: 'pointer',
              background: 'transparent', color: active ? C.accent : C.muted,
              fontFamily: 'inherit', fontSize: 10, fontWeight: 600, padding: '6px 0',
            }}>
              {n.icon}
              <span>{n.label}</span>
            </button>
          )
        })}
      </nav>

      <style>{`
        @media (max-width: 680px) {
          .side-nav { display: none !important; }
          .main-content { margin-left: 0 !important; padding: 20px 16px 88px !important; }
          .tab-bar { display: flex !important; }
        }
        @media (min-width: 681px) {
          .tab-bar { display: none !important; }
        }
      `}</style>
    </div>
  )
}
