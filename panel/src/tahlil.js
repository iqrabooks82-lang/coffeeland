// Sotuvlar tahlili va tavsiyalar — buyurtmalar ro'yxatidan hisoblanadi (namuna ham, haqiqiy baza ham bir xil yo'l)
import { som } from '../../src/utils'

const UTC5 = 5 * 3600000
const soati = (iso) => new Date(Date.parse(iso) + UTC5).getUTCHours()
const haftaKuni = (kun) => new Date(kun + 'T12:00:00Z').getUTCDay()
const HAFTA = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']
const foiz = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null)
const yaxlit = (n) => Math.round(n / 1000) * 1000

function asosiy(l) {
  const ok = l.filter((o) => o.holat !== 'bekor')
  const tushum = ok.reduce((a, o) => a + o.jami, 0)
  return { tushum, soni: ok.length, ortacha: ok.length ? Math.round(tushum / ok.length) : 0, mijozlar: new Set(ok.map((o) => o.tg_id)).size, bekor: l.length - ok.length, jami: l.length }
}

// davr: { l (shu davr), oldingi (avvalgi teng davr), kunlar: ['2026-12-01', ...] }
export function tahlil({ l, oldingi, kunlar, mahsulotlar, filiallar }) {
  const ok = l.filter((o) => o.holat !== 'bekor')
  const k = asosiy(l)
  const oldingiKun = new Set(oldingi.map((o) => o.kun)).size
  const solishtir = oldingiKun >= Math.max(1, Math.ceil(kunlar.length * 0.6))
  const ko = asosiy(solishtir ? oldingi : [])

  const kunMap = Object.fromEntries(kunlar.map((d) => [d, { kun: d, tushum: 0, soni: 0 }]))
  ok.forEach((o) => { const x = kunMap[o.kun]; if (x) { x.tushum += o.jami; x.soni++ } })

  const mah = {}
  const juft = {}
  ok.forEach((o) => {
    const ids = [...new Set(o.qatorlar.map((q) => q.id))]
    o.qatorlar.forEach((q) => { const m = (mah[q.id] ||= { id: q.id, nomi: q.nomi, soni: 0, tushum: 0, buyurtma: 0 }); m.soni += q.soni; m.tushum += q.summa })
    ids.forEach((id) => { mah[id].buyurtma++ })
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const [a, b] = ids[i] < ids[j] ? [ids[i], ids[j]] : [ids[j], ids[i]]
      juft[a + '-' + b] = (juft[a + '-' + b] || 0) + 1
    }
  })
  const top = Object.values(mah).sort((a, b) => b.soni - a.soni)
  const faolMah = mahsulotlar.filter((p) => p.faol !== false)
  const sotilmagan = faolMah.filter((p) => !mah[p.id]).map((p) => ({ id: p.id, nomi: p.nomi, soni: 0, tushum: 0, buyurtma: 0 }))

  const soatlar = Array.from({ length: 24 }, (_, s) => ({ soat: s, soni: 0 }))
  ok.forEach((o) => { soatlar[soati(o.olish_vaqti || o.created_at)].soni++ })

  const hafta = HAFTA.map((nom, i) => ({ nom, i, tushum: 0, kun: 0 }))
  kunlar.forEach((d) => { hafta[haftaKuni(d)].kun++ })
  ok.forEach((o) => { hafta[haftaKuni(o.kun)].tushum += o.jami })

  const fil = filiallar.map((f) => ({ id: f.id, nomi: f.nomi, ...asosiy(l.filter((o) => o.filial_id === f.id)) }))

  // Navbat: har soatda to'lib qolgan oraliqlar ulushi (filial bo'yicha)
  const slot = {}
  l.filter((o) => o.holat !== 'bekor' && o.olish_vaqti).forEach((o) => { const key = o.filial_id + '|' + o.olish_vaqti; slot[key] = (slot[key] || 0) + 1 })
  const tola = {}
  Object.entries(slot).forEach(([key, n]) => {
    const [fid, t] = key.split('|'); const f = filiallar.find((x) => x.id === +fid); const s = soati(t)
    const r = (tola[fid + '|' + s] ||= { filial: f?.nomi || '', soat: s, tola: 0, jami: 0 })
    r.jami++; if (n >= (f?.slot_sigim || 2)) r.tola++
  })

  const mijozSoni = {}
  ok.forEach((o) => { mijozSoni[o.tg_id] = (mijozSoni[o.tg_id] || 0) + 1 })
  const qaytgan = Object.values(mijozSoni).filter((n) => n > 1).length

  return {
    k, ko,
    delta: solishtir ? { tushum: foiz(k.tushum, ko.tushum), soni: foiz(k.soni, ko.soni), ortacha: foiz(k.ortacha, ko.ortacha), mijozlar: foiz(k.mijozlar, ko.mijozlar) } : {},
    kunlik: kunlar.map((d) => kunMap[d]),
    top, sotilmagan, soatlar, hafta, filiallar: fil,
    juftlar: Object.entries(juft).map(([key, n]) => {
      const [a, b] = key.split('-').map(Number)
      const lift = ok.length ? (n * ok.length) / ((mah[a]?.buyurtma || 1) * (mah[b]?.buyurtma || 1)) : 0
      return { a: mah[a], b: mah[b], n, lift }
    }).sort((x, y) => y.n - x.n),
    tola: Object.values(tola).filter((x) => x.jami >= 6).sort((a, b) => b.tola / b.jami - a.tola / a.jami),
    qaytgan, mijozJami: Object.keys(mijozSoni).length,
  }
}

