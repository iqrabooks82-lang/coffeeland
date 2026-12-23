import { useState } from 'react'
import { useEffect } from 'react'
import { Toggle, Field, Bosh, Sheet, IPlus, IEdit, useTasdiq } from '../ui'
import { demoTozala } from '../demo'

export default function Sozlamalar({ baza, d, setD, toast, filiallar }) {
  const [k, setK] = useState({ nomi: d.kafe.nomi, bonus_har: d.kafe.bonus_har || 0, rasm_uslubi: d.kafe.rasm_uslubi || 'asl', tolov: (d.kafe.tolov || []).join(', ') })
  const tasdiq = useTasdiq()
  const set = (o) => setK((x) => ({ ...x, ...o }))
  const saqla = async () => {
    try {
      const r = await baza.saqla('kafe', { nomi: k.nomi.trim(), bonus_har: Number(k.bonus_har) || 0, rasm_uslubi: k.rasm_uslubi, tolov: k.tolov.split(',').map((x) => x.trim()).filter(Boolean) })
      setD((x) => ({ ...x, kafe: { ...x.kafe, ...r } })); toast('Saqlandi')
    } catch (e) { toast(e.message) }
  }
  const umumiyPauza = async (v) => {
    if (!v && !(await tasdiq('Hamma filiallarda buyurtma qabul qilish to‘xtatilsinmi?', 'To‘xtatish'))) return
    try { await baza.kafeQabul(v); setD((x) => ({ ...x, kafe: { ...x.kafe, qabul_ochiq: v } })); toast(v ? 'Buyurtmalar qabul qilinmoqda' : 'Hamma filiallar pauzada') } catch (e) { toast(e.message) }
  }

  return (
    <div className="g2">
      <section className="crd">
        <h2>Kafe</h2>
        <label className="sw mb"><Toggle on={d.kafe.qabul_ochiq !== false} onChange={umumiyPauza} label="Hamma filiallarda buyurtma qabul" /><span>{d.kafe.qabul_ochiq !== false ? 'Buyurtmalar qabul qilinmoqda' : 'Hamma filiallar pauzada'}</span></label>
        <div className="frm">
          <Field label="Nomi" w={2}><input value={k.nomi} onChange={(e) => set({ nomi: e.target.value })} /></Field>
          <Field label="Sodiqlik kartasi" hint="Har nechanchi ichimlik sovg‘a: 6 — har 6-si; 0 — o‘chirilgan"><input inputMode="numeric" value={k.bonus_har} onChange={(e) => set({ bonus_har: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="Mahsulot rasmlari"><select value={k.rasm_uslubi} onChange={(e) => set({ rasm_uslubi: e.target.value })}><option value="asl">Asl fon bilan</option><option value="fonsiz">Fonsiz (kesilgan)</option></select></Field>
          <Field label="To‘lov usullari" hint="Vergul bilan: Olishda to‘layman, Click, Payme" w={2}><input value={k.tolov} onChange={(e) => set({ tolov: e.target.value })} /></Field>
        </div>
        <div className="row-r"><button className="b" onClick={saqla}>Saqlash</button></div>
      </section>

      <Xodimlar baza={baza} filiallar={filiallar} toast={toast} />
    </div>
  )
}

const vaqt = (iso) => (iso ? new Date(iso).toLocaleString('uz-UZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'hali kirmagan')
const tasodifiyParol = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; const r = crypto.getRandomValues(new Uint32Array(10)); r.forEach((n) => { s += a[n % a.length] }); return s.slice(0, 5) + '-' + s.slice(5) }

function Xodimlar({ baza, filiallar, toast }) {
  const [l, setL] = useState(null)
  const [xato, setXato] = useState('')
  const [tah, setTah] = useState(null)
  const yukla = () => baza.xodim('royxat').then(setL).catch((e) => setXato(e.message))
  useEffect(() => { yukla() }, [])
  const filNom = (id) => filiallar.find((f) => f.id === id)?.nomi || 'hamma filiallar'
  return (
    <section className="crd">
      <h2>Xodimlar <span className="sp" /><button className="b sm" onClick={() => setTah({ ism: '', email: '', parol: tasodifiyParol(), rol: 'barista', filial_id: filiallar[0]?.id || null })}><IPlus size={16} /> Xodim qo‘shish</button></h2>
      {xato && <p className="err">{xato}</p>}
      {!l && !xato && <div className="skl" style={{ height: 120 }} />}
      {l && (l.length ? (
        <ul className="xl">
          {l.map((x) => (
            <li key={x.user_id}>
              <span className="me-a">{(x.ism || x.email || '?')[0].toUpperCase()}</span>
              <div><b>{x.ism || x.email}{x.men ? ' (siz)' : ''}</b><small>{x.email}{x.email ? ' · ' : ''}{x.rol === 'admin' ? 'Admin — hamma bo‘limlar' : `Barista — ${filNom(x.filial_id)}`}{x.oxirgi_kirish !== undefined ? ` · oxirgi kirish: ${vaqt(x.oxirgi_kirish)}` : ''}</small></div>
              <span className={'st ' + (x.rol === 'admin' ? 'ok' : '')}>{x.rol === 'admin' ? 'Admin' : 'Barista'}</span>
              <button className="ib" onClick={() => setTah({ ...x })} aria-label={`${x.ism || x.email} sozlamalari`}><IEdit size={18} /></button>
            </li>
          ))}
        </ul>
      ) : <Bosh>Xodimlar hali qo‘shilmagan</Bosh>)}
      <p className="hint">Barista faqat o‘z filialining buyurtmalari va stop-listini ko‘radi. Admin — hamma bo‘limlarni.</p>
      {tah && <XodimOyna x={tah} baza={baza} filiallar={filiallar} toast={toast} onClose={() => setTah(null)} onSaqlandi={() => { setTah(null); yukla() }} />}
    </section>
  )
}

function XodimOyna({ x, baza, filiallar, toast, onClose, onSaqlandi }) {
  const yangi = !x.user_id
  const [f, setF] = useState({ ...x, yangiParol: '' })
  const [yuk, setYuk] = useState(false)
  const [korsat, setKorsat] = useState(yangi)
  const tasdiq = useTasdiq()
  const set = (o) => setF((y) => ({ ...y, ...o }))
  const saqla = async () => {
    setYuk(true)
    try {
      if (yangi) {
        await baza.xodim('yarat', { email: f.email, parol: f.parol, ism: f.ism, rol: f.rol, filial_id: f.filial_id })
        toast(`${f.email} qo‘shildi — parolni xodimga bering`)
      } else {
        await baza.xodim('yangila', { user_id: f.user_id, ism: f.ism, rol: f.rol, filial_id: f.filial_id })
        if (f.yangiParol) await baza.xodim('parol', { user_id: f.user_id, parol: f.yangiParol })
        toast(f.yangiParol ? 'Saqlandi, parol yangilandi' : 'Saqlandi')
      }
      onSaqlandi()
    } catch (e) { toast(e.message) } finally { setYuk(false) }
  }
  const ochir = async () => {
    if (!(await tasdiq(`${f.ism || f.email} panelga boshqa kira olmaydi. Davom etilsinmi?`, 'Kirishni yopish'))) return
    try { await baza.xodim('ochir', { user_id: f.user_id }); toast('Xodim o‘chirildi'); onSaqlandi() } catch (e) { toast(e.message) }
  }
  return (
    <Sheet title={yangi ? 'Yangi xodim' : (f.ism || f.email)} sub={yangi ? 'Akkaunt shu zahoti ochiladi — email tasdiqlash shart emas' : f.email} onClose={onClose}
      footer={<>{!yangi && !x.men && <button className="b ghost danger-t" onClick={ochir}>Kirishni yopish</button>}<span className="sp" /><button className="b ghost" onClick={onClose}>Bekor</button><button className="b" disabled={yuk} onClick={saqla}>{yuk ? 'Saqlanmoqda…' : yangi ? 'Qo‘shish' : 'Saqlash'}</button></>}>
      <div className="frm">
        <Field label="Ismi" w={2}><input value={f.ism || ''} onChange={(e) => set({ ism: e.target.value })} placeholder="Masalan: Dilshod" /></Field>
        {yangi && <Field label="Email (kirish uchun)" w={2}><input type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} placeholder="barista@coffeeland.uz" autoComplete="off" /></Field>}
        <Field label={yangi ? 'Vaqtinchalik parol' : 'Yangi parol'} hint={yangi ? 'Xodimga bering — kamida 8 belgi' : 'Bo‘sh qoldirsangiz, paroli o‘zgarmaydi'} w={2}>
          <div className="pw">
            <input type={korsat ? 'text' : 'password'} value={yangi ? f.parol : f.yangiParol} onChange={(e) => set(yangi ? { parol: e.target.value } : { yangiParol: e.target.value })} autoComplete="new-password" />
            <button type="button" className="b sm ghost" onClick={() => setKorsat(!korsat)}>{korsat ? 'Yashirish' : 'Ko‘rsatish'}</button>
            <button type="button" className="b sm ghost" onClick={() => { set(yangi ? { parol: tasodifiyParol() } : { yangiParol: tasodifiyParol() }); setKorsat(true) }}>Yaratish</button>
          </div>
        </Field>
        <Field label="Roli"><select value={f.rol} onChange={(e) => set({ rol: e.target.value })} disabled={x.men}><option value="barista">Barista</option><option value="admin">Admin</option></select></Field>
        {f.rol === 'barista' && <Field label="Filiali"><select value={f.filial_id || ''} onChange={(e) => set({ filial_id: Number(e.target.value) || null })}><option value="">Hamma filiallar</option>{filiallar.map((y) => <option key={y.id} value={y.id}>{y.nomi}</option>)}</select></Field>}
      </div>
    </Sheet>
  )
}
