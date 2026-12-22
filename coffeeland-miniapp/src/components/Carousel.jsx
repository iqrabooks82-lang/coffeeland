import { Children, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

// Barmoq bilan suriladigan karusel: scroll-snap, nuqtalar, ← → tugmalari, ixtiyoriy avto-aylanish
const Carousel = forwardRef(function Carousel({ children, auto = 0, label, className = '', onChange }, api) {
  const ref = useRef(null)
  const [i, setI] = useState(0)
  const n = Children.count(children)
  const bor = (k) => { const el = ref.current; if (el) el.scrollTo({ left: ((k + n) % n) * el.clientWidth, behavior: 'smooth' }) }
  useImperativeHandle(api, () => ({ go: bor }), [n])

  const onScroll = () => {
    const el = ref.current
    const k = Math.round(el.scrollLeft / Math.max(1, el.clientWidth))
    if (k !== i) { setI(k); onChange?.(k) }
  }

  useEffect(() => {
    const el = ref.current
    if (!auto || n < 2 || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let tegdi = false
    const stop = () => { tegdi = true }
    el.addEventListener('pointerdown', stop, { passive: true })
    const t = setInterval(() => { if (!tegdi && !document.hidden) bor(Math.round(el.scrollLeft / el.clientWidth) + 1) }, auto)
    return () => { clearInterval(t); el.removeEventListener('pointerdown', stop) }
  }, [auto, n])

  const tugma = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); bor(i + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); bor(i - 1) }
  }

  return (
    <div className={'car ' + className} role="region" aria-roledescription="karusel" aria-label={label}>
      <div className="car-t" ref={ref} onScroll={onScroll} onKeyDown={tugma} tabIndex={0}>
        {Children.map(children, (c, k) => <div className="car-s" aria-label={`${k + 1} / ${n}`}>{c}</div>)}
      </div>
      {n > 1 && (
        <div className="car-d">
          {Array.from({ length: n }, (_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => bor(k)} aria-label={`${k + 1}-slayd`} aria-current={k === i} />)}
        </div>
      )}
    </div>
  )
})

export default Carousel
