import { useState } from 'react'
import { som, rasmSiq } from '../../../src/utils'
import ProductImage from '../../../src/components/ProductImage'
import { Toggle, Chips, Sheet, Field, RasmTanla, ISearch, IPlus, IEdit, IUp, IDown, ITrash, Bosh, useTasdiq } from '../ui'

export const blobdan = (dataUrl) => fetch(dataUrl).then((r) => r.blob())

export default function Menyu({ baza, d, setD, toast }) {
  const [kat, setKat] = useState(0)
  const [q, setQ] = useState('')
  const [tah, setTah] = useState(null)
  const [katOyna, setKatOyna] = useState(false)
  const list = d.mahsulotlar.filter((p) => (!kat || p.kategoriya_id === kat) && p.nomi.toLowerCase().includes(q.trim().toLowerCase()))
  const rasmsiz = d.mahsulotlar.filter((p) => p.faol !== false && !p.rasm).length
  const katNom = (id) => d.kategoriyalar.find((k) => k.id === id)?.nomi || '—'

  const tez = async (p, o) => {
    const yangi = { ...p, ...o }
    setD((x) => ({ ...x, mahsulotlar: x.mahsulotlar.map((y) => (y.id === p.id ? yangi : y)) }))
    try { await baza.saqla('mahsulotlar', { id: p.id, ...o }) } catch (e) { toast(e.message); setD((x) => ({ ...x, mahsulotlar: x.mahsulotlar.map((y) => (y.id === p.id ? p : y)) })) }
  }

  return (
    <>
      <div className="bar">
        <p className="lead">{d.mahsulotlar.length} ta mahsulot{rasmsiz ? <> · <b className="warn-t">{rasmsiz} tasining rasmi yo‘q</b></> : null}</p>
        <button className="b ghost" onClick={() => setKatOyna(true)}>Kategoriyalar</button>
        <button className="b" onClick={() => setTah({ nomi: '', tavsif: '', hajm: '', narx: 0, aksiya_narx: null, kategoriya_id: kat || d.kategoriyalar[0]?.id, rasm: '', tanlov: false, mashhur: false, faol: true, mavjud: true, tartib: d.mahsulotlar.length })}><IPlus size={18} /> Mahsulot qo‘shish</button>
      </div>
      <div className="filtr">
        <label className="srch"><ISearch size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qidirish" /></label>
        <Chips value={kat} onChange={setKat} items={[[0, 'Hammasi'], ...d.kategoriyalar.map((k) => [k.id, k.nomi])]} />
      </div>
      <div className="tbl-w">
        <table className="tbl mt">
          <thead><tr><th>Mahsulot</th><th>Kategoriya</th><th className="r">Narx</th><th>Menyuda</th><th>Hamma joyda bor</th><th /></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className={p.faol === false ? 'dim' : ''}>
                <td><div className="pr"><span className="pr-i"><ProductImage p={p} /></span><div><b>{p.nomi}</b><small>{[p.hajm, p.mashhur && 'mashhur', !p.rasm && 'rasm yo‘q'].filter(Boolean).join(' · ')}</small></div></div></td>
                <td>{katNom(p.kategoriya_id)}</td>
                <td className="r nw">{som(p.aksiya_narx ?? p.narx)}{p.aksiya_narx != null && <s>{som(p.narx)}</s>}</td>
                <td><Toggle kichik on={p.faol !== false} onChange={(v) => tez(p, { faol: v })} label={`${p.nomi} menyuda`} /></td>
                <td><Toggle kichik on={p.mavjud !== false} onChange={(v) => tez(p, { mavjud: v })} label={`${p.nomi} hamma filialda bor`} /></td>
                <td className="r"><button className="ib" onClick={() => setTah(p)} aria-label={`${p.nomi}ni tahrirlash`}><IEdit size={18} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <Bosh>Hech narsa topilmadi</Bosh>}
      </div>
      {tah && <Tahrir p={tah} d={d} baza={baza} setD={setD} toast={toast} onClose={() => setTah(null)} />}
      {katOyna && <Kategoriyalar d={d} baza={baza} setD={setD} toast={toast} onClose={() => setKatOyna(false)} />}
    </>
  )
}

