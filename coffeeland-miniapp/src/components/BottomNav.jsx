import { IHome, ICart, IHeart, IUser, ICup } from './Icons'

export default function BottomNav({ joy: hozir, onGo, savatSoni, faolSoni, barista }) {
  const joy = hozir === 'admin' ? 'barista' : hozir // admin ekrani barista bo'limi ichida
  const items = [
    ['home', 'Asosiy', IHome, 0],
    ['cart', 'Savat', ICart, savatSoni],
    ['fav', 'Sevimli', IHeart, 0],
    ['profil', 'Profil', IUser, faolSoni],
  ]
  if (barista) items.push(['barista', 'Barista', ICup, 0])
  return (
    <nav className="nav">
      {items.map(([k, t, Ic, n]) => (
        <button key={k} className={joy === k ? 'on' : ''} onClick={() => onGo(k)} aria-label={t}>
          <Ic size={22} />
          {joy === k && <span>{t}</span>}
          {n > 0 && <i>{n}</i>}
        </button>
      ))}
    </nav>
  )
}
