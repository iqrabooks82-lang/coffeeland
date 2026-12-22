import { useEffect } from 'react'
import { IPin, IClose, ICheck, IClock, INext } from './Icons'
import { filialHolat, xaritaUrl, havolaOch } from '../utils'

// "Qaysi filialdan olasiz?" — pastdan chiqadigan oyna
export default function FilialSheet({ filiallar, tanlangan, onTanla, onYop }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onYop()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [])

  return (
    <div className="sheet-bg" onClick={onYop}>
      <div className="sheet fil-sheet" role="dialog" aria-modal="true" aria-label="Filialni tanlash" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-h">
          <div><b>Qaysi filialdan olasiz?</b><small>Buyurtma shu filialga boradi</small></div>
          <button className="circ sm" onClick={onYop} aria-label="Yopish"><IClose size={18} /></button>
        </div>
        <div className="fil-l">
          {filiallar.map((f, k) => {
            const h = filialHolat(f)
            const on = tanlangan === f.id
            const xarita = xaritaUrl(f)
            return (
              <div key={f.id} className={'fil-k' + (on ? ' on' : '')} style={{ '--i': k }}>
                <button className="fil-kb" onClick={() => onTanla(f.id)} aria-pressed={on}>
                  <span className="fil-ki"><IPin size={20} /></span>
                  <span className="fil-kt">
                    <b>{f.nomi}</b>
                    {f.manzil && <small>{f.manzil}</small>}
                    {f.moljal && <small>Mo‘ljal: {f.moljal}</small>}
                    <span className="fil-km">
                      <span className={'pill' + (h.ok ? ' ok' : ' no')}>{f.qabul_ochiq === false ? h.matn : h.qisqa}</span>
                      <span className="fil-kv"><IClock size={14} /> {f.ish_vaqti}</span>
                    </span>
                  </span>
                  <span className="fil-kc">{on ? <ICheck size={18} /> : null}</span>
                </button>
                {xarita && <button className="fil-map" onClick={() => havolaOch(xarita)}>Xaritada ko‘rish <INext size={14} /></button>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
