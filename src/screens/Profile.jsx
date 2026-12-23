import { useEffect, useState } from 'react'
import { buyurtmalarim, mijozSaqla, NAMUNA } from '../api'
import { ls, tgIsm, raqamSora, tg } from '../utils'
import { Ticket } from './Orders'
import { ICup, IPin } from '../components/Icons'

const FAOL = ['yangi', 'tayyorlanmoqda', 'tayyor']

// Profil: foydalanuvchi, bonus karta, faol buyurtma va buyurtmalar tarixi
export default function Profile({ user, menyu, onGo, onUpdate, onRepeat }) {
  const [l, setL] = useState(null)
  const [xato, setXato] = useState('')
  useEffect(() => {
    let tirik = true
    const ol = () => buyurtmalarim().then((r) => { if (tirik) { setL(r); setXato(''); onUpdate?.(r) } }).catch((e) => tirik && setXato(e.message))
    ol()
    const t = setInterval(ol, 8000) // Supabase'da bu real vaqt obunasi bilan almashadi
    return () => { tirik = false; clearInterval(t) }
  }, [])

  const [forma, setForma] = useState(() => ls.get('cl_forma', {}))
  const [tahrir, setTahrir] = useState(null) // { ism, telefon } — tahrirlash ochiq bo'lsa
  const ism = forma.ism || tgIsm(user) || 'Mehmon'
  const izoh = forma.telefon || (user?.username ? '@' + user.username : 'Telefon raqam kiritilmagan')
  const saqla = () => {
    const f = { ...forma, ism: tahrir.ism.trim() || tgIsm(user), telefon: tahrir.telefon.trim() }
    ls.set('cl_forma', f); setForma(f); setTahrir(null)
    mijozSaqla(f.ism, f.telefon).catch(() => {}) // serverda ham yangilanadi
  }
  const faol = (l || []).filter((o) => FAOL.includes(o.holat))
  const tarix = (l || []).filter((o) => !FAOL.includes(o.holat))
  const har = Number(menyu.kafe.bonus_har) || 0
  const shtamp = har ? (l || []).filter((o) => o.holat === 'berildi').length % har : 0

  return (
    <div className="scr">
      <div className="ttl"><b>Profil</b></div>

      <div className="prof">
        <div className="ava">{user?.photo_url ? <img src={user.photo_url} alt="" /> : ism[0].toUpperCase()}</div>
        <div className="prof-t"><b>{ism}</b><small>{izoh}</small></div>
        {!tahrir && <button className="btn sm ghost" onClick={() => setTahrir({ ism, telefon: forma.telefon || '+998 ' })}>O‘zgartirish</button>}
      </div>
      {tahrir && (
        <div className="box prof-ed">
          <div className="lbl first">Ism</div>
          <input className="inp" value={tahrir.ism} onChange={(e) => setTahrir({ ...tahrir, ism: e.target.value })} autoComplete="name" />
          <div className="lbl">Telefon</div>
          <input className="inp" value={tahrir.telefon} onChange={(e) => setTahrir({ ...tahrir, telefon: e.target.value })} inputMode="tel" autoComplete="tel" />
          {tg?.requestContact && tg?.initData && <button className="link" onClick={() => raqamSora().then((t) => t && setTahrir((x) => ({ ...x, telefon: t })))}>Telegram’dagi raqamni olish</button>}
          <div className="prof-btn"><button className="btn" onClick={saqla}>Saqlash</button><button className="link" onClick={() => setTahrir(null)}>Bekor</button></div>
        </div>
      )}

      {har > 0 && (
        <div className="bonus">
          <div className="bonus-h"><b>Sodiqlik kartasi</b><small>Har {har}-buyurtma — bitta ichimlik sovg‘a{NAMUNA ? ' (namuna)' : ''}</small></div>
          <div className="stamps">
            {Array.from({ length: har }, (_, k) => <span key={k} className={k < shtamp ? 'on' : ''}>{k < shtamp ? <ICup size={18} /> : k + 1}</span>)}
          </div>
          <small>{shtamp === 0 && (l || []).some((o) => o.holat === 'berildi') ? 'Karta to‘ldi — keyingi ichimlik sovg‘a! Kassada shu ekranni ko‘rsating.' : `Sovg‘agacha yana ${har - shtamp} ta buyurtma`}</small>
        </div>
      )}

      {xato && <p className="err">{xato}</p>}
      {l === null && !xato && <div className="empty">Yuklanmoqda…</div>}

      {faol.length > 0 && <>
        <h3 className="sub">Faol buyurtma</h3>
        {faol.map((o) => <Ticket key={o.id ?? o.raqam} o={o} />)}
      </>}

      {l && <h3 className="sub">Buyurtmalarim</h3>}
      {l && !l.length && (
        <div className="empty big-empty"><p>Hali buyurtma yo‘q</p><button className="btn" onClick={() => onGo('home')}>Menyuga o‘tish</button></div>
      )}
      {l && l.length > 0 && !tarix.length && <p className="note">Tugagan buyurtmalar shu yerda turadi.</p>}
      {tarix.map((o) => (
        <Ticket key={o.id ?? o.raqam} o={o}>
          {o.savat?.length > 0 && <button className="btn sm ghost rep" onClick={() => onRepeat(o)}>Takrorlash</button>}
        </Ticket>
      ))}

      {(menyu.filiallar?.length ? menyu.filiallar : [{ nomi: '', manzil: menyu.kafe.manzil, ish_vaqti: menyu.kafe.ish_vaqti }]).map((f, k) => (
        <p key={k} className="note center"><IPin size={15} /> {[f.nomi, f.manzil, f.ish_vaqti].filter(Boolean).join(' · ')}</p>
      ))}
    </div>
  )
}
