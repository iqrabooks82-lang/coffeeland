import ProductImage from './ProductImage'
import { IHeart, ICart } from './Icons'
import { som, asosiyNarx } from '../utils'

// yoq — tanlangan filialda tugagan: xira, "Tugagan" belgisi, savatga qo'shib bo'lmaydi
export default function ProductCard({ p, fav, onFav, onOpen, onQuick, yoq = false, i = 0 }) {
  return (
    <div className={'card' + (yoq ? ' off' : '')} style={{ '--i': i }}>
      <button className="card-img" onClick={() => onOpen(p)} aria-label={p.nomi + (yoq ? ' — tugagan' : '')}>
        <ProductImage p={p} />
        {yoq && <span className="tug">Tugagan</span>}
      </button>
      <button className={'heart' + (fav ? ' on' : '')} onClick={() => onFav(p.id)} aria-label="Sevimli">
        <IHeart size={16} on={fav} />
      </button>
      <div className="card-b">
        <span className="card-n">{p.nomi}</span>
        <div className="card-f">
          <span className="card-p">
            {som(asosiyNarx(p))}
            {p.aksiya_narx != null && <s>{som(p.narx)}</s>}
          </span>
          <button className="card-add" onClick={() => onQuick(p)} disabled={yoq} aria-label="Savatga qo‘shish"><ICart size={17} /></button>
        </div>
      </div>
    </div>
  )
}
