// Coffee Land — xodimlarni boshqarish (Supabase Edge Function nomi: "xodim")
//
// Paneldan chaqiriladi (supabase.functions.invoke('xodim', { body })). Faqat admin ishlata oladi:
// chaqiruvchining tokeni tekshiriladi va xodimlar jadvalida rol = 'admin' bo'lishi shart.
// Akkaunt yaratish uchun service_role kaliti kerak — u faqat shu yerda (brauzerga chiqmaydi).
//
//   { amal: 'royxat' }                                            → xodimlar + emaillari
//   { amal: 'yarat', email, parol, ism, rol, filial_id }          → yangi akkaunt (yoki mavjudiga huquq)
//   { amal: 'yangila', user_id, ism, rol, filial_id }             → rol / filial / ism
//   { amal: 'parol', user_id, parol }                             → yangi parol
//   { amal: 'ochir', user_id }                                    → panelga kirishni yopish (akkaunt o'chiriladi)

const env = (k: string) => Deno.env.get(k) ?? ''
const SB = env('SUPABASE_URL')
const KEY = env('SUPABASE_SERVICE_ROLE_KEY') || env('SERVICE_ROLE_KEY')

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const javob = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
class Xato extends Error {
  status: number
  constructor(m: string, status = 400) { super(m); this.status = status }
}

const sarlavha = () => ({ apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' })
async function api(path: string, init: RequestInit = {}) {
  const r = await fetch(`${SB}${path}`, { ...init, headers: { ...sarlavha(), ...(init.headers as Record<string, string> || {}) } })
  const t = await r.text()
  const d = t ? JSON.parse(t) : null
  if (!r.ok) throw new Xato(d?.msg || d?.message || d?.error_description || `${path}: ${r.status}`, r.status)
  return d
}
const db = (path: string, init: RequestInit = {}) => api(`/rest/v1/${path}`, init)

// deno-lint-ignore no-explicit-any
async function barchaUserlar(): Promise<any[]> {
  const out = []
  for (let p = 1; p < 20; p++) {
    const d = await api(`/auth/v1/admin/users?page=${p}&per_page=200`)
    const l = d?.users ?? []
    out.push(...l)
    if (l.length < 200) break
  }
  return out
}

const ROL = ['admin', 'barista']
const tozaIsm = (s: unknown) => String(s ?? '').trim().slice(0, 60)
function tekshirParol(p: unknown) {
  const s = String(p ?? '')
  if (s.length < 8) throw new Xato('Parol kamida 8 ta belgi bo‘lsin')
  return s
}

// deno-lint-ignore no-explicit-any
export async function ishla(token: string, b: any) {
  if (!token) throw new Xato('Avval panelga kiring', 401)
  // Chaqiruvchi kim
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${token}` } })
  if (!r.ok) throw new Xato('Kirish muddati tugagan — qayta kiring', 401)
  const men = await r.json()
  const meni = (await db(`xodimlar?user_id=eq.${men.id}&select=rol`))?.[0]
  if (meni?.rol !== 'admin') throw new Xato('Bu amal faqat admin uchun', 403)

  const amal = b?.amal
  if (amal === 'royxat') {
    const [x, u] = await Promise.all([db('xodimlar?select=*&order=created_at'), barchaUserlar()])
    const email = Object.fromEntries(u.map((y) => [y.id, y.email]))
    const oxirgi = Object.fromEntries(u.map((y) => [y.id, y.last_sign_in_at]))
    // deno-lint-ignore no-explicit-any
    return x.map((y: any) => ({ ...y, email: email[y.user_id] ?? '', oxirgi_kirish: oxirgi[y.user_id] ?? null, men: y.user_id === men.id }))
  }

  if (amal === 'yarat') {
    const email = String(b.email ?? '').trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Xato('Email noto‘g‘ri')
    const rol = ROL.includes(b.rol) ? b.rol : 'barista'
    const parol = tekshirParol(b.parol)
    let id: string
    try {
      const u = await api('/auth/v1/admin/users', { method: 'POST', body: JSON.stringify({ email, password: parol, email_confirm: true }) })
      id = u.id
    } catch (e) {
      // Akkaunt allaqachon bor — unga huquq beramiz (parolini o'zgartirmaymiz)
      if (!(e instanceof Xato) || ![409, 422].includes(e.status)) throw e
      const bor = (await barchaUserlar()).find((y) => (y.email || '').toLowerCase() === email)
      if (!bor) throw e
      id = bor.id
    }
    const qator = { user_id: id, ism: tozaIsm(b.ism) || email.split('@')[0], rol, filial_id: rol === 'barista' ? (Number(b.filial_id) || null) : null }
    const [x] = await db('xodimlar?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(qator) })
    return { ...x, email }
  }

  const uid = String(b?.user_id ?? '')
  if (!/^[0-9a-f-]{36}$/.test(uid)) throw new Xato('Xodim tanlanmagan')

  if (amal === 'yangila') {
    const rol = ROL.includes(b.rol) ? b.rol : undefined
    if (uid === men.id && rol && rol !== 'admin') throw new Xato('O‘zingizni adminlikdan chiqara olmaysiz')
    const q: Record<string, unknown> = {}
    if (b.ism !== undefined) q.ism = tozaIsm(b.ism)
    if (rol) q.rol = rol
    if (b.filial_id !== undefined || rol) q.filial_id = (rol ?? b.rol) === 'admin' ? null : (Number(b.filial_id) || null)
    const [x] = await db(`xodimlar?user_id=eq.${uid}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(q) })
    return x
  }

  if (amal === 'parol') {
    await api(`/auth/v1/admin/users/${uid}`, { method: 'PUT', body: JSON.stringify({ password: tekshirParol(b.parol) }) })
    return { ok: true }
  }

  if (amal === 'ochir') {
    if (uid === men.id) throw new Xato('O‘zingizni o‘chira olmaysiz')
    await db(`xodimlar?user_id=eq.${uid}`, { method: 'DELETE' })
    await api(`/auth/v1/admin/users/${uid}`, { method: 'DELETE' }).catch(() => {})
    return { ok: true }
  }

  throw new Xato('Noma’lum amal')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return javob({ error: 'POST kerak' }, 405)
  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    return javob(await ishla(token, await req.json().catch(() => ({}))))
  } catch (e) {
    const status = e instanceof Xato ? e.status : 500
    if (status >= 500) console.error(e)
    return javob({ error: e instanceof Error ? e.message : 'Xatolik' }, status)
  }
})
