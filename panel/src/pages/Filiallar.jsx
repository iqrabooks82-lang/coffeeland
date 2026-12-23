import { useState } from 'react'
import { filialHolat, xaritaUrl } from '../../../src/utils'
import { Toggle, Sheet, Field, IPlus, IEdit, IPin, IClock, Bosh, useTasdiq } from '../ui'

// Xarita havolasidan (Yandex / Google) koordinata olish
export function koordinata(s) {
  const t = String(s || '')
  let m = t.match(/[?&](?:pt|ll)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/) // yandex: lng,lat
  if (m) return { lat: +m[2], lng: +m[1] }
  m = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.match(/[?&]q=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/) || t.match(/^\s*(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)\s*$/)
  if (m) return { lat: +m[1], lng: +m[2] }
  return null
}

export default function Filiallar({ baza, d, setD, toast }) {
  const [tah, setTah] = useState(null)
  const hammasi = d.filiallar
  const almash = async (f, o) => {
    setD((x) => ({ ...x, filiallar: x.filiallar.map((y) => (y.id === f.id ? { ...y, ...o } : y)) }))
    try { await baza.saqla('filiallar', { id: f.id, ...o }) } catch (e) { toast(e.message) }
  }
  return (
    <>
      <div className="bar">
        <p className="lead">{hammasi.filter((f) => f.faol !== false).length} ta faol filial · mijoz mini-app’da tanlaydi</p>
        <button className="b" onClick={() => setTah({ nomi: `${hammasi.length + 1}-filial`, manzil: '', moljal: '', lat: null, lng: null, ish_vaqti: '8:00–22:00', telefon: '', barista_chat_id: '', qabul_ochiq: true, faol: true, slot_daqiqa: 10, slot_sigim: 2, tayyorlash_daqiqa: 10, tartib: hammasi.length + 1 })}><IPlus size={18} /> Filial qo‘shish</button>
      </div>
      <div className="fls">
        {hammasi.map((f) => {
          const h = filialHolat(f)
          return (
            <article key={f.id} className={'fl' + (f.faol === false ? ' dim' : '')}>
              <div className="fl-h"><span className="fl-i"><IPin size={20} /></span><div><b>{f.nomi}</b><small>{f.manzil || 'Manzil kiritilmagan'}</small></div>
                <button className="ib" onClick={() => setTah(f)} aria-label={`${f.nomi}ni tahrirlash`}><IEdit size={18} /></button></div>
              <div className="fl-m">
                <span className={'st ' + (f.faol === false ? '' : h.ok ? 'ok' : 'no')}>{f.faol === false ? 'O‘chirilgan' : h.matn}</span>
                <span><IClock size={14} /> {f.ish_vaqti}</span>
                <span>Navbat: {f.slot_daqiqa || 10} daq / {f.slot_sigim || 2} ta</span>
              </div>
              <div className="fl-c">
                <span className={f.barista_chat_id ? 'okt' : 'warn-t'}>{f.barista_chat_id ? 'Telegram guruh ulangan' : 'Telegram guruh ulanmagan'}</span>
                {xaritaUrl(f) ? <a href={xaritaUrl(f)} target="_blank" rel="noreferrer">Xaritada →</a> : <span className="warn-t">Xaritada joyi yo‘q</span>}
              </div>
              <div className="fl-s">
                <label className="sw"><Toggle kichik on={f.qabul_ochiq !== false} onChange={(v) => almash(f, { qabul_ochiq: v })} label="Buyurtma qabul" /><span>Qabul</span></label>
                <label className="sw"><Toggle kichik on={f.faol !== false} onChange={(v) => almash(f, { faol: v })} label="Mijozga ko‘rinadi" /><span>Ko‘rinadi</span></label>
              </div>
            </article>
          )
        })}
        {!hammasi.length && <Bosh>Filial yo‘q</Bosh>}
      </div>
      {tah && <Tahrir f0={tah} baza={baza} setD={setD} toast={toast} onClose={() => setTah(null)} />}
    </>
  )
}

const [qism0, qism1] = [(s) => (String(s).match(/(\d{1,2})[:.](\d{2})/) || [])[0]?.replace('.', ':') || '', (s) => (String(s).match(/\d{1,2}[:.]\d{2}\D+(\d{1,2}[:.]\d{2})/) || [])[1]?.replace('.', ':') || '']
const pad = (t) => (t && t.length === 4 ? '0' + t : t)

