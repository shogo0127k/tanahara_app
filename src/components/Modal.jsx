import { C, S, FONT } from '../lib/tokens'

export function Modal({ title, message, onConfirm, onCancel, confirmLabel = '確認', cancelLabel = 'キャンセル', danger = false }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 500, padding: 24, fontFamily: FONT,
    }}>
      <div style={{ ...S.card, maxWidth: 400, width: '100%', padding: 28 }}>
        <div style={{ fontWeight: 700, fontSize: 17, color: C.text, marginBottom: 12 }}>{title}</div>
        <div style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, marginBottom: 24 }}>{message}</div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} style={S.btnG}>{cancelLabel}</button>
          <button onClick={onConfirm} style={{ ...S.btnP, background: danger ? C.danger : C.accent }}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
