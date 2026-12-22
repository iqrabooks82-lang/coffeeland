import { createContext, useContext, useEffect, useState } from 'react'
import Logo from './Logo'

// Rasm uslubi: 'asl' — foni bilan (kartochkani to'liq to'ldiradi), 'fonsiz' — shaffof rasm
export const RasmUslub = createContext('asl')

// rasm: to'liq havola (https://...), repo ichidagi fayl (rasmlar/kapuchino.jpg) yoki admin paneldan yuklangan rasm.
// Rasm bo'lmasa yoki ochilmasa — Coffeeland logosi.
export default function ProductImage({ p, className = '' }) {
  const uslub = useContext(RasmUslub)
  const src = uslub === 'fonsiz' && p.rasm_fonsiz ? p.rasm_fonsiz : p.rasm
  const [xato, setXato] = useState(false)
  useEffect(() => setXato(false), [src])
  if (src && !xato) return <img className={className} src={src} alt={p.nomi} loading="lazy" onError={() => setXato(true)} />
  return <div className={className + ' ph'} role="img" aria-label={p.nomi}><Logo /></div>
}
