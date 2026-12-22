import ProductImage from './ProductImage'
import { IHeart, ICart } from './Icons'
import { som, asosiyNarx } from '../utils'

export default function ProductCard({ p, fav, onFav, onOpen, onQuick }) {
  return (
    <div className="card">
      <button className="card-img" onClick={() => onOpen(p)} aria-label={p.nomi}>
        <ProductImage p={p} />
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
          <button className="card-add" onClick={() => onQuick(p)} aria-label="Savatga qo‘shish"><ICart size={17} /></button>
        </div>
      </div>
    </div>
  )
}
