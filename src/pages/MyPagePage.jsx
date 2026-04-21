import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { C, S, FONT } from '../lib/tokens'
import { Spinner } from '../components/Spinner'
import { useToast } from '../components/Toast'

export function MyPagePage() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [companyName, setCompanyName] = useState('')
  const [logoColor, setLogoColor] = useState('#10B981')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false })
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  useEffect(() => { loadProfile() }, [])

  async function loadProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    setEmail(user.email)
    const { data } = await supabase.from('users').select('*').eq('id', user.id).maybeSingle()
    if (data) {
      setProfile(data); setCompanyName(data.company_name); setLogoColor(data.logo_color)
    } else {
      // usersテーブルに未登録の場合は作成する
      const { data: created } = await supabase.from('users').insert({ id: user.id, company_name: '', logo_color: '#10B981' }).select().single()
      if (created) { setProfile(created); setCompanyName(''); setLogoColor('#10B981') }
    }
    setLoading(false)
  }

  async function saveProfile() {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('users').update({ company_name: companyName, logo_color: logoColor }).eq('id', user.id)
    if (error) toast('更新に失敗しました')
    else toast('更新しました', 'success')
    setSaving(false)
  }

  async function changeEmail() {
    if (!email) { toast('メールアドレスを入力してください'); return }
    setSaving(true)
    const { error } = await supabase.auth.updateUser({ email })
    if (error) toast(error.message)
    else toast('確認メールを送信しました', 'success')
    setSaving(false)
  }

  async function changePassword() {
    if (!pw.current || !pw.next || !pw.confirm) { toast('全項目を入力してください'); return }
    if (pw.next !== pw.confirm) { toast('新しいパスワードが一致しません'); return }
    if (pw.next.length < 8) { toast('パスワードは8文字以上にしてください'); return }
    setSaving(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: pw.current })
    if (signInError) { toast('現在のパスワードが正しくありません'); setSaving(false); return }
    const { error } = await supabase.auth.updateUser({ password: pw.next })
    if (error) toast(error.message)
    else { toast('パスワードを変更しました', 'success'); setPw({ current: '', next: '', confirm: '' }) }
    setSaving(false)
  }

  const spw = (k, v) => setPw(p => ({ ...p, [k]: v }))
  const ssp = (k) => setShowPw(p => ({ ...p, [k]: !p[k] }))

  function PwField({ label, field }) {
    return (
      <div>
        <label style={S.lbl}>{label}</label>
        <div style={{ position: 'relative' }}>
          <input type={showPw[field] ? 'text' : 'password'} value={pw[field]} onChange={e => spw(field, e.target.value)} style={{ ...S.input, paddingRight: 44 }} placeholder="••••••••" />
          <button type="button" onClick={() => ssp(field)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.muted }}>
            {showPw[field] ? <IEyeOff /> : <IEye />}
          </button>
        </div>
      </div>
    )
  }

  if (loading) return <Spinner />

  return (
    <div style={{ fontFamily: FONT }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, color: C.text, letterSpacing: '-0.5px', marginBottom: 24 }}>マイページ</h1>

      <Section title="アカウント情報">
        <div>
          <label style={S.lbl}>会社名・店舗名</label>
          <input style={S.input} value={companyName} onChange={e => setCompanyName(e.target.value)} />
        </div>
        <div>
          <label style={S.lbl}>ロゴカラー</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="color" value={logoColor} onChange={e => setLogoColor(e.target.value)} style={{ width: 44, height: 40, borderRadius: 8, border: `1px solid ${C.border}`, cursor: 'pointer', padding: 2 }} />
            <span style={{ fontSize: 13, color: C.sub }}>{logoColor}</span>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: logoColor, flexShrink: 0 }} />
          </div>
        </div>
        <button onClick={saveProfile} disabled={saving} style={{ ...S.btnP, alignSelf: 'flex-start', opacity: saving ? 0.7 : 1 }}>保存</button>
      </Section>

      <Section title="メールアドレス変更">
        <div>
          <label style={S.lbl}>メールアドレス</label>
          <input type="email" style={S.input} value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <button onClick={changeEmail} disabled={saving} style={{ ...S.btnP, alignSelf: 'flex-start', opacity: saving ? 0.7 : 1 }}>変更メールを送信</button>
      </Section>

      <Section title="パスワード変更">
        <PwField label="現在のパスワード" field="current" />
        <PwField label="新しいパスワード（8文字以上）" field="next" />
        <div>
          <label style={S.lbl}>新しいパスワード（確認）</label>
          <div style={{ position: 'relative' }}>
            <input type={showPw.confirm ? 'text' : 'password'} value={pw.confirm} onChange={e => spw('confirm', e.target.value)} style={{ ...S.input, paddingRight: 44, borderColor: pw.confirm && pw.next !== pw.confirm ? C.danger : C.border }} placeholder="••••••••" />
            <button type="button" onClick={() => ssp('confirm')} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.muted }}>
              {showPw.confirm ? <IEyeOff /> : <IEye />}
            </button>
          </div>
          {pw.confirm && pw.next !== pw.confirm && <div style={{ fontSize: 12, color: C.danger, marginTop: 4 }}>パスワードが一致しません</div>}
        </div>
        <button onClick={changePassword} disabled={saving} style={{ ...S.btnP, alignSelf: 'flex-start', opacity: saving ? 0.7 : 1 }}>変更する</button>
      </Section>

      <div style={{ marginTop: 8 }}>
        <button onClick={() => supabase.auth.signOut()} style={{ ...S.btnD, width: '100%' }}>ログアウト</button>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div style={{ ...S.card, marginBottom: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 16 }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
    </div>
  )
}

function IEye() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> }
function IEyeOff() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg> }
