import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { RasmAsos, toliqRasm } from '../../src/components/ProductImage'
export const useRasm = () => { const a = useContext(RasmAsos); return (src) => toliqRasm(src, a) }
export * from '../../src/components/Icons'

const S = ({ children, size = 22, sw = 1.9 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
export const IBoard = (p) => <S {...p}><rect x="3.5" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="11" rx="1.5" /><rect x="16.5" y="4" width="4" height="7" rx="1.5" /></S>
export const IBan = (p) => <S {...p}><circle cx="12" cy="12" r="8.5" /><path d="m6 6 12 12" /></S>
export const IChart = (p) => <S {...p}><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></S>
export const IMenu = (p) => <S {...p}><path d="M7 4h10a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2z" /><path d="M9 9h6M9 13h4" /></S>
export const ISlides = (p) => <S {...p}><rect x="3" y="5" width="18" height="12" rx="2.5" /><path d="M8 21h8M12 17v4" /></S>
export const IStore = (p) => <S {...p}><path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5v10.5h16V9.5M9.5 20v-5h5v5" /></S>
export const IGear = (p) => <S {...p}><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-.9c.6.5 1.3.9 2 1.2l.4 2.6h4l.4-2.6c.7-.3 1.4-.7 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" /></S>
export const IOut = (p) => <S {...p}><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 16l-4-4 4-4M5 12h10" /></S>
export const ISound = ({ on, ...p }) => <S {...p}><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />{on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}</S>
export const IPhone = (p) => <S {...p}><path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z" /></S>
export const IUp = (p) => <S {...p} sw={2.2}><path d="m6 15 6-6 6 6" /></S>
export const IDown = (p) => <S {...p} sw={2.2}><path d="m6 9 6 6 6-6" /></S>
export const IEdit = (p) => <S {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></S>
export const ISpark = (p) => <S {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></S>
export const IWarn = (p) => <S {...p}><path d="M12 4 2.8 19.5h18.4z" /><path d="M12 10v4M12 17v.5" /></S>
export const ITrend = (p) => <S {...p}><path d="m3 17 6-6 4 4 8-8M15 7h6v6" /></S>

export function Toggle({ on, onChange, label, disabled, kichik }) {
  return (
    <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled}
      className={'tgl' + (on ? ' on' : '') + (kichik ? ' sm' : '')} onClick={() => onChange(!on)}><i /></button>
  )
}

export function Sheet({ title, sub, onClose, children, footer, keng }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'dlg' + (keng ? ' keng' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="dlg-h"><div><b>{title}</b>{sub && <small>{sub}</small>}</div><button className="ib" onClick={onClose} aria-label="Yopish">×</button></div>
        <div className="dlg-b">{children}</div>
        {footer && <div className="dlg-f">{footer}</div>}
      </div>
    </div>
  )
}

export const Field = ({ label, hint, children, w }) => (
  <label className="fld" style={w ? { gridColumn: `span ${w}` } : undefined}>
    <span>{label}</span>{children}{hint && <small>{hint}</small>}
  </label>
)

// Tasdiqlash oynasi (brauzerning confirm() o'rniga — ba'zi joylarda u bloklanadi)
const TasdiqCtx = createContext(async () => true)
export function TasdiqProvider({ children }) {
  const [s, setS] = useState(null)
  const ask = (matn, tugma = 'Ha') => new Promise((ok) => setS({ matn, tugma, ok }))
  const yop = (v) => { s?.ok(v); setS(null) }
  return (
    <TasdiqCtx.Provider value={ask}>
      {children}
      {s && <Sheet title="Tasdiqlang" onClose={() => yop(false)} footer={<><button className="b ghost" onClick={() => yop(false)}>Bekor</button><button className="b danger" autoFocus onClick={() => yop(true)}>{s.tugma}</button></>}><p className="tsd">{s.matn}</p></Sheet>}
    </TasdiqCtx.Provider>
  )
}
export const useTasdiq = () => useContext(TasdiqCtx)

export function Chips({ value, onChange, items }) {
  return <div className="chips" role="tablist">{items.map(([v, t]) => <button key={v} role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{t}</button>)}</div>
}

// Rasm tanlash: kichraytirib siqadi, ko'rinishini ko'rsatadi
export function RasmTanla({ src, onFile, nisbat = '1 / 1', yozuv = 'Rasm yuklash' }) {
  const ref = useRef(null)
  const rs = useRasm()
  return (
    <div className="rt" style={{ aspectRatio: nisbat }}>
      {src ? <img src={rs(src)} alt="" /> : <span className="rt-b">{yozuv}</span>}
      <button type="button" className="b sm" onClick={() => ref.current?.click()}>{src ? 'Almashtirish' : 'Tanlash'}</button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f) }} />
    </div>
  )
}

export const Bosh = ({ children }) => <div className="bosh">{children}</div>