// Avtomatik tavsiyalar: { tur: 'yaxshi' | 'diqqat' | 'goya', sarlavha, matn }
export function tavsiyalar(t, { mahsulotlar, kafe, kunSoni }) {
  const out = []
  const { k, ko } = t
  if (!k.soni) return [{ tur: 'goya', sarlavha: 'Hali ma’lumot kam', matn: 'Buyurtmalar ko‘paygach, shu yerda sotuvlarga qarab tavsiyalar chiqadi.' }]

  const d = t.delta.tushum
  if (d != null && Math.abs(d) >= 3) {
    out.push(d > 0
      ? { tur: 'yaxshi', sarlavha: `Tushum ${d}% oshdi`, matn: `Oldingi ${kunSoni} kunga nisbatan: ${som(k.tushum)} (avval ${som(ko.tushum)}). O‘rtacha chek ${t.delta.ortacha > 0 ? '+' : ''}${t.delta.ortacha ?? 0}%.` }
      : { tur: 'diqqat', sarlavha: `Tushum ${Math.abs(d)}% kamaydi`, matn: `Oldingi ${kunSoni} kunga nisbatan. Aksiya yoki kanalda yangi post bilan mijozlarni qaytaring.` })
  }

  const j = t.juftlar.find((x) => x.n >= 8 && x.lift > 1.2 && x.a && x.b)
  if (j) {
    const pa = mahsulotlar.find((p) => p.id === j.a.id), pb = mahsulotlar.find((p) => p.id === j.b.id)
    const narx = (pa ? pa.aksiya_narx ?? pa.narx : 0) + (pb ? pb.aksiya_narx ?? pb.narx : 0)
    out.push({ tur: 'goya', sarlavha: `Kombo: ${j.a.nomi} + ${j.b.nomi}`, matn: `Ikkalasi ${j.n} marta birga olindi — tasodifdan ${j.lift.toFixed(1)} barobar ko‘p. Kombo qiling: ${som(narx)} o‘rniga ${som(yaxlit(narx * 0.9))}.` })
  }

  const tola = t.tola.find((x) => x.tola / x.jami >= 0.5)
  if (tola) {
    out.push({ tur: 'diqqat', sarlavha: `${tola.filial}da ${String(tola.soat).padStart(2, '0')}:00 navbati to‘lib qolyapti`, matn: `Shu soatdagi vaqtlarning ${Math.round((tola.tola / tola.jami) * 100)}% to‘liq band bo‘lgan. Filial sozlamasida sig‘imni 2 dan 3 ga oshiring yoki shu soatga qo‘shimcha barista qo‘ying.` })
  }

  const s = [...t.soatlar].sort((a, b) => b.soni - a.soni)[0]
  if (s?.soni) {
    const ulush = Math.round((s.soni / k.soni) * 100)
    out.push({ tur: 'goya', sarlavha: `Eng gavjum vaqt — ${String(s.soat).padStart(2, '0')}:00–${String(s.soat + 1).padStart(2, '0')}:00`, matn: `Buyurtmalarning ${ulush}% shu soatda. Bu vaqtda kassada ikki kishi tursin, sut va stakanlarni oldindan tayyorlab qo‘ying.` })
  }
  const ish = t.soatlar.filter((x) => x.soat >= 9 && x.soat <= 20)
  const sust = [...ish].sort((a, b) => a.soni - b.soni)[0]
  if (sust && s && sust.soni < s.soni * 0.35) {
    out.push({ tur: 'goya', sarlavha: `${String(sust.soat).padStart(2, '0')}:00 atrofi sust`, matn: `Bu soatda eng gavjum soatdan ${Math.round(s.soni / Math.max(1, sust.soni))} barobar kam buyurtma. “Kunduzgi qahva −15%” kabi faqat shu vaqtga aksiya qo‘ying.` })
  }

  const rasmli = mahsulotlar.filter((p) => p.faol !== false && p.rasm), rasmsiz = mahsulotlar.filter((p) => p.faol !== false && !p.rasm)
  if (rasmli.length && rasmsiz.length >= 3) {
    const ort = (l) => l.reduce((a, p) => a + (t.top.find((x) => x.id === p.id)?.soni || 0), 0) / l.length
    const b = ort(rasmli) / Math.max(1, ort(rasmsiz))
    if (b > 1.5) out.push({ tur: 'diqqat', sarlavha: `${rasmsiz.length} ta mahsulotning rasmi yo‘q`, matn: `Rasmi bor mahsulotlar o‘rtacha ${b.toFixed(1)} barobar ko‘p sotilyapti. «Menyu» bo‘limida rasm qo‘ying: ${rasmsiz.slice(0, 4).map((p) => p.nomi).join(', ')}${rasmsiz.length > 4 ? '…' : ''}.` })
  }

  const ortacha = k.soni / Math.max(1, t.top.length)
  const kam = [...t.top.filter((x) => x.soni < ortacha * 0.15), ...t.sotilmagan].slice(0, 4)
  if (kam.length >= 2) out.push({ tur: 'goya', sarlavha: 'Kam sotilayotganlar', matn: `${kam.map((x) => `${x.nomi} (${x.soni})`).join(', ')} — ${kunSoni} kunda juda kam. Aksiya qiling, boshqa nom bering yoki menyudan olib tashlang.` })

  const dam = t.hafta.filter((h) => h.i === 0 || h.i === 6), ishK = t.hafta.filter((h) => h.i > 0 && h.i < 6)
  const o = (l) => l.reduce((a, h) => a + h.tushum, 0) / Math.max(1, l.reduce((a, h) => a + h.kun, 0))
  const dd = foiz(o(dam), o(ishK))
  if (dd != null && dd >= 12) out.push({ tur: 'goya', sarlavha: `Dam olish kunlari ${dd}% ko‘p savdo`, matn: 'Shanba-yakshanba uchun oilaviy taklif qiling: 2 ta ichimlik + shirinlik. Juma kuni kanalda e’lon bering.' })

  if (t.filiallar.length > 1) {
    const f = [...t.filiallar].filter((x) => x.soni).sort((a, b) => b.ortacha - a.ortacha)
    if (f.length > 1) {
      const fr = foiz(f.at(-1).ortacha, f[0].ortacha)
      if (fr != null && fr <= -8) out.push({ tur: 'diqqat', sarlavha: `${f.at(-1).nomi}da o‘rtacha chek ${Math.abs(fr)}% past`, matn: `${som(f.at(-1).ortacha)} va ${f[0].nomi}da ${som(f[0].ortacha)}. Kassada “shirinlik ham olasizmi?” deb so‘rash odat bo‘lsin.` })
    }
  }

  const bekor = k.jami ? Math.round((k.bekor / k.jami) * 100) : 0
  if (bekor >= 5) out.push({ tur: 'diqqat', sarlavha: `Bekor qilinganlar ${bekor}%`, matn: `${k.bekor} ta buyurtma bekor bo‘ldi. Ko‘pincha sababi — tugagan mahsulot. Stop-listni o‘z vaqtida yangilang.` })

  if (t.mijozJami >= 10) {
    const q = Math.round((t.qaytgan / t.mijozJami) * 100)
    out.push(Number(kafe?.bonus_har) > 0
      ? { tur: 'yaxshi', sarlavha: `Mijozlarning ${q}% qayta keldi`, matn: 'Bonus karta ishlayapti. Qaytgan mijozlarga bot orqali yangi mahsulot haqida xabar yuboring.' }
      : { tur: 'goya', sarlavha: `Mijozlarning ${q}% qayta keldi`, matn: 'Bonus kartani yoqing (masalan, har 6-ichimlik sovg‘a) — doimiy mijozlar ulushini oshiradi. «Sozlamalar» bo‘limida.' })
  }
  return out
}
