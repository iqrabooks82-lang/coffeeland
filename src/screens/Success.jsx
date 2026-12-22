import { ICheck, IPin, IClock, INext } from '../components/Icons'
import { xaritaUrl, havolaOch } from '../utils'

// natija: buyurtma_ber javobi — { raqam, filial, soat }
export default function Success({ natija, menyu, filial, onGo }) {
  const { raqam, soat } = natija || {}
  const xarita = xaritaUrl(filial)
  return (
    <div className="scr success">
      <div className="ring"><div><ICheck size={44} /></div></div>
      <h1>Buyurtma #{raqam}<br />qabul qilindi</h1>
      <p>Tayyor bo‘lganda Telegram’ga xabar keladi. Kassada #{raqam} raqamini ayting.</p>
      {soat && <p className="addr"><IClock size={18} /> Olib ketish: <b>{soat}</b></p>}
      <p className="addr"><IPin size={18} /> {filial ? [filial.nomi, filial.manzil].filter(Boolean).join(' · ') : menyu.kafe.manzil}</p>
      {xarita && <button className="link" onClick={() => havolaOch(xarita)}>Xaritada ochish <INext size={14} /></button>}
      <button className="btn big" onClick={() => onGo('profil')}>Buyurtmani kuzatish</button>
      <button className="link" onClick={() => onGo('home')}>Menyuga qaytish</button>
    </div>
  )
}
