import { useEffect, useRef, useState } from 'react'
import { menyuOl, menyuKesh, buyurtmaBer, buyurtmalarim, men, NAMUNA } from './api'
import { tg, ls, som, qatorHisob, haptic, hapticOk } from './utils'
import BottomNav from './components/BottomNav'
import { RasmUslub } from './components/ProductImage'
import { ICart, INext } from './components/Icons'
import Splash from './screens/Splash'
import Home from './screens/Home'
import Detail from './screens/Detail'
import Cart from './screens/Cart'
import Success from './screens/Success'
import Profile from './screens/Profile'
import Favorites from './screens/Favorites'
import Barista from './screens/Barista'
import Admin from './screens/Admin'

const kalit = (q) => [q.id, q.hajm_id, [...(q.qoshimcha_ids || [])].sort().join('.'), q.shakar_id].join('|')

export default function App() {
  const [menyu, setMenyu] = useState(menyuKesh)
  const [xato, setXato] = useState('')
  const [joy, setJoy] = useState(ls.get('cl_seen', false) ? 'home' : 'splash')
  const [oldingi, setOldingi] = useState('home')
  const [detal, setDetal] = useState(null)
  const [raqam, setRaqam] = useState(null)
  const [savat, setSavat] = useState(() => ls.get('cl_savat', []))
  const [fav, setFav] = useState(() => ls.get('cl_fav', []))
  const [rol, setRol] = useState('')
  const [faol, setFaol] = useState({ soni: 0, tayyor: false })
  const [toastT, setToastT] = useState('')
  const [uslubTanlov, setUslubTanlov] = useState(() => ls.get('cl_uslub', ''))
  const holatlar = useRef({})
  const toastTimer = useRef(0)
  const user = tg?.initDataUnsafe?.user

  const toast = (t) => { setToastT(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToastT(''), 2600) }

  // Ishga tushish
  useEffect(() => {
    try {
      tg?.ready(); tg?.expand()
      tg?.setHeaderColor?.('#fbf1e4'); tg?.setBackgroundColor?.('#fbf1e4')
      tg?.disableVerticalSwipes?.()
    } catch { /* eski Telegram versiyasi */ }
    menyuOl().then(setMenyu).catch((e) => setXato(e.message))
    men().then((r) => setRol(r.rol || '')).catch(() => {})
  }, [])

  useEffect(() => ls.set('cl_savat', savat), [savat])
  useEffect(() => ls.set('cl_fav', fav), [fav])

  // Faol buyurtmalarni kuzatish: "tayyor" bo'lsa xabar
  const buyurtmaYangila = (l) => {
    let tayyor = false
    l.forEach((o) => {
      const k = o.id ?? o.raqam
      if (holatlar.current[k] && holatlar.current[k] !== 'tayyor' && o.holat === 'tayyor') { toast(`#${o.raqam} tayyor! Olib ketishingiz mumkin`); hapticOk() }
      holatlar.current[k] = o.holat
      if (o.holat === 'tayyor') tayyor = true
    })
    setFaol({ soni: l.filter((o) => ['yangi', 'tayyorlanmoqda', 'tayyor'].includes(o.holat)).length, tayyor })
  }
  useEffect(() => {
    const ol = () => buyurtmalarim().then(buyurtmaYangila).catch(() => {})
    ol(); const t = setInterval(ol, 15000)
    return () => clearInterval(t)
  }, [])

  // Telegram "Orqaga" tugmasi
  const orqaga = () => { setJoy(joy === 'admin' ? 'barista' : joy === 'detail' ? oldingi : joy === 'cart' && oldingi !== 'cart' ? oldingi : 'home') }
  useEffect(() => {
    const bb = tg?.BackButton
    if (!bb) return
    const kerak = ['detail', 'cart', 'success', 'admin'].includes(joy)
    kerak ? bb.show() : bb.hide()
    bb.onClick(orqaga)
    return () => bb.offClick(orqaga)
  }, [joy, oldingi])

  const go = (k) => { if (k === 'orders') k = 'profil'; haptic(); if (joy !== 'detail') setOldingi(joy); setJoy(k); window.scrollTo(0, 0) }
  const och = (p) => { haptic(); setOldingi(joy); setDetal(p); setJoy('detail'); window.scrollTo(0, 0) }
  const qosh = (q) => {
    const k = kalit(q)
    setSavat((s) => s.some((x) => x.key === k) ? s.map((x) => x.key === k ? { ...x, soni: Math.min(20, x.soni + q.soni) } : x) : [...s, { ...q, key: k }])
    hapticOk()
  }
  const tezQosh = (p) => {
    const hajm = menyu.qoshimchalar.find((x) => x.guruh === 'hajm')
    qosh({ id: p.id, soni: 1, hajm_id: p.tanlov && hajm ? hajm.id : null, qoshimcha_ids: [], shakar_id: null })
    toast(p.nomi + ' savatga qo‘shildi')
  }
  const setSoni = (key, n) => setSavat((s) => n < 1 ? s.filter((x) => x.key !== key) : s.map((x) => x.key === key ? { ...x, soni: Math.min(20, n) } : x))
  // Admin paneldan yangi rasm kelganda menyuni shu zahoti yangilash
  const rasmYangila = (id, rasm) => setMenyu((m) => ({ ...m, mahsulotlar: m.mahsulotlar.map((x) => (x.id === id ? { ...x, rasm, rasm_fonsiz: '' } : x)) }))
  const takrorla = (o) => { o.savat.forEach((q) => qosh({ ...q })); toast('Buyurtma savatga qo‘shildi'); go('cart') }
  const favAlmash = (id) => { haptic(); setFav((f) => f.includes(id) ? f.filter((x) => x !== id) : [...f, id]) }

  async function buyurtma(f) {
    const r = await buyurtmaBer({ ...f, savat: savat.map(({ id, soni, hajm_id, qoshimcha_ids, shakar_id }) => ({ id, soni, hajm_id, qoshimcha_ids, shakar_id })) }, menyu)
    holatlar.current[r.id ?? r.raqam] = 'yangi'
    setSavat([]); setRaqam(r.raqam); setJoy('success'); hapticOk()
    buyurtmalarim().then(buyurtmaYangila).catch(() => {})
  }

  if (!menyu) {
    return <div className="loading">{xato ? <><p>Menyu yuklanmadi</p><small>{xato}</small><button className="btn" onClick={() => location.reload()}>Qayta urinish</button></> : <div className="spin" />}</div>
  }

  const savatSoni = savat.reduce((a, x) => a + x.soni, 0)
  const savatJami = savat.reduce((a, q) => a + (qatorHisob(q, menyu)?.summa || 0), 0)
  const uslub = uslubTanlov || menyu.kafe.rasm_uslubi || 'asl'
  const panel = ['home', 'fav'].includes(joy) && savatSoni > 0
  const uslubAlmash = () => { const u = uslub === 'asl' ? 'fonsiz' : 'asl'; setUslubTanlov(u); ls.set('cl_uslub', u) }
  const barista = rol === 'admin' || rol === 'barista'
  const admin = rol === 'admin'
  const p = { menyu, user, fav, onFav: favAlmash, onOpen: och, onQuick: tezQosh, onGo: go, toast }

  return (
    <RasmUslub.Provider value={uslub}>
    <div className={`app ${uslub}${panel ? ' has-bar' : ''}`}>
      {NAMUNA && joy !== 'splash' && (
        <div className="demo-strip">
          <span>Namuna rejimi — ma’lumot shu qurilmada</span>
          <button onClick={uslubAlmash}>Rasm: {uslub === 'asl' ? 'asl fon' : 'fonsiz'} ⇄</button>
        </div>
      )}
      {joy === 'splash' && <Splash menyu={menyu} onStart={() => { ls.set('cl_seen', true); go('home') }} />}
      {joy === 'home' && <Home {...p} tayyorBor={faol.tayyor} />}
      {joy === 'detail' && detal && <Detail p={detal} menyu={menyu} savatSoni={savatSoni} onBack={orqaga} onGo={go} onAdd={(q) => { qosh(q); toast(detal.nomi + ' savatga qo‘shildi'); setJoy(oldingi) }} />}
      {joy === 'cart' && <Cart menyu={menyu} savat={savat} setSoni={setSoni} onBack={orqaga} onGo={go} onOrder={buyurtma} user={user} />}
      {joy === 'success' && <Success raqam={raqam} menyu={menyu} onGo={go} />}
      {joy === 'profil' && <Profile user={user} menyu={menyu} onGo={go} onUpdate={buyurtmaYangila} onRepeat={takrorla} />}
      {joy === 'fav' && <Favorites {...p} />}
      {joy === 'barista' && barista && <Barista toast={toast} onAdmin={admin ? () => go('admin') : null} />}
      {joy === 'admin' && admin && <Admin menyu={menyu} onRasm={rasmYangila} onBack={() => go('barista')} toast={toast} />}
      {panel && (
        <button className="cartbar" key={savatSoni} onClick={() => go('cart')}>
          <span className="cb-i"><ICart size={20} /><i>{savatSoni}</i></span>
          <span className="cb-t"><b>Savatga o‘tish</b><small>{savatSoni} ta mahsulot</small></span>
          <b className="cb-s">{som(savatJami)}</b>
          <INext size={18} />
        </button>
      )}
      {['home', 'cart', 'profil', 'fav', 'barista', 'admin'].includes(joy) && (
        <BottomNav joy={joy} onGo={go} savatSoni={savatSoni} faolSoni={faol.soni} barista={barista} />
      )}
      {toastT && <div className="toast" role="status">{toastT}</div>}
    </div>
    </RasmUslub.Provider>
  )
}
