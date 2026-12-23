// Namuna rejimi: haqiqiy bazasiz ko'rsatish uchun. 35 kunlik sotuv tarixi (har safar bir xil — urug'li tasodif),
// bugungi faol buyurtmalar va har ~40 soniyada yangi buyurtma. O'zgarishlar brauzerda saqlanadi.
import { MOCK_MENYU } from '../../src/mock'

const KUN = 86400000
const UTC5 = 5 * 3600000
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* */ } },
}
export const toshkentKun = (t = Date.now()) => new Date(t + UTC5).toISOString().slice(0, 10)
const soatMin = (t) => new Date(t + UTC5).toISOString().slice(11, 16)

function urug(s) { // mulberry32
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const tanla = (r, l, w) => { let s = w.reduce((a, b) => a + b, 0) * r(); for (let i = 0; i < l.length; i++) { s -= w[i]; if (s <= 0) return l[i] } return l.at(-1) }

const ISMLAR = ['Aziz', 'Madina', 'Jasur', 'Dilnoza', 'Sardor', 'Malika', 'Bekzod', 'Nilufar', 'Otabek', 'Shahnoza', 'Javohir', 'Zarina', 'Sherzod', 'Gulnora', 'Ulug‘bek', 'Kamola', 'Rustam', 'Sevara', 'Doston', 'Feruza']
// Mahsulotlar mashhurligi (rasmi borlari ko'proq sotiladi — tahlil shuni ko'rsatadi)
const OGIRLIK = { 1: 4, 2: 6, 3: 22, 4: 18, 5: 11, 6: 9, 7: 5, 8: 6, 9: 3, 10: 3, 11: 2, 19: 8, 20: 6, 12: 4, 13: 1, 21: 10, 22: 6, 23: 7, 24: 5, 14: 2, 15: 3, 16: 3, 17: 2, 18: 1 }
const SOAT_OG = { 8: 13, 9: 11, 10: 6, 11: 5, 12: 7, 13: 8, 14: 5, 15: 3, 16: 4, 17: 6, 18: 9, 19: 9, 20: 6, 21: 3 }
const SHIRINLIK = [21, 22, 23, 24, 14, 15, 16]

function boshlangich() {
  const m = MOCK_MENYU
  return {
    kafe: { id: 1, nomi: m.kafe.nomi, manzil: m.kafe.manzil, ish_vaqti: '8:00–22:00', qabul_ochiq: true, rasm_uslubi: 'asl', bonus_har: 0, tolov: m.tolov, promo: m.promo, barista_chat_id: '' },
    filiallar: m.filiallar.map((f, i) => ({ ...f, tugagan: undefined, faol: true, tartib: i + 1, barista_chat_id: i === 0 ? '-1002233445566' : '' })),
    kategoriyalar: m.kategoriyalar.map((k, i) => ({ ...k, tartib: i, faol: true })),
    mahsulotlar: m.mahsulotlar.map((p, i) => ({ ...p, faol: true, mavjud: true, tartib: i })),
    qoshimchalar: m.qoshimchalar.map((q, i) => ({ ...q, tartib: i, faol: true })),
    bannerlar: m.bannerlar.map((b, i) => ({ id: i + 1, mahsulot_id: null, ...b, tartib: i, faol: true })),
    kirish_slaydlar: m.kirish.map((s, i) => ({ id: i + 1, ...s, tartib: i, faol: true })),
    filial_tugagan: m.filiallar.flatMap((f) => (f.tugagan || []).map((id) => ({ filial_id: f.id, mahsulot_id: id }))),
    xodimlar: [
      { user_id: 'a1', ism: 'Admin', email: 'admin@coffeeland.uz', rol: 'admin', filial_id: null },
      { user_id: 'b1', ism: 'Barista — 1-filial', email: 'barista1@coffeeland.uz', rol: 'barista', filial_id: 1 },
      { user_id: 'b2', ism: 'Barista — 2-filial', email: 'barista2@coffeeland.uz', rol: 'barista', filial_id: 2 },
    ],
  }
}

function qatorYasa(r, mahs, p) {
  const soni = r() < 0.12 ? 2 : 1
  let birlik = p.aksiya_narx ?? p.narx
  const qism = []
  if (p.tanlov) {
    const h = tanla(r, ['S', 'M', 'L'], [5, 4, 1]); qism.push(h); birlik += h === 'M' ? 5000 : h === 'L' ? 10000 : 0
    if (r() < 0.2) { qism.push('Sirop'); birlik += 5000 }
  }
  return { id: p.id, nomi: p.nomi, qism, soni, birlik, summa: birlik * soni }
}

// Bir buyurtma: 1–3 qator; qahvaga ko'pincha shirinlik qo'shiladi (Kapuchino + Trileçe — eng ko'p juft)
function buyurtmaYasa(r, mahs, t, filial, raqam, mijoz, holat, band = null) {
  const p = tanla(r, mahs, mahs.map((x) => OGIRLIK[x.id] || 1))
  const q = [qatorYasa(r, mahs, p)]
  const qahva = p.kategoriya_id <= 2
  if (qahva && r() < (p.id === 3 ? 0.55 : 0.28)) {
    const d = p.id === 3 && r() < 0.6 ? 21 : tanla(r, SHIRINLIK, SHIRINLIK.map((id) => OGIRLIK[id]))
    q.push(qatorYasa(r, mahs, mahs.find((x) => x.id === d)))
  } else if (r() < 0.12) {
    const p2 = tanla(r, mahs, mahs.map((x) => OGIRLIK[x.id] || 1)); if (p2.id !== p.id) q.push(qatorYasa(r, mahs, p2))
  }
  let olish = Math.ceil((t + (10 + r() * 15) * 60000) / 600000) * 600000
  if (band) { while ((band[filial + '|' + olish] || 0) >= 2) olish += 600000; band[filial + '|' + olish] = (band[filial + '|' + olish] || 0) + 1 }
  return {
    id: 0, raqam, kun: toshkentKun(t), tg_id: 900000 + mijoz, ism: ISMLAR[mijoz % ISMLAR.length], telefon: '+998 ' + ('9' + String(10000000 + mijoz * 7919).slice(-8)).replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4'),
    qatorlar: q, jami: q.reduce((a, x) => a + x.summa, 0), olib_ketish: soatMin(olish), olish_vaqti: new Date(olish).toISOString(),
    tolov: 'Olishda to‘layman', izoh: r() < 0.08 ? tanla(r, ['Qopqoq bilan', 'Issiqroq bo‘lsin', 'Shakarsiz', 'Ikki stakan'], [3, 2, 2, 1]) : '',
    filial_id: filial, holat, created_at: new Date(t).toISOString(), updated_at: new Date(t).toISOString(),
  }
}

// O'tgan 65 kun (bugundan oldingi kunlar) — har doim bir xil: 30 kunni oldingi 30 kun bilan solishtirsa bo'ladi
function tarixYasa(mahs) {
  const r = urug(20261223)
  const l = []
  const bugun0 = Date.parse(toshkentKun() + 'T00:00:00+05:00')
  const band = {}
  for (let d = 65; d >= 1; d--) {
    const kun0 = bugun0 - d * KUN
    const hafta = new Date(kun0 + UTC5).getUTCDay() // 0 yakshanba
    const dam = hafta === 0 || hafta === 6
    for (const [filial, asos] of [[1, 44], [2, 27]]) {
      const n = Math.round(asos * (dam ? 1.25 : 1) * (1 + (65 - d) * 0.004) * (0.85 + r() * 0.3))
      let raqam = 0
      const vaqtlar = Array.from({ length: n }, () => {
        const soat = +tanla(r, Object.keys(SOAT_OG), Object.values(SOAT_OG))
        return kun0 + (soat * 60 + Math.floor(r() * 60)) * 60000 - 30 * 60000
      }).sort((a, b) => a - b)
      for (const t of vaqtlar) {
        const mijoz = r() < 0.3 ? Math.floor(r() * 120) : 120 + Math.floor(r() * 4000)
        const bekor = r() < (filial === 2 ? 0.07 : 0.035)
        l.push(buyurtmaYasa(r, mahs, t, filial, ++raqam, mijoz, bekor ? 'bekor' : 'berildi', band))
      }
    }
  }
  return l
}

// Bugungi buyurtmalar: hozirgi vaqt atrofida (namuna istalgan soatda jonli ko'rinsin)
function bugungiYasa(mahs) {
  const r = urug(Math.floor(Date.now() / 3600000))
  const now = Date.now()
  const l = []
  const raqam = { 1: 0, 2: 0 }
  const band = {}
  const reja = [['berildi', 9, -150], ['berildi', 5, -90], ['tayyor', 2, -14], ['tayyorlanmoqda', 3, -9], ['yangi', 4, -3]]
  for (const [holat, n, oldin] of reja) {
    for (let k = 0; k < n; k++) {
      const filial = r() < 0.62 ? 1 : 2
      const t = now + (oldin + k * (holat === 'berildi' ? 9 : 2)) * 60000
      l.push(buyurtmaYasa(r, mahs, t, filial, ++raqam[filial], Math.floor(r() * 300), holat, band))
    }
  }
  return l
}

export function demoHolat() {
  const saqlangan = ls.get('clp_demo', null)
  const b = saqlangan?.v === 3 ? saqlangan.d : boshlangich()
  const tarix = tarixYasa(b.mahsulotlar)
  let bugun = ls.get('clp_demo_bugun', null)
  if (!bugun || bugun.kun !== toshkentKun()) bugun = { kun: toshkentKun(), l: bugungiYasa(b.mahsulotlar) }
  let id = 1
  tarix.forEach((o) => { o.id = id++ })
  bugun.l.forEach((o) => { o.id = o.id || id++ })
  const holat = { ...b, buyurtmalar: [...tarix, ...bugun.l], keyingiId: id + 1000 }
  holat.saqla = () => {
    const { buyurtmalar, saqla, keyingiId, ...d } = holat
    ls.set('clp_demo', { v: 3, d })
    const bk = toshkentKun()
    ls.set('clp_demo_bugun', { kun: bk, l: holat.buyurtmalar.filter((o) => o.kun === bk) })
  }
  holat.yangiBuyurtma = () => {
    const r = urug(Date.now())
    const filial = r() < 0.6 ? 1 : 2
    const bugungi = holat.buyurtmalar.filter((o) => o.kun === toshkentKun() && o.filial_id === filial)
    const tugagan = new Set(holat.filial_tugagan.filter((x) => x.filial_id === filial).map((x) => x.mahsulot_id))
    const mahs = holat.mahsulotlar.filter((p) => p.faol && p.mavjud && !tugagan.has(p.id))
    const band = {}
    holat.buyurtmalar.forEach((x) => { if (x.holat !== 'bekor' && x.olish_vaqti && x.kun === toshkentKun()) { const k = x.filial_id + '|' + Date.parse(x.olish_vaqti); band[k] = (band[k] || 0) + 1 } })
    const o = buyurtmaYasa(r, mahs.length ? mahs : holat.mahsulotlar, Date.now(), filial, bugungi.reduce((a, x) => Math.max(a, x.raqam), 0) + 1, Math.floor(r() * 300), 'yangi', band)
    o.id = holat.keyingiId++
    holat.buyurtmalar.push(o); holat.saqla()
    return o
  }
  return holat
}

export function demoTozala() { ls.set('clp_demo', null); ls.set('clp_demo_bugun', null) }
