import { useState } from 'react'
import ProductImage from '../components/ProductImage'
import { IBack, ICart, IPlus, IMinus } from '../components/Icons'
import { som, qatorHisob, haptic } from '../utils'

const Leaves = () => (
  <svg className="leaves" viewBox="0 0 400 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="#9a6a40" strokeWidth="1.6">
    <path d="M40 310c40-60 62-125 50-205M90 165c-30-10-50-32-50-62 30 6 46 30 50 62zM80 225c30-20 60-20 80 0-30 16-56 14-80 0zM70 120c-22-4-38-18-40-40 22 2 36 18 40 40z" />
    <path d="M360 300c-30-60-40-135-20-215M346 150c26-14 50-14 60 6-24 12-44 10-60-6zM352 215c-30-12-50-34-50-60 28 6 44 28 50 60zM340 95c18-12 36-12 46 2-18 10-32 8-46-2z" />
  </svg>
)

export default function Detail({ p, menyu, onBack, onGo, onAdd, savatSoni, yoq = false, filial, onFilial }) {
  const g = (n) => menyu.qoshimchalar.filter((x) => x.guruh === n)
  const hajmlar = g('hajm'), qosh = g('qoshimcha'), shakar = g('shakar')
  const [q, setQ] = useState({ id: p.id, soni: 1, hajm_id: hajmlar[0]?.id ?? null, qoshimcha_ids: [], shakar_id: null })
  const h = qatorHisob(q, menyu)
  const set = (o) => { haptic(); setQ((x) => ({ ...x, ...o })) }

  return (
    <div className="det">
      <div className="det-top">
        <button className="circ" onClick={onBack} aria-label="Orqaga"><IBack /></button>
        <b>Batafsil</b>
        <button className="circ" onClick={() => onGo('cart')} aria-label="Savat"><ICart />{savatSoni > 0 && <i className="cnt">{savatSoni}</i>}</button>
      </div>
      <div className="det-art">
        <Leaves />
        <ProductImage p={p} className="det-img" />
      </div>
      <div className="det-card">
        <h1>{p.nomi}</h1>
        <small>{[p.tavsif, p.hajm].filter(Boolean).join(' · ')}</small>
        <div className="det-row">
          <span className="det-price">{som(h.summa)}</span>
          <div className="qty">
            <button className="qb" onClick={() => set({ soni: Math.max(1, q.soni - 1) })} aria-label="Kamaytirish"><IMinus size={18} /></button>
            <span>{q.soni}</span>
            <button className="qb" onClick={() => set({ soni: Math.min(20, q.soni + 1) })} aria-label="Ko‘paytirish"><IPlus size={18} /></button>
          </div>
        </div>

        {p.tanlov && (
          <>
            {hajmlar.length > 0 && <>
              <div className="lbl">Hajm</div>
              <div className="opts">{hajmlar.map((x) => (
                <button key={x.id} className={'opt' + (q.hajm_id === x.id ? ' on' : '')} onClick={() => set({ hajm_id: x.id })}>
                  {x.nomi}{x.narx ? <em>+{x.narx / 1000}k</em> : null}
                </button>))}
              </div>
            </>}
            {qosh.length > 0 && <>
              <div className="lbl">Qo‘shimcha</div>
              <div className="opts">{qosh.map((x) => {
                const on = q.qoshimcha_ids.includes(x.id)
                return <button key={x.id} className={'opt' + (on ? ' on' : '')} onClick={() => set({ qoshimcha_ids: on ? q.qoshimcha_ids.filter((y) => y !== x.id) : [...q.qoshimcha_ids, x.id] })}>
                  {x.nomi}{x.narx ? <em>+{x.narx / 1000}k</em> : null}
                </button>
              })}</div>
            </>}
            {shakar.length > 0 && <>
              <div className="lbl">Shakar</div>
              <div className="opts">{shakar.map((x) => (
                <button key={x.id} className={'opt' + (q.shakar_id === x.id ? ' on' : '')} onClick={() => set({ shakar_id: q.shakar_id === x.id ? null : x.id })}>{x.nomi}</button>))}
              </div>
            </>}
          </>
        )}
        {yoq ? <>
          <button className="btn big" disabled>{filial ? `${filial.nomi}da tugagan` : 'Hozir tugagan'}</button>
          {(menyu.filiallar?.length || 0) > 1 && <button className="link" onClick={onFilial}>Boshqa filialni tanlash</button>}
        </> : <button className="btn big" onClick={() => onAdd(q)}>Savatga qo‘shish</button>}
      </div>
    </div>
  )
}
