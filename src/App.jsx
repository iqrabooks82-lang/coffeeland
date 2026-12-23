import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { menyuOl, menyuKesh, buyurtmaBer, buyurtmalarim, men, NAMUNA } from './api'
import { tg, ls, som, qatorHisob, haptic, hapticOk } from './utils'
import BottomNav from './components/BottomNav'
import { RasmUslub } from './components/ProductImage'
import { ICart, INext } from './components/Icons'
import Intro from './components/Intro'
import FilialSheet from './components/FilialSheet'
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

function SplashOtkaz({ onGo }) { useEffect(() => { onGo('home') }, []); return null }

export default function App() {
  const [menyu, setMenyu] = useState(menyuKesh)
  const [xato, setXato] = useState('')
  const [joy, setJoy] = useState('splash')
  const [oldingi, setOldingi] = useState('home')
  const [detal, setDetal] = useState(null)
  const [natija, setNatija] = useState(null)
  const [intro, setIntro] = useState(true)
  const [kirdi, setKirdi] = useState(false)
  const [filialId, setFilialId] = useState(() => ls.get('cl_filial', null))
  const [filSheet, setFilSheet] = useState(false)
  const filSoraldi = useRef(false)
  const [savat, setSavat] = useState(() => ls.get('cl_savat', []))
  const [fav, setFav] = useState(() => ls.get('cl_fav', []))
  const [rol, setRol] = useState('')
  const [faol, setFaol] = useState({ soni: 0, tayyor: false, berildi: 0 })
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
    setFaol({ soni: l.filter((o) => ['yangi', 'tayyorlanmoqda', 'tayyor'].includes(o.holat)).length, tayyor, berildi: l.filter((o) => o.holat === 'berildi').length })
  }
  useEffect(() => {
    const ol = () => buyurtmalarim().then(buyurtmaYangila).catch(() => {})
    ol(); const t = setInterval(ol, 15000)
    return () => clearInterval(t)
  }, [])

  // Filial: tanlangani, bitta bo'lsa o'zi; tugagan mahsulotlar shu filial bo'yicha
  const filiallar = menyu?.filiallar || []
  const filial = filiallar.find((f) => f.id === filialId) || (filiallar.length === 1 ? filiallar[0] : null)
  const tugagan = useMemo(() => new Set(filial?.tugagan || []), [filial])
  const bormi = useCallback((p) => p.mavjud !== false && !tugagan.has(p.id), [tugagan])
  const filialTanla = (id) => {
    const f = filiallar.find((x) => x.id === id)
    setFilialId(id); ls.set('cl_filial', id); setFilSheet(false); haptic()
    if (!f) return
    const yoq = savat.filter((q) => (f.tugagan || []).includes(q.id)).length
    toast(yoq ? `${f.nomi} tanlandi · savatdagi ${yoq} ta mahsulot bu filialda tugagan` : `${f.nomi} tanlandi`)
  }
  // Bir nechta filial bo'lsa va hali tanlanmagan — bosh sahifaga birinchi kirganda so'raladi
  useEffect(() => {
    if (intro || joy !== 'home' || filial || filiallar.length < 2 || filSoraldi.current) return
    filSoraldi.current = true
    const t = setTimeout(() => setFilSheet(true), 650)
    return () => clearTimeout(t)
  }, [intro, joy, filial, filiallar.length])

  // Telegram "Orqaga" tugmasi
  const orqaga = () => {
    if (filSheet) return setFilSheet(false)
    setJoy(joy === 'admin' ? 'barista' : joy === 'detail' ? oldingi : joy === 'cart' && oldingi !== 'cart' ? oldingi : 'home')
  }
  useEffect(() => {
    const bb = tg?.BackButton
    if (!bb) return
    const kerak = filSheet || ['detail', 'cart', 'success', 'admin'].includes(joy)
    kerak ? bb.show() : bb.hide()
    bb.onClick(orqaga)
    return () => bb.offClick(orqaga)
  }, [joy, oldingi, filSheet])

  const go = (k) => { if (k === 'orders') k = 'profil'; haptic(); if (joy !== 'detail') setOldingi(joy); setJoy(k); window.scrollTo(0, 0) }
  const och = (p) => { haptic(); setOldingi(joy); setDetal(p); setJoy('detail'); window.scrollTo(0, 0) }
  const qosh = (q) => {
    const k = kalit(q)
    setSavat((s) => s.some((x) => x.key === k) ? s.map((x) => x.key === k ? { ...x, soni: Math.min(20, x.soni + q.soni) } : x) : [...s, { ...q, key: k }])
    hapticOk()
  }
  const tezQosh = (p) => {
    if (!bormi(p)) return toast(`${p.nomi} ${filial ? filial.nomi + 'da ' : ''}tugagan`)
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
    setSavat([]); setNatija(r); setJoy('success'); hapticOk()
    buyurtmalarim().then(buyurtmaYangila).catch(() => {})
  }

  const introTugadi = () => { setIntro(false); setKirdi(true); setTimeout(() => setKirdi(false), 1600) }
  if (intro) return <Intro tayyor={!!menyu || !!xato} onDone={introTugadi} />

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
  const p = { menyu, user, fav, onFav: favAlmash, onOpen: och, onQuick: tezQosh, onGo: go, toast, bormi }
  const filOch = () => filiallar.length && setFilSheet(true)

  return (
    <RasmUslub.Provider value={uslub}>
    <div className={`app ${uslub}${panel ? ' has-bar' : ''}${kirdi ? ' kirdi' : ''}`}>
      {NAMUNA && joy !== 'splash' && (
        <div className="demo-strip">
          <span>Namuna rejimi — ma’lumot shu qurilmada</span>
          <button onClick={uslubAlmash}>Rasm: {uslub === 'asl' ? 'asl fon' : 'fonsiz'} ⇄</button>
        </div>
      )}
      {joy === 'splash' && (menyu.kirish?.length ? <Splash menyu={menyu} onStart={() => go('home')} /> : <SplashOtkaz onGo={go} />)}
      {joy === 'home' && <Home {...p} tayyorBor={faol.tayyor} berildi={faol.berildi} filial={filial} onFilial={filOch} />}
      {joy === 'detail' && detal && <Detail p={detal} menyu={menyu} savatSoni={savatSoni} onBack={orqaga} onGo={go} yoq={!bormi(detal)} filial={filial} onFilial={filOch} onAdd={(q) => { qosh(q); toast(detal.nomi + ' savatga qo‘shildi'); setJoy(oldingi) }} />}
      {joy === 'cart' && <Cart menyu={menyu} savat={savat} setSoni={setSoni} onBack={orqaga} onGo={go} onOrder={buyurtma} user={user} filial={filial} bormi={bormi} onFilial={filOch} />}
      {joy === 'success' && <Success natija={natija} menyu={menyu} filial={filiallar.find((f) => f.nomi === natija?.filial) || filial} onGo={go} />}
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
      {filSheet && <FilialSheet filiallar={filiallar} tanlangan={filial?.id} onTanla={filialTanla} onYop={() => setFilSheet(false)} />}
      {toastT && <div className="toast" role="status">{toastT}</div>}
    </div>
    </RasmUslub.Provider>
  )
}
