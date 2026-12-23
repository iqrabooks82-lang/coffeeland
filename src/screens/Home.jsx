import { useEffect, useMemo, useRef, useState } from 'react'
import ProductCard from '../components/ProductCard'
import ProductImage from '../components/ProductImage'
import Carousel from '../components/Carousel'
import { IBell, ISearch, IFilter, IClose, IPin, INext } from '../components/Icons'
import { asosiyNarx, filialHolat } from '../utils'

const TARTIB = ['Standart', 'Arzonidan', 'Qimmatidan']

export default function Home({ menyu, user, fav, onFav, onOpen, onQuick, onGo, tayyorBor, toast, filial, bormi, onFilial, berildi = 0 }) {
  const [kat, setKat] = useState(0)
  const [q, setQ] = useState('')
  const [izla, setIzla] = useState(false)
  const [sort, setSort] = useState(0)
  const inp = useRef(null)

  useEffect(() => { if (izla) inp.current?.focus() }, [izla])
  const yop = () => { setIzla(false); setQ('') }

  const list = useMemo(() => {
    let l = menyu.mahsulotlar.filter((p) => (!kat || p.kategoriya_id === kat) && p.nomi.toLowerCase().includes(q.trim().toLowerCase()))
    if (sort) l = [...l].sort((a, b) => (asosiyNarx(a) - asosiyNarx(b)) * (sort === 1 ? 1 : -1))
    // tugaganlar oxirida
    return [...l.filter(bormi), ...l.filter((p) => !bormi(p))]
  }, [menyu, kat, q, sort, bormi])

  const promoP = menyu.promo && menyu.mahsulotlar.find((m) => m.id === menyu.promo.mahsulot_id)
  const ism = user?.first_name || 'Mehmon'
  const h = filialHolat(filial)
  const kopFilial = (menyu.filiallar?.length || 0) > 1

  return (
    <div className="scr">
      <header className="hd">
        <div className="ava">{user?.photo_url ? <img src={user.photo_url} alt="" /> : ism[0].toUpperCase()}</div>
        <div className="hd-t"><small>Xush kelibsiz,</small><b>{ism}</b></div>
        <button className={'circ' + (izla ? ' on' : '')} onClick={() => (izla ? yop() : setIzla(true))} aria-label={izla ? 'Qidiruvni yopish' : 'Qidirish'} aria-expanded={izla}>
          {izla ? <IClose /> : <ISearch />}
        </button>
        <button className="circ" onClick={() => onGo('profil')} aria-label="Buyurtmalarim">
          <IBell />{tayyorBor && <span className="dot" />}
        </button>
      </header>

      {izla && (
        <div className="srch">
          <label className="sbox">
            <ISearch size={20} />
            <input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && yop()} placeholder="Qahva, choy, shirinlik…" enterKeyHint="search" />
            {q && <button className="sbox-x" onClick={() => { setQ(''); inp.current?.focus() }} aria-label="Tozalash"><IClose size={16} /></button>}
          </label>
          <button className={'circ' + (sort ? ' on' : '')} aria-label={'Saralash: ' + TARTIB[sort]} onClick={() => { const s = (sort + 1) % 3; setSort(s); toast('Tartib: ' + TARTIB[s]) }}>
            <IFilter />
          </button>
        </div>
      )}

      {(menyu.filiallar?.length || 0) > 0 && (
        <button className="fil" onClick={onFilial} disabled={!kopFilial && !!filial} aria-label="Filialni tanlash">
          <span className="fil-i"><IPin size={19} /></span>
          <span className="fil-t">
            <small>Olib ketish joyi</small>
            <b>{filial ? filial.nomi : 'Filialni tanlang'}</b>
          </span>
          {filial && <span className={'pill' + (h.ok ? ' ok' : ' no')}>{h.matn}</span>}
          {kopFilial && <INext size={18} />}
        </button>
      )}

      {!q && Number(menyu.kafe.bonus_har) > 0 && (() => {
        const har = Number(menyu.kafe.bonus_har), n = berildi % har
        return (
          <button className="sod" onClick={() => onGo('profil')} aria-label={`Sodiqlik kartasi: ${n} / ${har}`}>
            <span className="sod-t"><b>Sodiqlik kartasi</b><small>{n === 0 && berildi > 0 ? 'Keyingi ichimlik — sovg‘a!' : `Har ${har}-ichimlik sovg‘a · yana ${har - n} ta`}</small></span>
            <span className="sod-s" style={{ gridTemplateColumns: `repeat(${Math.min(har, 10)}, 12px)` }}>{Array.from({ length: har }, (_, k) => <i key={k} className={k < n ? 'on' : ''} />)}</span>
          </button>
        )
      })()}

      {!q && (menyu.promo || menyu.bannerlar?.length > 0) && (
        <Carousel className="ban-car" auto={4500} label="Aksiyalar">
          {menyu.promo && (
            <div className="promo">
              <div className="promo-t">
                <small>{menyu.promo.kichik}</small>
                <strong>{menyu.promo.katta}</strong>
                <span>{menyu.promo.pastki}</span>
                {promoP && <button className="btn sm" onClick={() => onOpen(promoP)}>Buyurtma</button>}
              </div>
              {promoP && <ProductImage p={promoP} className="promo-img" />}
            </div>
          )}
          {(menyu.bannerlar || []).map((b, k) => (
            <button key={k} className="ban" onClick={() => { if (b.mahsulot_id) { const m = menyu.mahsulotlar.find((x) => x.id === b.mahsulot_id); if (m) onOpen(m) } else if (b.kategoriya_id) setKat(b.kategoriya_id) }}>
              <img src={b.rasm} alt={b.alt || ''} loading="lazy" />
            </button>
          ))}
        </Carousel>
      )}

      <div className="pills">
        {[{ id: 0, nomi: 'Hammasi' }, ...menyu.kategoriyalar].map((k) => (
          <button key={k.id} className={kat === k.id ? 'on' : ''} onClick={() => setKat(k.id)}>{k.nomi}</button>
        ))}
      </div>

      {list.length ? (
        <div className="grid">
          {list.map((p, k) => <ProductCard key={p.id} i={Math.min(k, 9)} p={p} yoq={!bormi(p)} fav={fav.includes(p.id)} onFav={onFav} onOpen={onOpen} onQuick={onQuick} />)}
        </div>
      ) : <div className="empty">“{q}” bo‘yicha hech narsa topilmadi</div>}
    </div>
  )
}
