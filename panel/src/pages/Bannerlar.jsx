import { useState } from 'react'
import { rasmSiq } from '../../../src/utils'
import { Toggle, Sheet, Field, RasmTanla, IPlus, IEdit, IUp, IDown, Bosh, useTasdiq, useRasm } from '../ui'
import { blobdan } from './Menyu'

// Bosh sahifa bannerlari, aksiya kartochkasi va kirish slaydlari
export default function Bannerlar({ baza, d, setD, toast }) {
  const [ban, setBan] = useState(null)
  const [sl, setSl] = useState(null)
  const [promo, setPromo] = useState(false)
  const rs = useRasm()
  const mahNom = (id) => d.mahsulotlar.find((p) => p.id === id)?.nomi
  const katNom = (id) => d.kategoriyalar.find((k) => k.id === id)?.nomi
  const qayerga = (b) => (b.mahsulot_id ? `→ ${mahNom(b.mahsulot_id)}` : b.kategoriya_id ? `→ «${katNom(b.kategoriya_id)}» bo‘limi` : 'Hech qayerga')

  const jadvalYangila = (t, l) => setD((x) => ({ ...x, [t]: l }))
  const tartib = async (t, i, yon) => {
    const l = [...d[t]]; const j = i + yon; if (j < 0 || j >= l.length) return
    ;[l[i], l[j]] = [l[j], l[i]]
    const yangi = l.map((x, k) => ({ ...x, tartib: k }))
    jadvalYangila(t, yangi)
    try { await Promise.all([yangi[i], yangi[j]].map((x) => baza.saqla(t, { id: x.id, tartib: x.tartib }))) } catch (e) { toast(e.message) }
  }
  const faol = async (t, x, v) => { jadvalYangila(t, d[t].map((y) => (y.id === x.id ? { ...y, faol: v } : y))); try { await baza.saqla(t, { id: x.id, faol: v }) } catch (e) { toast(e.message) } }

  return (
    <>
      <section className="crd">
        <h2>Bosh sahifa bannerlari <small>suriladigan karusel · 880×400 tavsiya</small><span className="sp" /><button className="b sm" onClick={() => setBan({ rasm: '', alt: '', kategoriya_id: null, mahsulot_id: null, faol: true, tartib: d.bannerlar.length })}><IPlus size={16} /> Banner</button></h2>
        <div className="promo-r">
          <div className="pc-mini"><small>{d.kafe.promo?.kichik}</small><b>{d.kafe.promo?.katta}</b><span>{d.kafe.promo?.pastki}</span></div>
          <div className="bn-t"><b>Aksiya kartochkasi</b><small>Karuselda birinchi turadi · {d.kafe.promo ? `→ ${mahNom(d.kafe.promo.mahsulot_id) || '—'}` : 'o‘chirilgan'}</small></div>
          <button className="ib" onClick={() => setPromo(true)} aria-label="Aksiya kartochkasini tahrirlash"><IEdit size={18} /></button>
        </div>
        {d.bannerlar.map((b, i) => (
          <div key={b.id} className={'bn' + (b.faol === false ? ' dim' : '')}>
            <img src={rs(b.rasm)} alt="" />
            <div className="bn-t"><b>{b.alt || 'Nomsiz banner'}</b><small>{qayerga(b)}</small></div>
            <div className="ord-btn"><button className="ib" disabled={!i} onClick={() => tartib('bannerlar', i, -1)} aria-label="Yuqoriga"><IUp size={16} /></button><button className="ib" disabled={i === d.bannerlar.length - 1} onClick={() => tartib('bannerlar', i, 1)} aria-label="Pastga"><IDown size={16} /></button></div>
            <Toggle kichik on={b.faol !== false} onChange={(v) => faol('bannerlar', b, v)} label="Ko‘rinadi" />
            <button className="ib" onClick={() => setBan(b)} aria-label="Tahrirlash"><IEdit size={18} /></button>
          </div>
        ))}
        {!d.bannerlar.length && <Bosh>Banner yo‘q — qo‘shing</Bosh>}
      </section>

      <section className="crd">
        <h2>Kirish slaydlari <small>mini-app birinchi ochilganda</small><span className="sp" /><button className="b sm" onClick={() => setSl({ sarlavha: '', matn: '', mahsulot_id: d.mahsulotlar.find((p) => p.rasm)?.id || null, faol: true, tartib: d.kirish_slaydlar.length })}><IPlus size={16} /> Slayd</button></h2>
        <div className="sls">
          {d.kirish_slaydlar.map((s, i) => {
            const p = d.mahsulotlar.find((x) => x.id === s.mahsulot_id)
            return (
              <div key={s.id} className={'sli' + (s.faol === false ? ' dim' : '')}>
                <div className="sli-i">{p?.rasm ? <img src={rs(p.rasm)} alt="" /> : null}<span>{i + 1}</span></div>
                <b>{s.sarlavha.split('\n').map((x, k) => <span key={k}>{x}</span>)}</b>
                <p>{s.matn}</p>
                <div className="sli-a">
                  <button className="ib" disabled={!i} onClick={() => tartib('kirish_slaydlar', i, -1)} aria-label="Oldinga"><IUp size={16} /></button>
                  <button className="ib" disabled={i === d.kirish_slaydlar.length - 1} onClick={() => tartib('kirish_slaydlar', i, 1)} aria-label="Orqaga"><IDown size={16} /></button>
                  <Toggle kichik on={s.faol !== false} onChange={(v) => faol('kirish_slaydlar', s, v)} label="Ko‘rinadi" />
                  <button className="ib" onClick={() => setSl(s)} aria-label="Tahrirlash"><IEdit size={18} /></button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {ban && <BannerTahrir b={ban} d={d} baza={baza} setD={setD} toast={toast} onClose={() => setBan(null)} />}
      {sl && <SlaydTahrir s={sl} d={d} baza={baza} setD={setD} toast={toast} onClose={() => setSl(null)} />}
      {promo && <PromoTahrir d={d} baza={baza} setD={setD} toast={toast} onClose={() => setPromo(false)} />}
    </>
  )
}

function Qayerga({ f, set, d }) {
  const tur = f.mahsulot_id ? 'm' : f.kategoriya_id ? 'k' : ''
  return <>
    <Field label="Bosilganda">
      <select value={tur} onChange={(e) => set(e.target.value === 'm' ? { mahsulot_id: d.mahsulotlar[0].id, kategoriya_id: null } : e.target.value === 'k' ? { kategoriya_id: d.kategoriyalar[0].id, mahsulot_id: null } : { kategoriya_id: null, mahsulot_id: null })}>
        <option value="">Hech narsa</option><option value="k">Kategoriyani ochadi</option><option value="m">Mahsulotni ochadi</option>
      </select>
    </Field>
    {tur === 'k' && <Field label="Kategoriya"><select value={f.kategoriya_id} onChange={(e) => set({ kategoriya_id: Number(e.target.value) })}>{d.kategoriyalar.map((k) => <option key={k.id} value={k.id}>{k.nomi}</option>)}</select></Field>}
    {tur === 'm' && <Field label="Mahsulot"><select value={f.mahsulot_id} onChange={(e) => set({ mahsulot_id: Number(e.target.value) })}>{d.mahsulotlar.map((p) => <option key={p.id} value={p.id}>{p.nomi}</option>)}</select></Field>}
  </>
}

function useSaqla(jadval, { baza, setD, toast, onClose }) {
  const [yuk, setYuk] = useState(false)
  const tasdiq = useTasdiq()
  const saqla = async (qator) => {
    setYuk(true)
    try {
      const r = await baza.saqla(jadval, qator)
      setD((x) => ({ ...x, [jadval]: x[jadval].some((y) => y.id === r.id) ? x[jadval].map((y) => (y.id === r.id ? r : y)) : [...x[jadval], r] }))
      toast('Saqlandi — mini-app’da darhol ko‘rinadi'); onClose()
    } catch (e) { toast(e.message) } finally { setYuk(false) }
  }
  const ochir = async (id) => {
    if (!(await tasdiq('O‘chirilsinmi?', 'O‘chirish'))) return
    try { await baza.ochir(jadval, id); setD((x) => ({ ...x, [jadval]: x[jadval].filter((y) => y.id !== id) })); toast('O‘chirildi'); onClose() } catch (e) { toast(e.message) }
  }
  return { yuk, setYuk, saqla, ochir }
}

function BannerTahrir({ b, d, baza, setD, toast, onClose }) {
  const [f, setF] = useState(b)
  const [rasm, setRasm] = useState(null)
  const set = (o) => setF((x) => ({ ...x, ...o }))
  const { yuk, setYuk, saqla, ochir } = useSaqla('bannerlar', { baza, setD, toast, onClose })
  const yubor = async () => {
    if (!rasm && !f.rasm) return toast('Rasm tanlang')
    setYuk(true)
    try {
      const url = rasm ? await baza.rasmYukla(await blobdan(rasm.data), 'banner') : f.rasm
      await saqla({ id: f.id, rasm: url, alt: f.alt, kategoriya_id: f.kategoriya_id, mahsulot_id: f.mahsulot_id, faol: f.faol, tartib: f.tartib })
    } catch (e) { toast(e.message); setYuk(false) }
  }
  return (
    <Sheet title={b.id ? 'Bannerni tahrirlash' : 'Yangi banner'} sub="Tavsiya: 880×400 px, matni chetda emas" onClose={onClose} keng
      footer={<>{b.id && <button className="b ghost danger-t" onClick={() => ochir(b.id)}>O‘chirish</button>}<span className="sp" /><button className="b ghost" onClick={onClose}>Bekor</button><button className="b" disabled={yuk} onClick={yubor}>{yuk ? 'Saqlanmoqda…' : 'Saqlash'}</button></>}>
      <RasmTanla src={rasm?.data || f.rasm} onFile={async (file) => { try { setRasm(await rasmSiq(file, 1200)) } catch (e) { toast(e.message) } }} nisbat="880 / 400" yozuv="Banner rasmi (880×400)" />
      <div className="frm mt">
        <Field label="Nomi (ko‘rinmaydi, o‘qib beriladi)" w={2}><input value={f.alt} onChange={(e) => set({ alt: e.target.value })} placeholder="Masalan: Kuzning iliq ta’mlari" /></Field>
        <Qayerga f={f} set={set} d={d} />
      </div>
    </Sheet>
  )
}

function SlaydTahrir({ s, d, baza, setD, toast, onClose }) {
  const [f, setF] = useState(s)
  const set = (o) => setF((x) => ({ ...x, ...o }))
  const { yuk, saqla, ochir } = useSaqla('kirish_slaydlar', { baza, setD, toast, onClose })
  return (
    <Sheet title={s.id ? 'Slaydni tahrirlash' : 'Yangi slayd'} onClose={onClose}
      footer={<>{s.id && <button className="b ghost danger-t" onClick={() => ochir(s.id)}>O‘chirish</button>}<span className="sp" /><button className="b ghost" onClick={onClose}>Bekor</button><button className="b" disabled={yuk || !f.sarlavha.trim()} onClick={() => saqla({ id: f.id, sarlavha: f.sarlavha.trim(), matn: f.matn.trim(), mahsulot_id: f.mahsulot_id, faol: f.faol, tartib: f.tartib })}>Saqlash</button></>}>
      <div className="frm">
        <Field label="Sarlavha" hint="Yangi qatorga o‘tish uchun Enter" w={2}><textarea rows={2} value={f.sarlavha} onChange={(e) => set({ sarlavha: e.target.value })} placeholder={'Qahva —\nbir bosishda'} /></Field>
        <Field label="Matn" w={2}><textarea rows={2} value={f.matn} onChange={(e) => set({ matn: e.target.value })} /></Field>
        <Field label="Rasm — qaysi mahsulotniki" w={2}><select value={f.mahsulot_id || ''} onChange={(e) => set({ mahsulot_id: Number(e.target.value) || null })}><option value="">Logo</option>{d.mahsulotlar.map((p) => <option key={p.id} value={p.id}>{p.nomi}{p.rasm ? '' : ' (rasmsiz)'}</option>)}</select></Field>
      </div>
    </Sheet>
  )
}

function PromoTahrir({ d, baza, setD, toast, onClose }) {
  const [on, setOn] = useState(!!d.kafe.promo)
  const [f, setF] = useState(d.kafe.promo || { kichik: 'Faqat bugun', katta: '−20%', pastki: '', mahsulot_id: d.mahsulotlar[0]?.id })
  const set = (o) => setF((x) => ({ ...x, ...o }))
  const saqla = async () => {
    try { const r = await baza.saqla('kafe', { promo: on ? f : null }); setD((x) => ({ ...x, kafe: { ...x.kafe, promo: r.promo } })); toast('Saqlandi'); onClose() } catch (e) { toast(e.message) }
  }
  return (
    <Sheet title="Aksiya kartochkasi" sub="Bosh sahifadagi karuselda birinchi" onClose={onClose} footer={<><span className="sp" /><button className="b ghost" onClick={onClose}>Bekor</button><button className="b" onClick={saqla}>Saqlash</button></>}>
      <label className="sw mb"><Toggle on={on} onChange={setOn} label="Ko‘rinadi" /><span>{on ? 'Ko‘rinadi' : 'O‘chirilgan'}</span></label>
      {on && <div className="frm">
        <Field label="Kichik yozuv"><input value={f.kichik} onChange={(e) => set({ kichik: e.target.value })} /></Field>
        <Field label="Katta yozuv"><input value={f.katta} onChange={(e) => set({ katta: e.target.value })} /></Field>
        <Field label="Pastki yozuv" w={2}><input value={f.pastki} onChange={(e) => set({ pastki: e.target.value })} placeholder="Kapuchino ertalab" /></Field>
        <Field label="Mahsulot (rasm va «Buyurtma» tugmasi)" w={2}><select value={f.mahsulot_id || ''} onChange={(e) => set({ mahsulot_id: Number(e.target.value) })}>{d.mahsulotlar.map((p) => <option key={p.id} value={p.id}>{p.nomi}</option>)}</select></Field>
      </div>}
    </Sheet>
  )
}
