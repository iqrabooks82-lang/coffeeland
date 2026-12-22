import { useMemo, useState } from 'react'
import ProductCard from '../components/ProductCard'
import ProductImage from '../components/ProductImage'
import Carousel from '../components/Carousel'
import { IBell, ISearch, IFilter } from '../components/Icons'
import { asosiyNarx } from '../utils'

const TARTIB = ['Standart', 'Arzonidan', 'Qimmatidan']

export default function Home({ menyu, user, fav, onFav, onOpen, onQuick, onGo, tayyorBor, toast }) {
  const [kat, setKat] = useState(0)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState(0)

  const list = useMemo(() => {
    let l = menyu.mahsulotlar.filter((p) => (!kat || p.kategoriya_id === kat) && p.nomi.toLowerCase().includes(q.trim().toLowerCase()))
    if (sort) l = [...l].sort((a, b) => (asosiyNarx(a) - asosiyNarx(b)) * (sort === 1 ? 1 : -1))
    return l
  }, [menyu, kat, q, sort])

  const promoP = menyu.promo && menyu.mahsulotlar.find((m) => m.id === menyu.promo.mahsulot_id)
  const ism = user?.first_name || 'Mehmon'

  return (
    <div className="scr">
      <header className="hd">
        <div className="ava">{user?.photo_url ? <img src={user.photo_url} alt="" /> : ism[0].toUpperCase()}</div>
        <div className="hd-t"><small>Xush kelibsiz,</small><b>{ism}</b></div>
        <button className="circ" onClick={() => onGo('profil')} aria-label="Buyurtmalarim">
          <IBell />{tayyorBor && <span className="dot" />}
        </button>
      </header>

      <div className="srch">
        <label className="sbox">
          <ISearch size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qidirish..." enterKeyHint="search" />
        </label>
        <button className="circ" aria-label="Saralash" onClick={() => { const s = (sort + 1) % 3; setSort(s); toast('Tartib: ' + TARTIB[s]) }}>
          <IFilter />
        </button>
      </div>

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
          {list.map((p) => <ProductCard key={p.id} p={p} fav={fav.includes(p.id)} onFav={onFav} onOpen={onOpen} onQuick={onQuick} />)}
        </div>
      ) : <div className="empty">“{q}” bo‘yicha hech narsa topilmadi</div>}
    </div>
  )
}
