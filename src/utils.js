export const tg = window.Telegram?.WebApp

export const som = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m'

export const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* xotira yo'q */ } },
}

export const haptic = (t = 'light') => { try { tg?.HapticFeedback?.impactOccurred(t) } catch { /* */ } }
export const hapticOk = () => { try { tg?.HapticFeedback?.notificationOccurred('success') } catch { /* */ } }

// Telegram profilidagi ism (ro'yxatdan o'tgandagi): ism + familiya
export const tgIsm = (u) => [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim()
// Telegram'dan raqam so'rash (foydalanuvchi "Ulashish"ni bosadi). Natija: '+998...' yoki ''
export const raqamSora = () => new Promise((ok) => {
  if (!tg?.requestContact || !tg?.initData) return ok('')
  try {
    tg.requestContact((bor, res) => {
      const t = res?.responseUnsafe?.contact?.phone_number || ''
      ok(bor && t ? (t.startsWith('+') ? '' : '+') + t : '')
    })
  } catch { ok('') }
})

export const asosiyNarx = (p) => (p.aksiya_narx != null ? p.aksiya_narx : p.narx)

// Savat qatori: { key, id, soni, hajm_id, qoshimcha_ids, shakar_id }
export function qatorHisob(q, menyu) {
  const p = menyu.mahsulotlar.find((m) => m.id === q.id)
  if (!p) return null
  let narx = asosiyNarx(p)
  const qism = []
  if (p.tanlov) {
    ;[q.hajm_id, ...(q.qoshimcha_ids || []), q.shakar_id].forEach((id) => {
      const x = menyu.qoshimchalar.find((y) => y.id === id)
      if (x) { narx += x.narx; qism.push(x.nomi) }
    })
  }
  return { p, qism, birlik: narx, summa: narx * q.soni }
}

/**
 * Telefondan tanlangan rasmni kichraytirib siqadi (eng katta tomoni `max` px).
 * Shaffof fon (PNG) saqlanadi: WebP, Safari'da esa PNG/JPEG.
 * Natija: { data: 'data:image/...;base64,...', mime, kb }
 */
export function rasmSiq(fayl, max = 900) {
  return new Promise((ok, yoq) => {
    if (!fayl || !/^image\//.test(fayl.type)) return yoq(new Error('Faqat rasm faylini tanlang'))
    const url = URL.createObjectURL(fayl)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
      const c = document.createElement('canvas')
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      let mime = 'image/webp'
      let data = c.toDataURL(mime, 0.86)
      if (!data.startsWith('data:image/webp')) { // Safari WebP yozolmaydi
        mime = fayl.type === 'image/png' ? 'image/png' : 'image/jpeg'
        data = c.toDataURL(mime, 0.86)
      }
      ok({ data, mime, kb: Math.round((data.length * 3) / 4 / 1024) })
    }
    img.onerror = () => { URL.revokeObjectURL(url); yoq(new Error('Bu rasmni ochib bo‘lmadi. JPG yoki PNG tanlang')) }
    img.src = url
  })
}

export const HOLAT = {
  yangi: { nom: 'Qabul qilindi', i: 0 },
  tayyorlanmoqda: { nom: 'Tayyorlanmoqda', i: 1 },
  tayyor: { nom: 'Tayyor!', i: 2 },
  berildi: { nom: 'Berildi', i: 3 },
  bekor: { nom: 'Bekor qilindi', i: -1 },
}

// Ish vaqti ichidami: "8:00–22:00", tungi smena "20:00–2:00". Tushunib bo'lmasa ("24/7") — ochiq. (Serverdagi _ochiqmi bilan bir xil)
export function ochiqmi(ish, d = new Date()) {
  const m = String(ish || '').match(/(\d{1,2})[:.](\d{2})\D+(\d{1,2})[:.](\d{2})/)
  if (!m) return true
  const toshkent = (d.getUTCHours() * 60 + d.getUTCMinutes() + 300) % 1440 // Toshkent = UTC+5
  const a = Math.min(+m[1], 23) * 60 + Math.min(+m[2], 59)
  const b = +m[3] >= 24 ? 1439 : +m[3] * 60 + Math.min(+m[4], 59)
  if (a === b) return true
  return a < b ? toshkent >= a && toshkent < b : toshkent >= a || toshkent < b
}

// Filial holati: { ok, matn }
export function filialHolat(f) {
  if (!f) return { ok: false, matn: '' }
  if (f.qabul_ochiq === false) return { ok: false, matn: 'Hozir qabul yo‘q' }
  if (f.ochiq === false || !ochiqmi(f.ish_vaqti)) {
    const b = String(f.ish_vaqti || '').match(/^\s*(\d{1,2}[:.]\d{2})/)?.[1]
    return { ok: false, matn: b ? `${b} da ochiladi` : 'Yopiq', qisqa: 'Yopiq' }
  }
  return { ok: true, matn: 'Ochiq', qisqa: 'Ochiq' }
}

export const xaritaUrl = (f) => (f?.lat != null && f?.lng != null ? `https://yandex.uz/maps/?pt=${f.lng},${f.lat}&z=17&l=map` : '')
export function havolaOch(url) {
  if (!url) return
  try { if (tg?.openLink) return tg.openLink(url) } catch { /* */ }
  window.open(url, '_blank', 'noopener')
}

// "~25 daq" yoki "1 soat 10 daq"
export function qanchaKeyin(iso) {
  const d = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 60000))
  if (d < 60) return `~${d} daq`
  const s = Math.floor(d / 60), q = d % 60
  return q ? `${s} soat ${q} daq` : `${s} soat`
}
