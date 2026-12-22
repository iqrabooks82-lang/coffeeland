import { useEffect, useRef, useState } from 'react'
import { TILDA } from './Logo'

// Ilova ochilganda 2 soniyalik kirish: doira ochiladi, tilda o'zi chiziladi, bug' ko'tariladi,
// qahva donlari uchib kelib joylashadi, "Coffee Land" yozuvi ochiladi. Bosilsa — o'tkazib yuboradi.
// Menyu yuklanguncha shu ekran turadi (bo'sh oq ekran ko'rinmaydi).
const DONLAR = [
  // x, y (%), kattalik (px), burilish, kechikish (s), qayerdan uchib keladi (px), shaffoflik
  [12, 16, 34, -30, 0.10, -60, -80, 0.85], [82, 12, 26, 40, 0.18, 70, -70, 0.7], [88, 44, 40, 15, 0.26, 90, 0, 0.8],
  [8, 58, 28, 70, 0.22, -90, 20, 0.65], [20, 84, 38, -15, 0.30, -50, 90, 0.8], [76, 80, 30, 55, 0.34, 60, 90, 0.7],
  [50, 7, 20, 10, 0.40, 0, -80, 0.5],
]

const Don = () => (
  <svg viewBox="0 0 40 28" aria-hidden="true">
    <ellipse cx="20" cy="14" rx="19" ry="13" fill="#7a4a2e" />
    <path d="M3 15c9-8 25 6 34-2" stroke="#3f2416" strokeWidth="3" fill="none" strokeLinecap="round" />
  </svg>
)

export default function Intro({ tayyor, onDone }) {
  const [chiq, setChiq] = useState(false)
  const t0 = useRef(performance.now())
  const kam = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const tugadi = useRef(false)
  const yakunla = (kechik) => {
    if (tugadi.current) return
    tugadi.current = true
    setChiq(true)
    setTimeout(onDone, kechik)
  }

  useEffect(() => {
    if (!tayyor) return
    const qoldi = Math.max(0, (kam ? 250 : 1800) - (performance.now() - t0.current))
    const t = setTimeout(() => yakunla(kam ? 120 : 560), qoldi)
    return () => clearTimeout(t)
  }, [tayyor])

  return (
    <div className={'intro' + (chiq ? ' chiq' : '') + (kam ? ' kam' : '')} onClick={() => tayyor && yakunla(320)} aria-hidden="true">
      {DONLAR.map(([x, y, s, r, d, dx, dy, o], k) => (
        <span key={k} className="in-b" style={{ left: x + '%', top: y + '%', width: s, '--r': r + 'deg', '--d': d + 's', '--dx': dx + 'px', '--dy': dy + 'px', '--o': o }}>
          <span className="in-bf" style={{ animationDelay: `${1 + k * 0.3}s` }}><Don /></span>
        </span>
      ))}
      <div className="in-stage">
        <span className="in-ring" />
        <svg className="in-steam" viewBox="0 0 120 80" aria-hidden="true">
          <path d="M38 76c-10-14 10-22 0-36s8-22 2-34" />
          <path d="M60 76c-10-16 12-24 0-40s10-20 3-32" />
          <path d="M82 76c-10-14 10-22 0-36s8-22 2-34" />
        </svg>
        <svg className="in-logo" viewBox="0 0 640 640" aria-hidden="true">
          <circle cx="320" cy="320" r="320" />
          <path className="in-tilda" d={TILDA} />
        </svg>
      </div>
      <img className="in-word" src="wordmark.webp" alt="" width="520" height="276" />
      <p className="in-slogan">qahva va shirinliklar san’atga aylanadigan joy</p>
    </div>
  )
}
