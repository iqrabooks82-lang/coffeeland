import { useEffect, useState } from 'react'
import { buyurtmalarim } from '../api'
import { som, HOLAT } from '../utils'

const QADAM = ['Qabul', 'Jarayonda', 'Tayyor', 'Berildi']

export function Ticket({ o, children }) {
  const i = HOLAT[o.holat]?.i ?? 0
  const ok = o.holat === 'tayyor' || o.holat === 'berildi'
  return (
    <div className={'ticket' + (o.holat === 'tayyor' ? ' ready' : '')}>
      <div className="ticket-h">
        <span className="ticket-no">#{o.raqam}</span>
        <span className={'badge' + (ok ? ' ok' : o.holat === 'bekor' ? ' no' : '')}>{HOLAT[o.holat]?.nom || o.holat}</span>
      </div>
      {o.holat !== 'bekor' && <>
        <div className="steps">{QADAM.map((_, k) => <div key={k} className={k <= i ? 'on' : ''} />)}</div>
        <div className="steps-t">{QADAM.map((t) => <span key={t}>{t}</span>)}</div>
      </>}
      <ul className="ticket-l">{o.mahsulotlar.map((m, k) => <li key={k}>{m.replace(/^•\s*/, '')}</li>)}</ul>
      <div className="ticket-f"><span>{[o.filial, o.olib_ketish].filter(Boolean).join(' · ')}</span><b>{som(o.jami)}</b></div>
      {o.holat === 'tayyor' && <p className="ticket-ready">{o.filial ? `${o.filial} kassasiga` : 'Kassaga'} kelib #{o.raqam} raqamini ayting</p>}
      {children}
    </div>
  )
}

export default function Orders({ onGo, onUpdate }) {
  const [l, setL] = useState(null)
  const [xato, setXato] = useState('')
  useEffect(() => {
    let tirik = true
    const ol = () => buyurtmalarim().then((r) => { if (tirik) { setL(r); setXato(''); onUpdate?.(r) } }).catch((e) => tirik && setXato(e.message))
    ol()
    const t = setInterval(ol, 8000) // holat o'zgarishini kuzatish
    return () => { tirik = false; clearInterval(t) }
  }, [])

  return (
    <div className="scr">
      <div className="ttl"><b>Buyurtmalarim</b></div>
      {xato && <p className="err">{xato}</p>}
      {l === null && !xato && <div className="empty">Yuklanmoqda…</div>}
      {l && !l.length && (
        <div className="empty big-empty"><p>Hali buyurtma yo‘q</p><button className="btn" onClick={() => onGo('home')}>Menyuga o‘tish</button></div>
      )}
      {l && l.map((o) => <Ticket key={o.id ?? o.raqam} o={o} />)}
    </div>
  )
}