function Tahrir({ p, d, baza, setD, toast, onClose }) {
  const [f, setF] = useState(p)
  const [rasm, setRasm] = useState(null) // yangi tanlangan: { data }
  const [yuk, setYuk] = useState(false)
  const tasdiq = useTasdiq()
  const set = (o) => setF((x) => ({ ...x, ...o }))
  const fayl = async (file) => { try { const r = await rasmSiq(file, 900); setRasm(r) } catch (e) { toast(e.message) } }

  const saqla = async () => {
    if (f.nomi.trim().length < 2) return toast('Nomini yozing')
    if (!(f.narx > 0)) return toast('Narxni yozing')
    setYuk(true)
    try {
      let url = f.rasm
      if (rasm) url = await baza.rasmYukla(await blobdan(rasm.data), 'mahsulot-' + (f.id || 'yangi'))
      const { id, nomi, tavsif, hajm, narx, aksiya_narx, kategoriya_id, tanlov, mashhur, faol, mavjud, tartib } = f
      const r = await baza.saqla('mahsulotlar', { id, nomi: nomi.trim(), tavsif, hajm, narx: Number(narx), aksiya_narx: aksiya_narx ? Number(aksiya_narx) : null, kategoriya_id: Number(kategoriya_id), tanlov, mashhur, faol, mavjud, tartib, rasm: url, ...(rasm ? { rasm_fonsiz: '' } : {}) })
      setD((x) => ({ ...x, mahsulotlar: x.mahsulotlar.some((y) => y.id === r.id) ? x.mahsulotlar.map((y) => (y.id === r.id ? r : y)) : [...x.mahsulotlar, r] }))
      toast('Saqlandi — mini-app’da darhol ko‘rinadi'); onClose()
    } catch (e) { toast(e.message) } finally { setYuk(false) }
  }
  const ochir = async () => {
    if (!(await tasdiq(`«${p.nomi}» butunlay o‘chirilsinmi? Faqat menyudan yashirish uchun «Menyuda» tugmasini o‘chiring.`, 'O‘chirish'))) return
    try { await baza.ochir('mahsulotlar', p.id); setD((x) => ({ ...x, mahsulotlar: x.mahsulotlar.filter((y) => y.id !== p.id) })); onClose(); toast('O‘chirildi') } catch (e) { toast(e.message) }
  }

  return (
    <Sheet title={p.id ? p.nomi : 'Yangi mahsulot'} onClose={onClose} keng
      footer={<>{p.id && <button className="b ghost danger-t" onClick={ochir}>O‘chirish</button>}<span className="sp" /><button className="b ghost" onClick={onClose}>Bekor</button><button className="b" disabled={yuk} onClick={saqla}>{yuk ? 'Saqlanmoqda…' : 'Saqlash'}</button></>}>
      <div className="frm2">
        <div>
          <RasmTanla src={rasm?.data || f.rasm} onFile={fayl} />
          {!rasm && !f.rasm && <div className="rt-ph"><ProductImage p={{ nomi: f.nomi }} /><small>Rasm bo‘lmasa, mini-app’da shu logo ko‘rinadi</small></div>}
          {rasm && <small className="hint">{rasm.kb} KB · telefonlar uchun kichraytirildi</small>}
        </div>
        <div className="frm">
          <Field label="Nomi" w={2}><input value={f.nomi} onChange={(e) => set({ nomi: e.target.value })} /></Field>
          <Field label="Tavsif" w={2}><input value={f.tavsif} onChange={(e) => set({ tavsif: e.target.value })} placeholder="Qisqa, 1 qator" /></Field>
          <Field label="Kategoriya"><select value={f.kategoriya_id || ''} onChange={(e) => set({ kategoriya_id: Number(e.target.value) })}>{d.kategoriyalar.map((k) => <option key={k.id} value={k.id}>{k.nomi}</option>)}</select></Field>
          <Field label="Hajm / og‘irlik"><input value={f.hajm} onChange={(e) => set({ hajm: e.target.value })} placeholder="330 ml" /></Field>
          <Field label="Narx (so‘m)"><input inputMode="numeric" value={f.narx || ''} onChange={(e) => set({ narx: Number(e.target.value.replace(/\D/g, '')) })} /></Field>
          <Field label="Aksiya narxi" hint="Bo‘sh — aksiya yo‘q"><input inputMode="numeric" value={f.aksiya_narx ?? ''} onChange={(e) => set({ aksiya_narx: e.target.value.replace(/\D/g, '') ? Number(e.target.value.replace(/\D/g, '')) : null })} /></Field>
          <label className="chk"><input type="checkbox" checked={!!f.tanlov} onChange={(e) => set({ tanlov: e.target.checked })} /> Hajm, sirop, shakar tanlanadi</label>
          <label className="chk"><input type="checkbox" checked={!!f.mashhur} onChange={(e) => set({ mashhur: e.target.checked })} /> Mashhur</label>
          <label className="chk"><input type="checkbox" checked={f.faol !== false} onChange={(e) => set({ faol: e.target.checked })} /> Menyuda ko‘rinadi</label>
        </div>
      </div>
    </Sheet>
  )
}

