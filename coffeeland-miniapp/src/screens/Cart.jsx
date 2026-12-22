import { useEffect, useState } from 'react'
import ProductImage from '../components/ProductImage'
import { IBack, IPlus, IMinus, IClock } from '../components/Icons'
import { som, qatorHisob, tg, ls, haptic, tgIsm, raqamSora } from '../utils'

export default function Cart({ menyu, savat, setSoni, onBack, onGo, onOrder, user }) {
  const saqlangan = ls.get('cl_forma', {})
  const [f, setF] = useState({
    ism: saqlangan.ism || tgIsm(user) || '',
    telefon: saqlangan.telefon || '+998 ',
    olib_ketish: menyu.olib_ketish[0],
    tolov: menyu.tolov[0],
    izoh: '',
  })
  const [yuk, setYuk] = useState(false)
  const [xato, setXato] = useState('')
  const set = (o) => setF((x) => ({ ...x, ...o }))

  const qatorlar = savat.map((q) => ({ q, h: qatorHisob(q, menyu) })).filter((x) => x.h)
  const jami = qatorlar.reduce((a, x) => a + x.h.summa, 0)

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
    if (f.ism.trim().length < 2) return setXato('Ismingizni yozing')
    if (f.telefon.replace(/\D/g, '').length < 12) return setXato('Telefon raqamni to‘liq yozing')
    if (!menyu.kafe.qabul_ochiq) return setXato('Hozir buyurtma qabul qilinmayapti')
    setYuk(true)
    try {
      // Bot "tayyor" xabarini yubora olishi uchun (foydalanuvchi botga hali yozmagan bo'lsa)
      if (tg?.initDataUnsafe?.user?.allows_write_to_pm === false && tg.requestWriteAccess) {
        await new Promise((ok) => { try { tg.requestWriteAccess(() => ok()) } catch { ok() } })
      }
      ls.set('cl_forma', { ism: f.ism.trim(), telefon: f.telefon.trim() })
      await onOrder({ ...f, ism: f.ism.trim(), telefon: f.telefon.trim(), izoh: f.izoh.trim() })
    } catch (e) {
      setXato(e.message || 'Xatolik, qayta urinib ko‘ring')
    } finally { setYuk(false) }
  }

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
          {qatorlar.map(({ q, h }) => (
            <div className="line" key={q.key}>
              <div className="line-img"><ProductImage p={h.p} /></div>
              <div className="line-t">
                <b>{h.p.nomi}</b>
                <small>{h.qism.join(', ') || h.p.hajm}</small>
                <span className="price">{som(h.summa)}</span>
              </div>
              <div className="qty sm">
                <button className="qb" onClick={() => { haptic(); setSoni(q.key, q.soni - 1) }} aria-label="Kamaytirish"><IMinus size={16} /></button>
                <span>{q.soni}</span>
                <button className="qb" onClick={() => { haptic(); setSoni(q.key, q.soni + 1) }} aria-label="Ko‘paytirish"><IPlus size={16} /></button>
              </div>
            </div>
          ))}

          <div className="box">
            <div className="lbl first"><IClock size={18} /> Qachon olib ketasiz?</div>
            <div className="opts">{menyu.olib_ketish.map((t) => <button key={t} className={'opt' + (f.olib_ketish === t ? ' on' : '')} onClick={() => set({ olib_ketish: t })}>{t}</button>)}</div>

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
          <button className="btn big" disabled={yuk} onClick={yubor}>{yuk ? 'Yuborilmoqda…' : 'Buyurtma berish'}</button>
        </>
      )}
    </div>
  )
}
