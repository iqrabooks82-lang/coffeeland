import { useEffect, useState } from 'react'
import { baristaRoyxat, holatOzgartir } from '../api'
import { Ticket } from './Orders'
import { som, hapticOk } from '../utils'
import { IImage } from '../components/Icons'

const BOSQ = [
  ['yangi', 'Yangi', 'tayyorlanmoqda', 'Tayyorlashni boshlash'],
  ['tayyorlanmoqda', 'Jarayonda', 'tayyor', 'Tayyor ✓'],
  ['tayyor', 'Kutmoqda', 'berildi', 'Mijozga berildi'],
]

export default function Barista({ toast, onAdmin }) {
  const [l, setL] = useState([])
  const [tab, setTab] = useState('yangi')
  const [band, setBand] = useState(0)
  const [tanlandi, setTanlandi] = useState(false)
  const ol = () => baristaRoyxat().then(setL).catch((e) => toast(e.message))

  // Birinchi yuklanishda buyurtmasi bor bo'limni ochish
  useEffect(() => {
    if (tanlandi || !l.length) return
    const b = BOSQ.find(([k]) => l.some((o) => o.holat === k))
    if (b) setTab(b[0])
    setTanlandi(true)
  }, [l])

  useEffect(() => { ol(); const t = setInterval(ol, 6000); return () => clearInterval(t) }, [])

  async function ozgartir(o, h) {
    setBand(o.raqam)
    try { await holatOzgartir(o.raqam, h); hapticOk(); await ol() } catch (e) { toast(e.message) } finally { setBand(0) }
  }

  const bugun = new Date().toDateString()
  const bugungi = l.filter((o) => new Date(o.sana).toDateString() === bugun)
  const tushum = bugungi.filter((o) => o.holat !== 'bekor').reduce((a, o) => a + o.jami, 0)
  const joriy = BOSQ.find((b) => b[0] === tab)

  return (
    <div className="scr">
      <div className="ttl">
        <b>Barista paneli</b>
        {onAdmin && <button className="btn sm ghost" onClick={onAdmin}><IImage size={18} /> Menyu rasmlari</button>}
      </div>
      <div className="kpi">
        <div><b>{bugungi.length}</b><span>Bugun</span></div>
        <div><b>{l.filter((o) => o.holat === 'yangi' || o.holat === 'tayyorlanmoqda').length}</b><span>Navbatda</span></div>
        <div><b>{Math.round(tushum / 1000)}k</b><span>Tushum</span></div>
      </div>
      <div className="pills">
        {BOSQ.map(([k, t]) => {
          const n = l.filter((o) => o.holat === k).length
          return <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}{n ? ` · ${n}` : ''}</button>
        })}
      </div>
      {l.filter((o) => o.holat === tab).map((o) => (
        <Ticket key={o.raqam} o={o}>
          <p className="ticket-who">{o.ism} · {o.telefon}{o.izoh ? ` · “${o.izoh}”` : ''}</p>
          <div className="ticket-act">
            <button className="btn" disabled={band === o.raqam} onClick={() => ozgartir(o, joriy[2])}>{joriy[3]}</button>
            {tab === 'yangi' && <button className="btn ghost" disabled={band === o.raqam} onClick={() => ozgartir(o, 'bekor')}>Bekor</button>}
          </div>
        </Ticket>
      ))}
      {!l.some((o) => o.holat === tab) && <div className="empty">Bu bo‘limda buyurtma yo‘q</div>}
      <p className="note center">Bugungi tushum: {som(tushum)}</p>
    </div>
  )
}
