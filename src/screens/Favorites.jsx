import ProductCard from '../components/ProductCard'

export default function Favorites({ menyu, fav, onFav, onOpen, onQuick, onGo, bormi = () => true }) {
  const l = menyu.mahsulotlar.filter((p) => fav.includes(p.id))
  return (
    <div className="scr">
      <div className="ttl"><b>Sevimlilar</b></div>
      {l.length ? (
        <div className="grid">{l.map((p, k) => <ProductCard key={p.id} i={Math.min(k, 9)} p={p} yoq={!bormi(p)} fav onFav={onFav} onOpen={onOpen} onQuick={onQuick} />)}</div>
      ) : (
        <div className="empty big-empty"><p>Yurakchani bosib, sevimli ichimliklaringizni shu yerga qo‘shing</p><button className="btn" onClick={() => onGo('home')}>Menyuga o‘tish</button></div>
      )}
    </div>
  )
}
