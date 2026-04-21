import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { C, S, FONT } from '../lib/tokens'
import { useToast } from '../components/Toast'

export function AuthPage() {
  const [mode, setMode] = useState('login') // login | register | reset
  const [f, setF] = useState({ email: '', password: '', passwordConfirm: '', companyName: '', logoColor: '#10B981' })
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [showPwConfirm, setShowPwConfirm] = useState(false)
  const toast = useToast()

  const s = (k, v) => setF(p => ({ ...p, [k]: v }))

  const handleLogin = async () => {
    if (!f.email || !f.password) { toast('メールアドレスとパスワードを入力してください'); return }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
    if (error) toast(error.message === 'Invalid login credentials' ? 'メールアドレスまたはパスワードが正しくありません' : error.message)
    setLoading(false)
  }

  const handleRegister = async () => {
    if (!f.email || !f.password || !f.companyName) { toast('全項目を入力してください'); return }
    if (f.password !== f.passwordConfirm) { toast('パスワードが一致しません'); return }
    if (f.password.length < 8) { toast('パスワードは8文字以上にしてください'); return }
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.password })
    if (error) {
      const msg = error.message.includes('only request this after')
        ? 'しばらく待ってから再試行してください'
        : error.message.includes('already registered')
        ? 'このメールアドレスは既に登録されています'
        : error.message.includes('rate limit')
        ? 'メール送信数の上限に達しました。しばらく待ってから再試行してください'
        : error.message
      toast(msg); setLoading(false); return
    }
    if (data.user) {
      await supabase.from('users').insert({ id: data.user.id, company_name: f.companyName, logo_color: f.logoColor })
    }
    setLoading(false)
  }

  const handleReset = async () => {
    if (!f.email) { toast('メールアドレスを入力してください'); return }
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(f.email)
    if (error) { toast(error.message); setLoading(false); return }
    setResetSent(true)
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: FONT }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: C.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', boxShadow: `0 4px 16px ${C.accent}50` }}>
            <span style={{ color: '#fff', fontWeight: 900, fontSize: 20, letterSpacing: '-1px' }}>棚原</span>
          </div>
          <div style={{ fontWeight: 800, fontSize: 26, color: C.text, letterSpacing: '-0.5px' }}>タナハラさん</div>
          <div style={{ color: C.sub, fontSize: 13, marginTop: 4 }}>棚卸し・原価管理アプリ</div>
        </div>

        <div style={{ ...S.card, padding: 28 }}>
          {mode !== 'reset' && (
            <div style={{ display: 'flex', background: C.bg, borderRadius: 10, padding: 3, marginBottom: 24 }}>
              {[['login', 'ログイン'], ['register', 'アカウント作成']].map(([id, lb]) => (
                <button key={id} onClick={() => { setMode(id) }} style={{
                  flex: 1, border: 'none', borderRadius: 8, padding: '9px 0', fontSize: 14,
                  fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                  background: mode === id ? C.surface : 'transparent',
                  color: mode === id ? C.text : C.sub,
                  boxShadow: mode === id ? '0 1px 4px rgba(0,0,0,.1)' : 'none',
                  transition: 'all .15s',
                }}>{lb}</button>
              ))}
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: C.text, marginBottom: 6 }}>パスワードリセット</div>
              <div style={{ fontSize: 13, color: C.sub, marginBottom: 20 }}>登録済みのメールアドレスにリセット用リンクを送信します。</div>
            </div>
          )}

          {resetSent ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>📧</div>
              <div style={{ fontWeight: 600, color: C.text, marginBottom: 8 }}>メールを送信しました</div>
              <div style={{ fontSize: 13, color: C.sub, marginBottom: 20 }}>リセット用リンクをご確認ください。</div>
              <button onClick={() => { setMode('login'); setResetSent(false) }} style={{ ...S.btnG, fontSize: 14 }}>ログインに戻る</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {mode === 'register' && (
                <div>
                  <label style={S.lbl}>会社名・店舗名</label>
                  <input style={S.input} placeholder="サンプル食堂" value={f.companyName} onChange={e => s('companyName', e.target.value)} />
                </div>
              )}
              <div>
                <label style={S.lbl}>メールアドレス</label>
                <input style={S.input} type="email" placeholder="demo@restaurant.co.jp" value={f.email} onChange={e => s('email', e.target.value)} />
              </div>
              {mode !== 'reset' && (
                <div>
                  <label style={S.lbl}>パスワード{mode === 'login' ? '' : '（8文字以上）'}</label>
                  <div style={{ position: 'relative' }}>
                    <input style={{ ...S.input, paddingRight: 44 }} type={showPw ? 'text' : 'password'} placeholder="••••••••" value={f.password} onChange={e => s('password', e.target.value)} />
                    <button type="button" onClick={() => setShowPw(p => !p)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: 4 }}>
                      {showPw ? <IEyeOff /> : <IEye />}
                    </button>
                  </div>
                </div>
              )}
              {mode === 'register' && (
                <>
                  <div>
                    <label style={S.lbl}>パスワード確認</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        style={{ ...S.input, paddingRight: 44, borderColor: f.passwordConfirm && f.password !== f.passwordConfirm ? C.danger : C.border }}
                        type={showPwConfirm ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={f.passwordConfirm}
                        onChange={e => s('passwordConfirm', e.target.value)}
                      />
                      <button type="button" onClick={() => setShowPwConfirm(p => !p)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: 4 }}>
                        {showPwConfirm ? <IEyeOff /> : <IEye />}
                      </button>
                    </div>
                    {f.passwordConfirm && f.password !== f.passwordConfirm && (
                      <div style={{ fontSize: 12, color: C.danger, marginTop: 4 }}>パスワードが一致しません</div>
                    )}
                  </div>
                  <div>
                    <label style={S.lbl}>ロゴカラー</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input type="color" value={f.logoColor} onChange={e => s('logoColor', e.target.value)} style={{ width: 44, height: 40, borderRadius: 8, border: `1px solid ${C.border}`, cursor: 'pointer', padding: 2 }} />
                      <span style={{ fontSize: 13, color: C.sub }}>{f.logoColor}</span>
                    </div>
                  </div>
                </>
              )}
              <button
                onClick={mode === 'login' ? handleLogin : mode === 'register' ? handleRegister : handleReset}
                disabled={loading}
                style={{ ...S.btnP, marginTop: 6, opacity: loading ? 0.7 : 1 }}
              >
                {loading ? '処理中...' : mode === 'login' ? 'ログイン' : mode === 'register' ? 'アカウント作成' : 'リセットメールを送信'}
              </button>
              {mode === 'login' && (
                <button onClick={() => setMode('reset')} style={{ background: 'none', border: 'none', color: C.sub, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center' }}>
                  パスワードを忘れた方はこちら
                </button>
              )}
              {mode === 'reset' && (
                <button onClick={() => setMode('login')} style={{ background: 'none', border: 'none', color: C.sub, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center' }}>
                  ログインに戻る
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function IEye() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
}
function IEyeOff() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
}