// Kategoriyalar: qo'shish, nomini o'zgartirish, tartib, yashirish, o'chirish
function Kategoriyalar({ d, baza, setD, toast, onClose }) {
  const [yangi, setYangi] = useState('')
  const [tah, setTah] = useState({}) // id → yangi nom
  const tasdiq = useTasdiq()
  const l = d.kategoriyalar
  const soni = (id) => d.mahsulotlar.filter((p) => p.kategoriya_id === id).length
  const yangila = (fn) => setD((x) => ({ ...x, kategoriyalar: fn(x.kategoriyalar) }))

  const qosh = async () => {
    const nomi = yangi.trim(); if (nomi.length < 2) return toast('Nomini yozing')
    if (l.some((k) => k.nomi.toLowerCase() === nomi.toLowerCase())) return toast('Bunday kategoriya bor')
    try { const r = await baza.saqla('kategoriyalar', { nomi, tartib: l.length, faol: true }); yangila((k) => [...k, r]); setYangi(''); toast(`«${nomi}» qo‘shildi`) } catch (e) { toast(e.message) }
  }
  const nomSaqla = async (k) => {
    const nomi = (tah[k.id] ?? k.nomi).trim()
    if (nomi === k.nomi) return setTah(({ [k.id]: _, ...t }) => t)
    if (nomi.length < 2) return toast('Nomini yozing')
    try { await baza.saqla('kategoriyalar', { id: k.id, nomi }); yangila((x) => x.map((y) => (y.id === k.id ? { ...y, nomi } : y))); setTah(({ [k.id]: _, ...t }) => t); toast('Saqlandi') } catch (e) { toast(e.message) }
  }
  const faol = async (k, v) => { yangila((x) => x.map((y) => (y.id === k.id ? { ...y, faol: v } : y))); try { await baza.saqla('kategoriyalar', { id: k.id, faol: v }) } catch (e) { toast(e.message) } }
  const tartib = async (i, yon) => {
    const j = i + yon; if (j < 0 || j >= l.length) return
    const n = [...l]; [n[i], n[j]] = [n[j], n[i]]
    const t = n.map((x, k) => ({ ...x, tartib: k })); yangila(() => t)
    try { await Promise.all([t[i], t[j]].map((x) => baza.saqla('kategoriyalar', { id: x.id, tartib: x.tartib }))) } catch (e) { toast(e.message) }
  }
  const ochir = async (k) => {
    const n = soni(k.id)
    if (n) return toast(`«${k.nomi}»da ${n} ta mahsulot bor — avval ularni boshqa kategoriyaga o‘tkazing yoki kategoriyani yashiring`)
    if (!(await tasdiq(`«${k.nomi}» o‘chirilsinmi?`, 'O‘chirish'))) return
    try { await baza.ochir('kategoriyalar', k.id); yangila((x) => x.filter((y) => y.id !== k.id)); toast('O‘chirildi') } catch (e) { toast(e.message) }
  }

  return (
    <Sheet title="Kategoriyalar" sub="Mini-app’dagi bo‘limlar — tartibi shu yerdagidek" onClose={onClose} footer={<><span className="sp" /><button className="b" onClick={onClose}>Tayyor</button></>}>
      <div className="kat-q">
        <input value={yangi} onChange={(e) => setYangi(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && qosh()} placeholder="Yangi kategoriya, masalan: Nonushta" aria-label="Yangi kategoriya nomi" />
        <button className="b" onClick={qosh}><IPlus size={18} /> Qo‘shish</button>
      </div>
      <ul className="kat-l">
        {l.map((k, i) => (
          <li key={k.id} className={k.faol === false ? 'dim' : ''}>
            <div className="ord-btn"><button className="ib" disabled={!i} onClick={() => tartib(i, -1)} aria-label="Yuqoriga"><IUp size={16} /></button><button className="ib" disabled={i === l.length - 1} onClick={() => tartib(i, 1)} aria-label="Pastga"><IDown size={16} /></button></div>
            <input className="kat-n" value={tah[k.id] ?? k.nomi} onChange={(e) => setTah((t) => ({ ...t, [k.id]: e.target.value }))} onBlur={() => nomSaqla(k)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} aria-label="Kategoriya nomi" />
            <small>{soni(k.id)} ta</small>
            <Toggle kichik on={k.faol !== false} onChange={(v) => faol(k, v)} label={`${k.nomi} mini-app’da ko‘rinadi`} />
            <button className="ib" onClick={() => ochir(k)} aria-label={`${k.nomi}ni o‘chirish`}><ITrash size={17} /></button>
          </li>
        ))}
      </ul>
      <p className="hint">Nomni bosib o‘zgartiring — chiqib ketganda saqlanadi. O‘chirilgan (yashirilgan) kategoriya mini-app’da ko‘rinmaydi.</p>
    </Sheet>
  )
}