function Tahrir({ f0, baza, setD, toast, onClose }) {
  const [f, setF] = useState({ ...f0, xarita: f0.lat != null ? `${f0.lat}, ${f0.lng}` : '' })
  const [vaqt, setVaqt] = useState([pad(qism0(f0.ish_vaqti)) || '08:00', pad(qism1(f0.ish_vaqti)) || '22:00'])
  const [yuk, setYuk] = useState(false)
  const tasdiq = useTasdiq()
  const set = (o) => setF((x) => ({ ...x, ...o }))
  const k = koordinata(f.xarita)

  const saqla = async () => {
    if (f.nomi.trim().length < 2) return toast('Nomini yozing')
    if (f.xarita && !k) return toast('Xarita havolasidan joyni topa olmadim — koordinatani "41.0089, 70.0937" ko‘rinishida yozing')
    setYuk(true)
    try {
      const ish = `${vaqt[0].replace(/^0/, '')}–${vaqt[1].replace(/^0/, '')}`
      const { xarita, tugagan, ...q } = f
      const r = await baza.saqla('filiallar', { ...q, nomi: f.nomi.trim(), lat: k?.lat ?? null, lng: k?.lng ?? null, ish_vaqti: ish, slot_daqiqa: Number(f.slot_daqiqa), slot_sigim: Number(f.slot_sigim), tayyorlash_daqiqa: Number(f.tayyorlash_daqiqa), barista_chat_id: String(f.barista_chat_id || '').trim() })
      setD((x) => ({ ...x, filiallar: x.filiallar.some((y) => y.id === r.id) ? x.filiallar.map((y) => (y.id === r.id ? r : y)) : [...x.filiallar, r] }))
      toast('Saqlandi'); onClose()
    } catch (e) { toast(e.message) } finally { setYuk(false) }
  }
  const ochir = async () => {
    if (!(await tasdiq(`«${f0.nomi}» butunlay o‘chirilsinmi? Eski buyurtmalar saqlanadi, lekin filialga bog‘lanmay qoladi. Vaqtincha yopish uchun «Ko‘rinadi» ni o‘chiring.`, 'O‘chirish'))) return
    try { await baza.ochir('filiallar', f0.id); setD((x) => ({ ...x, filiallar: x.filiallar.filter((y) => y.id !== f0.id) })); toast('O‘chirildi'); onClose() } catch (e) { toast(e.message) }
  }

  return (
    <Sheet title={f0.id ? f0.nomi : 'Yangi filial'} onClose={onClose} keng
      footer={<>{f0.id && <button className="b ghost danger-t" onClick={ochir}>O‘chirish</button>}<span className="sp" /><button className="b ghost" onClick={onClose}>Bekor</button><button className="b" disabled={yuk} onClick={saqla}>{yuk ? 'Saqlanmoqda…' : 'Saqlash'}</button></>}>
      <div className="frm">
        <Field label="Nomi" w={2}><input value={f.nomi} onChange={(e) => set({ nomi: e.target.value })} /></Field>
        <Field label="Manzil" w={2}><input value={f.manzil} onChange={(e) => set({ manzil: e.target.value })} placeholder="Ko‘cha, uy, shahar" /></Field>
        <Field label="Mo‘ljal"><input value={f.moljal} onChange={(e) => set({ moljal: e.target.value })} placeholder="Bozor yonida" /></Field>
        <Field label="Telefon"><input value={f.telefon} onChange={(e) => set({ telefon: e.target.value })} inputMode="tel" /></Field>
        <Field label="Xaritadagi joyi" hint={k ? `Topildi: ${k.lat.toFixed(5)}, ${k.lng.toFixed(5)}` : 'Yandex yoki Google xaritadan havolani qo‘ying'} w={2}><input value={f.xarita} onChange={(e) => set({ xarita: e.target.value })} placeholder="https://yandex.uz/maps/?pt=70.09,41.00…" /></Field>
        <Field label="Ochiladi"><input type="time" value={vaqt[0]} onChange={(e) => setVaqt([e.target.value, vaqt[1]])} /></Field>
        <Field label="Yopiladi"><input type="time" value={vaqt[1]} onChange={(e) => setVaqt([vaqt[0], e.target.value])} /></Field>
        <Field label="Telegram guruh ID" hint="Guruhga botni qo‘shib, /chatid yozing — chiqqan raqam" w={2}><input value={f.barista_chat_id} onChange={(e) => set({ barista_chat_id: e.target.value })} placeholder="-1001234567890" /></Field>
      </div>
      <h3 className="sh3">Navbat</h3>
      <p className="hint">Mijoz olib ketish vaqtini tanlaydi. Bitta oraliqqa sig‘imdan ortiq buyurtma tushmaydi — to‘lgan vaqt mini-app’da «band» bo‘ladi.</p>
      <div className="frm f3">
        <Field label="Oraliq"><select value={f.slot_daqiqa} onChange={(e) => set({ slot_daqiqa: Number(e.target.value) })}>{[5, 10, 15, 20, 30].map((v) => <option key={v} value={v}>{v} daqiqa</option>)}</select></Field>
        <Field label="Sig‘im"><select value={f.slot_sigim} onChange={(e) => set({ slot_sigim: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 8, 10].map((v) => <option key={v} value={v}>{v} ta buyurtma</option>)}</select></Field>
        <Field label="Eng erta"><select value={f.tayyorlash_daqiqa} onChange={(e) => set({ tayyorlash_daqiqa: Number(e.target.value) })}>{[5, 10, 15, 20, 30].map((v) => <option key={v} value={v}>{v} daq keyin</option>)}</select></Field>
      </div>
      <p className="hint">Hozirgi sozlama: har {f.slot_daqiqa} daqiqaga {f.slot_sigim} ta buyurtma — soatiga {Math.round((60 / f.slot_daqiqa) * f.slot_sigim)} tagacha.</p>
    </Sheet>
  )
}
