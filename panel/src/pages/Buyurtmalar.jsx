import { useEffect, useMemo, useRef, useState } from 'react'
import { som } from '../../../src/utils'
import { Toggle, ISound, IPhone, IClock, Bosh, useTasdiq } from '../ui'

const USTUN = [
  ['yangi', 'Yangi', 'tayyorlanmoqda', 'Tayyorlashni boshlash'],
  ['tayyorlanmoqda', 'Tayyorlanmoqda', 'tayyor', 'Tayyor'],
  ['tayyor', 'Tayyor — olib ketishni kutmoqda', 'berildi', 'Berildi'],
]

// Yangi buyurtma ovozi (fayl kerak emas)
function jiringla() {
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)()
    ;[[880, 0], [1320, 0.16]].forEach(([f, t]) => {
      const o = a.createOscillator(), g = a.createGain()
      o.type = 'sine'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, a.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.35)
      o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.4)
    })
  } catch { /* */ }
}

const qachon = (iso, now) => {
  const d = Math.round((Date.parse(iso) - now) / 60000)
  if (d > 0) return { t: `${d} daq qoldi`, cls: d <= 5 ? 'soon' : '' }
  if (d === 0) return { t: 'hozir', cls: 'soon' }
  return { t: `${-d} daq kechikdi`, cls: 'late' }
}

