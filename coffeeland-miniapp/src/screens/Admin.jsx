import { useMemo, useRef, useState } from 'react'
import ProductImage from '../components/ProductImage'
import { IBack, IUpload, IClose } from '../components/Icons'
import { rasmYukla, rasmOchir } from '../api'
import { som, asosiyNarx, rasmSiq, hapticOk } from '../utils'

// Admin: mahsulot rasmlarini telefondan yuklash / almashtirish / olib tashlash
export default function Admin({ menyu, onRasm, onBack, toast }) {
  const [filtr, setFiltr] = useState('all') // 'all' | 'yoq' | kategoriya id
  const [tanId, setTanId] = useState(null)
  const [band, setBand] = useState(false)
  const [tasdiq, setTasdiq] = useState(false)
  const [xato, setXato] = useState('')
  const kirish = useRef(null)

  const jami = menyu.mahsulotlar.length
  const bor = menyu.mahsulotlar.filter((x) => x.rasm).length
  const l = useMemo(() => menyu.mahsulotlar.filter((x) => (filtr === 'all' ? true : filtr === 'yoq' ? !x.rasm : x.kategoriya_id === filtr)), [menyu, filtr])
  const kat = (id) => menyu.kategoriyalar.find((k) => k.id === id)?.nomi || ''
  const p = tanId != null ? menyu.mahsulotlar.find((x) => x.id === tanId) : null

  const och = (id) => { setXato(''); setTasdiq(false); setTanId(id) }
  const yop = () => { if (!band) setTanId(null) }

  async function tanla(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !p) return
    setXato(''); setTasdiq(false); setBand(true)
    try {
      const r = await rasmSiq(f)
      const j = await rasmYukla(p.id, r)
      onRasm(p.id, j.rasm); hapticOk(); toast(`${p.nomi}: rasm saqlandi`)
    } catch (err) { setXato(err.message || 'Rasm yuklanmadi, qayta urinib ko‘ring') } finally { setBand(false) }
  }

  async function ochir() {
    if (!tasdiq) return setTasdiq(true)
    setXato(''); setBand(true)
    try { await rasmOchir(p.id); onRasm(p.id, ''); setTasdiq(false); toast('Rasm olib tashlandi') } catch (err) { setXato(err.message) } finally { setBand(false) }
  }

  const filtrlar = [['all', 'Hammasi'], ['yoq', `Rasmsiz · ${jami - bor}`], ...menyu.kategoriyalar.map((k) => [k.id, k.nomi])]

  return (
    <div className="scr">
      <div className="ttl">
        <button className="circ" onClick={onBack} aria-label="Orqaga"><IBack /></button>
        <b>Menyu rasmlari</b><span className="ttl-sp" />
      </div>

      <div className="adm-sum">
        <p><b>{bor}</b> / {jami} mahsulotda rasm bor</p>
        <div className="bar"><i style={{ width: `${jami ? (bor / jami) * 100 : 0}%` }} /></div>
      </div>

      <div className="pills">
        {filtrlar.map(([k, t]) => <button key={k} className={filtr === k ? 'on' : ''} onClick={() => setFiltr(k)}>{t}</button>)}
      </div>

      {l.map((x) => (
        <button key={x.id} className="arow" onClick={() => och(x.id)}>
          <div className="line-img"><ProductImage p={x} /></div>
          <div className="line-t"><b>{x.nomi}</b><small>{kat(x.kategoriya_id)} · {som(asosiyNarx(x))}</small></div>
          <span className={'arow-b' + (x.rasm ? ' on' : '')}>{x.rasm ? 'Almashtirish' : 'Rasm qo‘yish'}</span>
        </button>
      ))}
      {!l.length && <div className="empty">{filtr === 'yoq' ? 'Hamma mahsulotda rasm bor' : 'Bu bo‘limda mahsulot yo‘q'}</div>}
      <p className="note center">Rasm saqlangach, mijozlar menyusida darhol ko‘rinadi.</p>

      {p && (
        <div className="sheet-bg" onClick={(e) => e.target === e.currentTarget && yop()}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={`${p.nomi} rasmi`}>
            <div className="sheet-h">
              <div><b>{p.nomi}</b><small>{kat(p.kategoriya_id)} · {som(asosiyNarx(p))}</small></div>
              <button className="circ sm" onClick={yop} aria-label="Yopish"><IClose size={18} /></button>
            </div>
            <div className="sheet-img">{band ? <div className="spin" /> : <ProductImage p={p} />}</div>
            <p className="note center">{band ? 'Saqlanmoqda…' : p.rasm ? 'Mijozlar shu rasmni ko‘radi' : 'Hozir chizma ko‘rinyapti — haqiqiy rasm yuklang'}</p>

            <input ref={kirish} type="file" accept="image/*" hidden onChange={tanla} />
            <button className="btn big" disabled={band} onClick={() => kirish.current?.click()}>
              <IUpload size={20} /> {p.rasm ? 'Boshqa rasm tanlash' : 'Rasm yuklash'}
            </button>
            {p.rasm && (
              <button className={'link' + (tasdiq ? ' danger' : '')} disabled={band} onClick={ochir}>
                {tasdiq ? 'Ha, rasmni olib tashlash' : 'Rasmni olib tashlash'}
              </button>
            )}
            {xato && <p className="err">{xato}</p>}
            <p className="tip">Fonsiz (PNG) yoki och fonli kvadrat rasm eng chiroyli chiqadi. Katta rasm o‘zi kichraytiriladi.</p>
          </div>
        </div>
      )}
    </div>
  )
}
