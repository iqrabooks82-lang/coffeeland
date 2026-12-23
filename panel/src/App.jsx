import { useEffect, useMemo, useRef, useState } from 'react'
import Logo from '../../src/components/Logo'
import { RasmAsos } from '../../src/components/ProductImage'
import { bazaOl, SOZLANGAN } from './db'
import { TasdiqProvider, IBoard, IBan, IChart, IMenu, ISlides, IStore, IGear, IOut } from './ui'
import Buyurtmalar from './pages/Buyurtmalar'
import Stop from './pages/Stop'
import Tahlil from './pages/Tahlil'
import Menyu from './pages/Menyu'
import Bannerlar from './pages/Bannerlar'
import Filiallar from './pages/Filiallar'
import Sozlamalar from './pages/Sozlamalar'

const NAMUNA_MAJBURIY = import.meta.env.VITE_NAMUNA === '1' || /[?&#]namuna/.test(location.href) || !SOZLANGAN
const BOLIMLAR = [
  ['buyurtmalar', 'Buyurtmalar', IBoard, 'barista'],
  ['stop', 'Stop-list', IBan, 'barista'],
  ['tahlil', 'Tahlil', IChart, 'admin'],
  ['menyu', 'Menyu', IMenu, 'admin'],
  ['bannerlar', 'Bannerlar', ISlides, 'admin'],
  ['filiallar', 'Filiallar', IStore, 'admin'],
  ['sozlamalar', 'Sozlamalar', IGear, 'admin'],
]

export default function App() {
  const [namuna, setNamuna] = useState(NAMUNA_MAJBURIY)
  const baza = useMemo(() => bazaOl(namuna), [namuna])
  const [men, setMen] = useState(undefined) // undefined — tekshirilmoqda, null — kirilmagan
  const [d, setD] = useState(null)
  const [xato, setXato] = useState('')
  const [sahifa, setSahifa] = useState(() => location.hash.replace('#', '').split('?')[0] || 'buyurtmalar')
  const [filialId, setFilialId] = useState(() => Number(localStorage.getItem('clp_filial')) || null)
  const [toastT, setToastT] = useState('')
  const tt = useRef(0)
  const toast = (t) => { setToastT(t); clearTimeout(tt.current); tt.current = setTimeout(() => setToastT(''), 2800) }

  const yukla = () => baza.hammasi().then(setD).catch((e) => setXato(e.message))
  const tekshir = () => baza.men().then((m) => { setMen(m); if (m) yukla() }).catch((e) => { setMen(null); setXato(e.message) })
  useEffect(() => { setMen(undefined); setD(null); tekshir() }, [baza])
  useEffect(() => { history.replaceState(null, '', '#' + sahifa) }, [sahifa])

  if (men === undefined) return <div className="yuk"><Logo /></div>
  if (!men) return <Kirish baza={baza} xato={xato} onKirdi={() => { setXato(''); tekshir() }} onNamuna={() => setNamuna(true)} />

  const admin = men.rol === 'admin'
  const bolimlar = BOLIMLAR.filter((b) => admin || b[3] === 'barista')
  const joriy = bolimlar.some((b) => b[0] === sahifa) ? sahifa : 'buyurtmalar'
  const filiallar = (d?.filiallar || []).filter((f) => f.faol !== false)
  // Barista — faqat o'z filiali; admin — tanlagani yoki hammasi
  const filial = admin ? filiallar.find((f) => f.id === filialId) || null : filiallar.find((f) => f.id === men.filial_id) || null
  const filialTanla = (id) => { setFilialId(id); localStorage.setItem('clp_filial', id || '') }
  const rolAlmash = async () => { baza.rolTanla(admin ? 'barista' : 'admin'); await tekshir(); toast(admin ? 'Barista ko‘rinishi (1-filial)' : 'Admin ko‘rinishi') }
  const p = { baza, d, setD, yukla, men, admin, filial, filiallar, toast, onGo: setSahifa }

  return (
    <RasmAsos.Provider value={import.meta.env.VITE_RASM_ASOS || ''}>
    <TasdiqProvider>
      <div className="sh">
        <aside className="side">
          <div className="brand"><Logo /><div><b>Coffee Land</b><small>{admin ? 'Admin panel' : 'Barista paneli'}</small></div></div>
          <nav className="snav">
            {bolimlar.map(([k, t, I]) => <button key={k} className={joriy === k ? 'on' : ''} onClick={() => setSahifa(k)} aria-current={joriy === k ? 'page' : undefined}><I size={20} /><span>{t}</span></button>)}
          </nav>
          <div className="side-f">
            {baza.namuna && <button className="b sm ghost w" onClick={rolAlmash}>{admin ? 'Barista sifatida ko‘rish' : 'Admin sifatida ko‘rish'}</button>}
            {baza.namuna && SOZLANGAN && import.meta.env.VITE_NAMUNA !== '1' && <button className="b sm w" onClick={() => { location.href = location.pathname + '#buyurtmalar' }}>Haqiqiy panelga qaytish</button>}
            <div className="me"><span className="me-a">{(men.ism || '?')[0]}</span><div><b>{men.ism}</b><small>{men.email}</small></div>
              {!baza.namuna && <button className="ib" onClick={async () => { await baza.chiqish(); setMen(null) }} aria-label="Chiqish" title="Chiqish"><IOut size={18} /></button>}
            </div>
          </div>
        </aside>
        <main className="main">
          <header className="top">
            <h1>{bolimlar.find((b) => b[0] === joriy)?.[1]}</h1>
            {baza.namuna && <span className="nm" title="Ma’lumotlar soxta, brauzerda saqlanadi">Namuna</span>}
            <div className="top-r">
              {admin && filiallar.length > 1 && joriy !== 'filiallar' && joriy !== 'sozlamalar' && (
                <select className="sel" value={filial?.id || ''} onChange={(e) => filialTanla(Number(e.target.value) || null)} aria-label="Filial">
                  <option value="">Hamma filiallar</option>
                  {filiallar.map((f) => <option key={f.id} value={f.id}>{f.nomi}</option>)}
                </select>
              )}
              {!admin && filial && <span className="tag">{filial.nomi}</span>}
            </div>
          </header>
          {xato && <p className="err">{xato}</p>}
          {!d ? <div className="yuk ichki"><Logo /></div> : (
            <div className="pg" key={joriy}>
              {joriy === 'buyurtmalar' && <Buyurtmalar {...p} />}
              {joriy === 'stop' && <Stop {...p} />}
              {joriy === 'tahlil' && <Tahlil {...p} />}
              {joriy === 'menyu' && <Menyu {...p} />}
              {joriy === 'bannerlar' && <Bannerlar {...p} />}
              {joriy === 'filiallar' && <Filiallar {...p} />}
              {joriy === 'sozlamalar' && <Sozlamalar {...p} />}
            </div>
          )}
        </main>
        <nav className="bnav">
          {bolimlar.slice(0, admin ? 5 : 2).map(([k, t, I]) => <button key={k} className={joriy === k ? 'on' : ''} onClick={() => setSahifa(k)}><I size={21} /><span>{t}</span></button>)}
          {admin && <button className={['filiallar', 'sozlamalar'].includes(joriy) ? 'on' : ''} onClick={() => setSahifa(joriy === 'filiallar' ? 'sozlamalar' : 'filiallar')}><IGear size={21} /><span>Boshqa</span></button>}
        </nav>
        {toastT && <div className="toast" role="status">{toastT}</div>}
      </div>
    </TasdiqProvider>
    </RasmAsos.Provider>
  )
}

function Kirish({ baza, xato, onKirdi, onNamuna }) {
  const [email, setEmail] = useState('')
  const [parol, setParol] = useState('')
  const [yuk, setYuk] = useState(false)
  const [x, setX] = useState('')
  const yubor = async (e) => {
    e.preventDefault(); setX(''); setYuk(true)
    try { await baza.kirish(email.trim(), parol); onKirdi() } catch (er) { setX(er.message) } finally { setYuk(false) }
  }
  return (
    <div className="kir">
      <form className="kir-k" onSubmit={yubor}>
        <Logo />
        <h1>Coffee Land</h1>
        <p>Barista va admin paneli</p>
        <label className="fld"><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
        <label className="fld"><span>Parol</span><input type="password" value={parol} onChange={(e) => setParol(e.target.value)} autoComplete="current-password" required /></label>
        {(x || xato) && <p className="err">{x || xato}</p>}
        <button className="b w big" disabled={yuk}>{yuk ? 'Kirilmoqda…' : 'Kirish'}</button>
        <button type="button" className="lnk" onClick={onNamuna}>Namuna rejimida ko‘rish</button>
      </form>
    </div>
  )
}
