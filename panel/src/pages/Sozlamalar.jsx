import { useState } from 'react'
import { Toggle, Field, Bosh, useTasdiq } from '../ui'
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
  const xodimFilial = async (x, filial_id) => {
    try { await baza.saqla('xodimlar', { user_id: x.user_id, filial_id }); setD((s) => ({ ...s, xodimlar: s.xodimlar.map((y) => (y.user_id === x.user_id ? { ...y, filial_id } : y)) })); toast('Saqlandi') } catch (e) { toast(e.message) }
  }

  return (
    <div className="g2">
      <section className="crd">
        <h2>Kafe</h2>
        <label className="sw mb"><Toggle on={d.kafe.qabul_ochiq !== false} onChange={umumiyPauza} label="Hamma filiallarda buyurtma qabul" /><span>{d.kafe.qabul_ochiq !== false ? 'Buyurtmalar qabul qilinmoqda' : 'Hamma filiallar pauzada'}</span></label>
        <div className="frm">
          <Field label="Nomi" w={2}><input value={k.nomi} onChange={(e) => set({ nomi: e.target.value })} /></Field>
          <Field label="Bonus karta" hint="0 — o‘chirilgan; 6 — har 6-buyurtma sovg‘a"><input inputMode="numeric" value={k.bonus_har} onChange={(e) => set({ bonus_har: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="Mahsulot rasmlari"><select value={k.rasm_uslubi} onChange={(e) => set({ rasm_uslubi: e.target.value })}><option value="asl">Asl fon bilan</option><option value="fonsiz">Fonsiz (kesilgan)</option></select></Field>
          <Field label="To‘lov usullari" hint="Vergul bilan: Olishda to‘layman, Click, Payme" w={2}><input value={k.tolov} onChange={(e) => set({ tolov: e.target.value })} /></Field>
        </div>
        <div className="row-r"><button className="b" onClick={saqla}>Saqlash</button></div>
      </section>

      <section className="crd">
        <h2>Xodimlar</h2>
        {(d.xodimlar || []).length ? (
          <ul className="xl">
            {d.xodimlar.map((x) => (
              <li key={x.user_id}>
                <span className="me-a">{(x.ism || '?')[0]}</span>
                <div><b>{x.ism || x.email || 'Xodim'}</b><small>{x.rol === 'admin' ? 'Admin — hamma bo‘limlar' : 'Barista — buyurtmalar va stop-list'}</small></div>
                {x.rol === 'barista' && (
                  <select className="sel sm" value={x.filial_id || ''} onChange={(e) => xodimFilial(x, Number(e.target.value) || null)} aria-label="Filiali">
                    <option value="">Hamma filiallar</option>{filiallar.map((f) => <option key={f.id} value={f.id}>{f.nomi}</option>)}
                  </select>
                )}
              </li>
            ))}
          </ul>
        ) : <Bosh>Xodimlar hali qo‘shilmagan</Bosh>}
        <p className="hint">Yangi xodim: Supabase → Authentication → Users → <b>Add user</b> (email va parol), keyin shu ro‘yxatga qo‘shiladi. Barista faqat o‘z filialining buyurtmalarini ko‘radi.</p>
        {baza.namuna && <button className="lnk" onClick={async () => { if (await tasdiq('Namunadagi o‘zgarishlar o‘chirilib, boshidan boshlansinmi?', 'Tozalash')) { demoTozala(); location.reload() } }}>Namunani boshidan boshlash</button>}
      </section>
    </div>
  )
}
