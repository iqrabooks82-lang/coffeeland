/**
 * API qatlami — ekranlar faqat shu funksiyalarni chaqiradi.
 * Server: Supabase (config.js) — menyu, buyurtma va tarix bitta so'rov bilan (Postgres funksiyalari).
 * Namuna rejimi: Supabase sozlanmagan yoki Mini App Telegram'dan tashqarida ochilgan — buyurtmalar brauzerda.
 */
import { SUPABASE_URL, SUPABASE_KEY } from './config'
import { MOCK_MENYU } from './mock'
import { tg, ls, qatorHisob, HOLAT, som } from './utils'

const initData = tg?.initData || ''
export const SERVER = !!(SUPABASE_URL && SUPABASE_KEY)
export const NAMUNA = !SERVER || !initData

// Supabase'dagi funksiyani chaqirish. 12 soniyadan oshsa to'xtatiladi — ilova "qotib" qolmaydi.
async function rpc(fn, body = {}) {
  const c = new AbortController()
  const t = setTimeout(() => c.abort(), 12000)
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      signal: c.signal,
      headers: {
        apikey: SUPABASE_KEY,
        ...(SUPABASE_KEY.startsWith('eyJ') ? { Authorization: `Bearer ${SUPABASE_KEY}` } : {}),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    const j = await r.json().catch(() => null)
    if (!r.ok) throw new Error(j?.message || 'Server javob bermadi')
    return j
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Internet sekin — qayta urinib ko‘ring')
    if (e instanceof TypeError) throw new Error('Internetga ulanib bo‘lmadi')
    throw e
  } finally { clearTimeout(t) }
}

export const menyuKesh = () => ls.get('cl_menyu', null)
export async function menyuOl() {
  if (!SERVER) {
    // Namuna: admin paneldan yuklangan rasmlar brauzer xotirasidan qo'shiladi
    const r = ls.get('cl_rasmlar', {})
    return { ...MOCK_MENYU, mahsulotlar: MOCK_MENYU.mahsulotlar.map((p) => (p.id in r ? { ...p, rasm: r[p.id], rasm_fonsiz: '' } : p)) }
  }
  const j = await rpc('menyu')
  if (!j?.ok) throw new Error('Menyu yuklanmadi')
  ls.set('cl_menyu', j)
  return j
}

/* ---- Namuna rejimidagi buyurtmalar (brauzer xotirasida) ---- */
const demo = {
  list: () => ls.get('cl_demo', []),
  save: (l) => ls.set('cl_demo', l),
  yurgiz() { // vaqt o'tishi bilan holat o'zi o'zgaradi (barista qo'lda o'zgartirmagan bo'lsa)
    const l = demo.list(); const now = Date.now()
    l.forEach((o) => {
      if (o.qolda || o.holat === 'bekor') return
      const s = (now - new Date(o.sana).getTime()) / 1000
      const h = s > 60 ? 'berildi' : s > 30 ? 'tayyor' : s > 8 ? 'tayyorlanmoqda' : 'yangi'
      if (HOLAT[h].i > HOLAT[o.holat].i) o.holat = h
    })
    demo.save(l); return l
  },
}

export async function buyurtmaBer(data, menyu) {
  if (!NAMUNA) {
    const { savat, ism, telefon, olib_ketish, tolov, izoh } = data
    return rpc('buyurtma_ber', { init_data: initData, savat, ism, telefon, olib_ketish, tolov, izoh })
  }
  const l = demo.list()
  const raqam = l.reduce((a, o) => Math.max(a, o.raqam), 100) + 1
  let jami = 0
  const mahsulotlar = data.savat.map((q) => {
    const h = qatorHisob(q, menyu); jami += h.summa
    return `• ${h.p.nomi}${h.qism.length ? ` (${h.qism.join(', ')})` : ''} ×${q.soni} — ${som(h.summa)}`
  })
  l.push({ raqam, sana: new Date().toISOString(), savat: data.savat, ism: data.ism, telefon: data.telefon, mahsulotlar, jami, olib_ketish: data.olib_ketish, tolov: data.tolov, izoh: data.izoh, holat: 'yangi' })
  demo.save(l)
  await new Promise((r) => setTimeout(r, 500))
  return { ok: true, raqam, jami }
}

export async function buyurtmalarim() {
  if (NAMUNA) return demo.yurgiz().slice().reverse()
  return rpc('buyurtmalarim', { init_data: initData })
}

export async function men() {
  // Barista va admin paneli alohida saytda (Netlify). Mini-app ichida faqat namunada ko'rinadi.
  return { rol: NAMUNA ? 'admin' : '' }
}

export async function mijozSaqla(ism, telefon) {
  if (NAMUNA) return { ok: true }
  return rpc('mijoz_saqla', { init_data: initData, ism, telefon })
}

export async function baristaRoyxat() {
  if (NAMUNA) return demo.yurgiz()
  throw new Error('Barista paneli alohida saytda')
}

/* ---- Admin: mahsulot rasmlari ---- */
function namunaRasm(id, qiymat) {
  const r = ls.get('cl_rasmlar', {})
  r[id] = qiymat
  try { localStorage.setItem('cl_rasmlar', JSON.stringify(r)) } catch { throw new Error('Namuna xotirasi to‘ldi — bir nechta rasmni olib tashlang') }
}

// rasm: rasmSiq() natijasi { data, mime }. Javob: { rasm } — yangi rasm havolasi
export async function rasmYukla(id, rasm) {
  if (NAMUNA) { namunaRasm(id, rasm.data); await new Promise((r) => setTimeout(r, 300)); return { rasm: rasm.data } }
  throw new Error('Rasmlar admin panelda yuklanadi')
}

export async function rasmOchir(id) {
  if (NAMUNA) { namunaRasm(id, ''); return { ok: true } }
  throw new Error('Rasmlar admin panelda o‘chiriladi')
}

export async function holatOzgartir(raqam, holat) {
  if (NAMUNA) {
    const l = demo.list(); const o = l.find((x) => x.raqam === raqam)
    if (o) { o.holat = holat; o.qolda = true; demo.save(l) }
    return { ok: true }
  }
  throw new Error('Barista paneli alohida saytda')
}
