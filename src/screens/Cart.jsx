import { useEffect, useRef, useState } from 'react'
import ProductImage from '../components/ProductImage'
import { IBack, IPlus, IMinus, IClock, IPin, INext, ITrash } from '../components/Icons'
import { som, qatorHisob, tg, ls, haptic, tgIsm, raqamSora, filialHolat, qanchaKeyin } from '../utils'
import { vaqtlarOl } from '../api'

export default function Cart({ menyu, savat, setSoni, onBack, onGo, onOrder, user, filial, bormi, onFilial }) {
  const saqlangan = ls.get('cl_forma', {})
  const [f, setF] = useState({
    ism: saqlangan.ism || tgIsm(user) || '',
    telefon: saqlangan.telefon || '+998 ',
    tolov: menyu.tolov[0],
    izoh: '',
  })
  const [yuk, setYuk] = useState(false)
  const [xato, setXato] = useState('')
  const [vaqtlar, setVaqtlar] = useState(null) // null — yuklanmoqda
  const [vaqt, setVaqt] = useState('')
  const vaqtRef = useRef('')
  vaqtRef.current = vaqt
  const set = (o) => setF((x) => ({ ...x, ...o }))

  const qatorlar = savat.map((q) => ({ q, h: qatorHisob(q, menyu) })).filter((x) => x.h)
  const jami = qatorlar.reduce((a, x) => a + x.h.summa, 0)
  const tugagan = qatorlar.filter(({ h }) => !bormi(h.p))
  const fh = filialHolat(filial)

  // Olib ketish vaqtlari: ochilganda va har 30 soniyada yangilanadi (boshqalar band qilgan bo'lishi mumkin)
  const vaqtYangila = () => vaqtlarOl(filial, menyu).then((l) => {
    setVaqtlar(l)
    const tanlangan = l.find((x) => x.vaqt === vaqtRef.current)
    if (!tanlangan || tanlangan.band) {
      const birinchi = l.find((x) => !x.band)
      if (tanlangan?.band) setXato(`${tanlangan.soat} band bo‘lib qoldi — ${birinchi ? birinchi.soat + ' tanlandi' : 'boshqa vaqt yo‘q'}`)
      setVaqt(birinchi?.vaqt || '')
    }
  }).catch(() => setVaqtlar((v) => v || []))
  useEffect(() => {
    if (!filial || !savat.length) return
    setVaqtlar(null); setVaqt('')
    vaqtYangila()
    const t = setInterval(vaqtYangila, 30000)
    return () => clearInterval(t)
  }, [filial?.id, savat.length > 0])

  const raqamOl = () => raqamSora().then((t) => {
    if (!t) return
    set({ telefon: t })
    ls.set('cl_forma', { ...ls.get('cl_forma', {}), telefon: t })
  })
  // Raqam hali yo'q bo'lsa — savat birinchi ochilganda Telegram o'zi so'raydi (bir marta)
  useEffect(() => {
    if (saqlangan.telefon || !savat.length || ls.get('cl_tel_soraldi', false) || !tg?.initData) return
    ls.set('cl_tel_soraldi', true)
    raqamOl()
  }, [])
  const tgdan = (saqlangan.ism || tgIsm(user)) && !!tg?.initData

  async function yubor() {
    setXato('')
    if (!filial) { onFilial(); return setXato('Qaysi filialdan olishingizni tanlang') }
    if (tugagan.length) return setXato('Tugagan mahsulotlarni savatdan olib tashlang')
    if (!vaqt) return setXato('Olib ketish vaqtini tanlang')
    if (f.ism.trim().length < 2) return setXato('Ismingizni yozing')
    if (f.telefon.replace(/\D/g, '').length < 12) return setXato('Telefon raqamni to‘liq yozing')
    if (!menyu.kafe.qabul_ochiq || filial.qabul_ochiq === false) return setXato('Hozir buyurtma qabul qilinmayapti')
    setYuk(true)
    try {
      // Bot "tayyor" xabarini yubora olishi uchun (foydalanuvchi botga hali yozmagan bo'lsa)
      if (tg?.initDataUnsafe?.user?.allows_write_to_pm === false && tg.requestWriteAccess) {
        await new Promise((ok) => { try { tg.requestWriteAccess(() => ok()) } catch { ok() } })
      }
      ls.set('cl_forma', { ism: f.ism.trim(), telefon: f.telefon.trim() })
      await onOrder({ ...f, ism: f.ism.trim(), telefon: f.telefon.trim(), izoh: f.izoh.trim(), filial_id: filial.id, olish_vaqti: vaqt })
    } catch (e) {
      setXato(e.message || 'Xatolik, qayta urinib ko‘ring')
      if (/band|o‘tib ketdi|yopiq/.test(e.message || '')) vaqtYangila()
    } finally { setYuk(false) }
  }

  const bosh = vaqtlar?.filter((x) => !x.band) || []

  return (
    <div className="scr">
      <div className="ttl">
        <button className="circ" onClick={onBack} aria-label="Orqaga"><IBack /></button>
        <b>Savat</b><span className="ttl-sp" />
      </div>

      {!qatorlar.length ? (
        <div className="empty big-empty">
          <p>Savat hozircha bo‘sh</p>
          <button className="btn" onClick={() => onGo('home')}>Menyuga o‘tish</button>
        </div>
      ) : (
        <>
          {qatorlar.map(({ q, h }) => {
            const yoq = !bormi(h.p)
            return (
              <div className={'line' + (yoq ? ' off' : '')} key={q.key}>
                <div className="line-img"><ProductImage p={h.p} /></div>
                <div className="line-t">
                  <b>{h.p.nomi}</b>
                  {yoq ? <small className="line-x">{filial?.nomi}da tugagan</small> : <small>{h.qism.join(', ') || h.p.hajm}</small>}
                  <span className="price">{som(h.summa)}</span>
                </div>
                {yoq ? (
                  <button className="qb del" onClick={() => { haptic(); setSoni(q.key, 0) }} aria-label="Olib tashlash"><ITrash size={18} /></button>
                ) : (
                  <div className="qty sm">
                    <button className="qb" onClick={() => { haptic(); setSoni(q.key, q.soni - 1) }} aria-label="Kamaytirish"><IMinus size={16} /></button>
                    <span>{q.soni}</span>
                    <button className="qb" onClick={() => { haptic(); setSoni(q.key, q.soni + 1) }} aria-label="Ko‘paytirish"><IPlus size={16} /></button>
                  </div>
                )}
              </div>
            )
          })}

          <button className="fil fil-cart" onClick={onFilial}>
            <span className="fil-i"><IPin size={19} /></span>
            <span className="fil-t">
              <small>Qayerdan olasiz?</small>
              <b>{filial ? filial.nomi : 'Filialni tanlang'}</b>
              {filial?.manzil && <em>{filial.manzil}</em>}
            </span>
            {filial && <span className={'pill' + (fh.ok ? ' ok' : ' no')}>{fh.matn}</span>}
            <INext size={18} />
          </button>

          <div className="box">
            <div className="lbl first"><IClock size={18} /> Qachon olib ketasiz?</div>
            {!filial ? <p className="note">Avval filialni tanlang</p>
              : vaqtlar === null ? <div className="slots sk">{Array.from({ length: 5 }, (_, k) => <span key={k} />)}</div>
              : !vaqtlar.length ? <p className="note warn">Bugun boshqa vaqt qolmadi — ish vaqti {filial.ish_vaqti}</p>
              : <>
                <div className="slots" role="radiogroup" aria-label="Olib ketish vaqti">
                  {vaqtlar.map((x) => (
                    <button key={x.vaqt} role="radio" aria-checked={vaqt === x.vaqt} disabled={x.band}
                      className={'slot' + (vaqt === x.vaqt ? ' on' : '') + (x.band ? ' band' : '')}
                      onClick={() => { haptic(); setVaqt(x.vaqt); setXato('') }}>
                      <b>{x.soat}</b>
                      <small>{x.band ? 'band' : x.qoldi === 1 ? '1 joy qoldi' : x.vaqt === bosh[0]?.vaqt ? 'eng tez' : (new Date(x.vaqt) - Date.now() < 3600000 ? qanchaKeyin(x.vaqt) : 'bo‘sh')}</small>
                    </button>
                  ))}
                </div>
                <p className="note hint slot-izoh">Har 10 daqiqaga {filial.slot_sigim || 2} tagacha buyurtma — shunda hammasi o‘z vaqtida tayyor bo‘ladi</p>
              </>}

            <div className="lbl">Ismingiz</div>
            {tgdan && <p className="note hint">Telegram profilingizdan olindi — o‘zgartirishingiz mumkin</p>}
            <input className="inp" value={f.ism} onChange={(e) => set({ ism: e.target.value })} placeholder="Masalan, Aziz" autoComplete="name" />

            <div className="lbl">Telefon</div>
            <input className="inp" value={f.telefon} onChange={(e) => set({ telefon: e.target.value })} inputMode="tel" autoComplete="tel" />
            {tg?.requestContact && tg?.initData && <button className="link" onClick={raqamOl}>{f.telefon.replace(/\D/g, '').length >= 12 ? 'Telegram’dagi raqamni qayta olish' : 'Telegram’dagi raqamni olish'}</button>}

            <div className="lbl">Izoh</div>
            <textarea className="inp" value={f.izoh} onChange={(e) => set({ izoh: e.target.value })} placeholder="Masalan: qopqoq bilan, issiqroq" rows={2} />

            {menyu.tolov.length > 1 && <>
              <div className="lbl">To‘lov</div>
              <div className="opts">{menyu.tolov.map((t) => <button key={t} className={'opt' + (f.tolov === t ? ' on' : '')} onClick={() => set({ tolov: t })}>{t}</button>)}</div>
            </>}
          </div>

          <div className="sum"><span>Jami</span><span>{som(jami)}</span></div>
          {menyu.tolov.length === 1 && <p className="note center">To‘lov: {menyu.tolov[0]}</p>}
          {xato && <p className="err">{xato}</p>}
          <button className="btn big" disabled={yuk || tugagan.length > 0 || (!!filial && vaqtlar !== null && !bosh.length)} onClick={yubor}>
            {yuk ? 'Yuborilmoqda…' : tugagan.length ? 'Tugaganlarni olib tashlang' : vaqt && vaqtlar?.length ? `Buyurtma berish · ${vaqtlar.find((x) => x.vaqt === vaqt)?.soat || ''}` : 'Buyurtma berish'}
          </button>
        </>
      )}
    </div>
  )
}