export default function Buyurtmalar({ baza, d, setD, filial, filiallar, admin, toast }) {
  const [l, setL] = useState(null)
  const [ovoz, setOvoz] = useState(() => localStorage.getItem('clp_ovoz') !== '0')
  const [yangiId, setYangiId] = useState(new Set())
  const [tab, setTab] = useState('yangi')
  const [now, setNow] = useState(Date.now())
  const [band, setBand] = useState(0)
  const ovozRef = useRef(ovoz); ovozRef.current = ovoz
  const tasdiq = useTasdiq()

  const ol = () => baza.bugungi().then(setL).catch((e) => toast(e.message))
  useEffect(() => {
    ol()
    const off = baza.obuna(({ tur, o }) => {
      if (tur === 'stop') return
      setL((x) => {
        if (!x || !o) return x
        const bor = x.some((y) => y.id === o.id)
        return bor ? x.map((y) => (y.id === o.id ? { ...y, ...o } : y)) : [...x, o]
      })
      if (tur === 'yangi') {
        if (ovozRef.current) jiringla()
        setYangiId((s) => new Set([...s, o.id]))
        setTimeout(() => setYangiId((s) => { const n = new Set(s); n.delete(o.id); return n }), 6000)
        document.title = `● #${o.raqam} yangi buyurtma`
        setTimeout(() => { document.title = 'Coffee Land — panel' }, 5000)
      }
    })
    const t = setInterval(() => setNow(Date.now()), 20000)
    return () => { off(); clearInterval(t) }
  }, [baza])

  const korinadi = useMemo(() => (l || []).filter((o) => !filial || o.filial_id === filial.id), [l, filial])
  const ustun = (h) => korinadi.filter((o) => o.holat === h).sort((a, b) => Date.parse(a.olish_vaqti || a.created_at) - Date.parse(b.olish_vaqti || b.created_at))
  const berildi = korinadi.filter((o) => o.holat === 'berildi')
  const tushum = berildi.reduce((a, o) => a + o.jami, 0)
  const filNom = (id) => filiallar.find((f) => f.id === id)?.nomi || ''

  const ozgartir = async (o, holat) => {
    setBand(o.id)
    const eski = o.holat
    setL((x) => x.map((y) => (y.id === o.id ? { ...y, holat } : y)))
    try { await baza.holat(o.id, holat) } catch (e) { setL((x) => x.map((y) => (y.id === o.id ? { ...y, holat: eski } : y))); toast(e.message) } finally { setBand(0) }
  }
  const bekor = async (o) => { if (await tasdiq(`#${o.raqam} buyurtmani bekor qilasizmi? Mijozga xabar boradi.`, 'Bekor qilish')) ozgartir(o, 'bekor') }

  const pauza = async (v) => {
    if (!filial) return
    try { await baza.filialQabul(filial.id, v); setD((x) => ({ ...x, filiallar: x.filiallar.map((f) => (f.id === filial.id ? { ...f, qabul_ochiq: v } : f)) })); toast(v ? `${filial.nomi}: buyurtma qabul qilinmoqda` : `${filial.nomi}: pauza — yangi buyurtma olinmaydi`) } catch (e) { toast(e.message) }
  }

  if (!l) return <div className="skl" />
  return (
    <>
      <div className="bar">
        <div className="kpis mini">
          <div><b>{ustun('yangi').length}</b><span>yangi</span></div>
          <div><b>{ustun('tayyorlanmoqda').length}</b><span>jarayonda</span></div>
          <div><b>{ustun('tayyor').length}</b><span>tayyor</span></div>
          <div><b>{berildi.length}</b><span>bugun berildi</span></div>
          <div><b>{som(tushum)}</b><span>bugungi tushum</span></div>
        </div>
        <div className="bar-r">
          {filial ? (
            <label className="sw"><Toggle on={filial.qabul_ochiq !== false} onChange={pauza} label="Buyurtma qabul qilish" /><span>{filial.qabul_ochiq !== false ? 'Qabul ochiq' : 'Pauza'}</span></label>
          ) : admin && <span className="hint">Pauza uchun filialni tanlang</span>}
          <button className={'ib lg' + (ovoz ? ' on' : '')} onClick={() => { const v = !ovoz; setOvoz(v); localStorage.setItem('clp_ovoz', v ? '1' : '0'); if (v) jiringla() }} aria-label={ovoz ? 'Ovozni o‘chirish' : 'Ovozni yoqish'} title="Yangi buyurtma ovozi"><ISound on={ovoz} /></button>
        </div>
      </div>
      {filial?.qabul_ochiq === false && <p className="warnbar">{filial.nomi} pauzada — mijozlar yangi buyurtma bera olmaydi.</p>}

      <div className="ust-tabs">{USTUN.map(([h]) => <button key={h} className={tab === h ? 'on' : ''} onClick={() => setTab(h)}>{{ yangi: 'Yangi', tayyorlanmoqda: 'Jarayonda', tayyor: 'Tayyor' }[h]} <i>{ustun(h).length}</i></button>)}</div>
      <div className="board">
        {USTUN.map(([h, t, keyingi, tugma]) => (
          <section key={h} className={'col c-' + h + (tab === h ? ' act' : '')} aria-label={t}>
            <h2>{t} <i>{ustun(h).length}</i></h2>
            {!ustun(h).length && <Bosh>{h === 'yangi' ? 'Yangi buyurtma kelsa, shu yerda paydo bo‘ladi va ovoz chiqadi' : 'Bo‘sh'}</Bosh>}
            {ustun(h).map((o) => {
              const q = o.olish_vaqti ? qachon(o.olish_vaqti, now) : null
              return (
                <article key={o.id} className={'ord' + (yangiId.has(o.id) ? ' fresh' : '') + (q?.cls === 'late' && h !== 'tayyor' ? ' late' : '')}>
                  <div className="ord-h">
                    <b className="ord-n">#{o.raqam}</b>
                    <span className="ord-t"><IClock size={15} /> {o.olib_ketish || '—'}</span>
                    {q && h !== 'tayyor' && <span className={'ord-q ' + q.cls}>{q.t}</span>}
                    {!filial && <span className="tag sm">{filNom(o.filial_id)}</span>}
                  </div>
                  <ul className="ord-l">
                    {o.qatorlar.map((x, k) => <li key={k}><b>{x.soni}×</b> {x.nomi}{x.qism?.length ? <em> · {x.qism.join(', ')}</em> : null}</li>)}
                  </ul>
                  {o.izoh && <p className="ord-iz">“{o.izoh}”</p>}
                  <div className="ord-m">
                    <span>{o.ism} · <a href={'tel:' + o.telefon.replace(/[^\d+]/g, '')}><IPhone size={13} /> {o.telefon}</a></span>
                    <b>{som(o.jami)}</b>
                  </div>
                  <div className="ord-a">
                    <button className={'b' + (h === 'tayyor' ? ' ok' : '')} disabled={band === o.id} onClick={() => ozgartir(o, keyingi)}>{tugma}</button>
                    {h !== 'tayyor' && <button className="b ghost sm" disabled={band === o.id} onClick={() => bekor(o)}>Bekor</button>}
                  </div>
                </article>
              )
            })}
          </section>
        ))}
      </div>
      {baza.namuna && <p className="hint c">Namunada har ~40 soniyada yangi buyurtma keladi — ovoz va belgi shunday ishlaydi.</p>}
    </>
  )
}
