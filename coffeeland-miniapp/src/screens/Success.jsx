import { ICheck, IPin } from '../components/Icons'

export default function Success({ raqam, menyu, onGo }) {
  return (
    <div className="scr success">
      <div className="ring"><div><ICheck size={44} /></div></div>
      <h1>Buyurtma #{raqam}<br />qabul qilindi</h1>
      <p>Tayyor bo‘lganda Telegram’ga xabar keladi. Kassada #{raqam} raqamini ayting.</p>
      <p className="addr"><IPin size={18} /> {menyu.kafe.manzil}</p>
      <button className="btn big" onClick={() => onGo('profil')}>Buyurtmani kuzatish</button>
      <button className="link" onClick={() => onGo('home')}>Menyuga qaytish</button>
    </div>
  )
}
