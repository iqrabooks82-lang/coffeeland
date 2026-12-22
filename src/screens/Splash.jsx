import { useRef, useState } from 'react'
import ProductImage from '../components/ProductImage'
import Carousel from '../components/Carousel'
import Logo from '../components/Logo'

const Bean = ({ x, y, r, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <ellipse rx="11" ry="7.5" fill="#8a5a3b" />
    <path d="M-10 1c5-4 15 3 20-1" stroke="#4a2a17" strokeWidth="2" fill="none" />
  </g>
)
const BEANS = [[70, 60, 20, 1.5], [320, 50, -30, 1.2], [40, 210, 50, 1.1], [355, 220, 10, 1.6], [190, 30, 70, .9], [80, 360, -20, 1.3], [340, 380, 40, 1], [250, 120, 15, .8], [120, 130, -40, .7]]

// Kirish ekrani: 2–3 slayd (menyu.kirish), oxirida "Boshlash"
export default function Splash({ menyu, onStart }) {
  const car = useRef(null)
  const [i, setI] = useState(0)
  const zaxira = menyu.mahsulotlar.find((m) => m.rasm && m.mashhur) || menyu.mahsulotlar[0]
  const slaydlar = (menyu.kirish?.length ? menyu.kirish : [{ sarlavha: 'Qahva —\nbir bosishda', matn: 'Sevimli qahvangizni oldindan buyurtma qiling — navbatda turmaysiz.' }])
    .map((s) => ({ ...s, p: menyu.mahsulotlar.find((m) => m.id === s.mahsulot_id) || zaxira }))
  const oxirgi = i >= slaydlar.length - 1

  return (
    <div className="splash">
      <span className="splash-brand"><Logo /> {menyu.kafe.nomi} · {menyu.kafe.ish_vaqti}</span>
      <Carousel ref={car} onChange={setI} className="sl" label={`${menyu.kafe.nomi} haqida`}>
        {slaydlar.map((s, k) => (
          <div className={'sl-s' + (k === i ? ' on' : '')} key={k}>
            <div className="splash-art">
              <svg className="beans" viewBox="0 0 400 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                {BEANS.map((b, j) => <Bean key={j} x={b[0]} y={b[1]} r={b[2] + k * 25} s={b[3]} />)}
              </svg>
              <ProductImage p={s.p} className="splash-img" />
            </div>
            <div className="sl-tx">
              <h1>{s.sarlavha.split('\n').map((t, j) => <span key={j} style={{ '--j': j }}>{t}</span>)}</h1>
              <p>{s.matn}</p>
            </div>
          </div>
        ))}
      </Carousel>
      <div className="splash-tx">
        <button className="btn" onClick={() => (oxirgi ? onStart() : car.current?.go(i + 1))}>{oxirgi ? 'Boshlash' : 'Keyingi'}</button>
        <button className="link" style={{ visibility: oxirgi ? 'hidden' : 'visible' }} onClick={onStart}>O‘tkazib yuborish</button>
      </div>
    </div>
  )
}
