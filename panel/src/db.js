// Panel ma'lumot qatlami: haqiqiy baza (Supabase) yoki namuna rejimi — bir xil funksiyalar
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from '../../src/config'
import { demoHolat, toshkentKun } from './demo'

export { toshkentKun }
const JADVALLAR = ['filiallar', 'kategoriyalar', 'mahsulotlar', 'qoshimchalar', 'bannerlar', 'kirish_slaydlar', 'filial_tugagan']
const FAOL = ['yangi', 'tayyorlanmoqda', 'tayyor']
const sana = (kun, kunlar) => new Date(Date.parse(kun + 'T12:00:00Z') + kunlar * 86400000).toISOString().slice(0, 10)

/* ============================ haqiqiy baza ============================ */
function haqiqiy() {
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, storageKey: 'clp_auth' } })
  const x = async (p) => { const { data, error } = await p; if (error) throw new Error(error.message); return data }
  return {
    namuna: false,
    async sessiya() { return (await sb.auth.getSession()).data.session },
    async kirish(email, parol) {
      const { error } = await sb.auth.signInWithPassword({ email, password: parol })
      if (error) throw new Error(/Invalid login/i.test(error.message) ? 'Email yoki parol noto‘g‘ri' : error.message)
    },
    chiqish: () => sb.auth.signOut(),
    async men() {
      const s = await this.sessiya(); if (!s) return null
      const r = await x(sb.from('xodimlar').select('ism, rol, filial_id').eq('user_id', s.user.id).maybeSingle())
      if (!r) throw new Error('Bu akkaunt xodimlar ro‘yxatida yo‘q — admin qo‘shishi kerak')
      return { ...r, email: s.user.email }
    },
    async hammasi() {
      const [kafe, ...rest] = await Promise.all([
        x(sb.from('kafe').select('*').eq('id', 1).single()),
        ...JADVALLAR.map((t) => x(sb.from(t).select('*'))),
      ])
      const d = Object.fromEntries(JADVALLAR.map((t, i) => [t, rest[i]]))
      const tart = (l) => l.sort((a, b) => (a.tartib ?? 0) - (b.tartib ?? 0) || a.id - b.id)
      ;['filiallar', 'kategoriyalar', 'mahsulotlar', 'qoshimchalar', 'bannerlar', 'kirish_slaydlar'].forEach((t) => tart(d[t]))
      try { d.xodimlar = await x(sb.from('xodimlar').select('*')) } catch { d.xodimlar = [] }
      return { kafe, ...d }
    },
    async bugungi() {
      const kecha = sana(toshkentKun(), -1)
      const l = await x(sb.from('buyurtmalar').select('*').gte('kun', kecha).order('olish_vaqti', { ascending: true }).limit(1000))
      const bugun = toshkentKun()
      return l.filter((o) => o.kun === bugun || FAOL.includes(o.holat))
    },
    holat: (id, holat) => x(sb.from('buyurtmalar').update({ holat }).eq('id', id)),
    obuna(cb) {
      const ch = sb.channel('panel')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'buyurtmalar' }, (p) => cb({ tur: p.eventType === 'INSERT' ? 'yangi' : 'ozgardi', o: p.new }))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'filial_tugagan' }, () => cb({ tur: 'stop' }))
        .subscribe()
      return () => sb.removeChannel(ch)
    },
    tugadi: (filial_id, mahsulot_id, tugadi) => x(sb.rpc('tugadi_qil', { filial_id, mahsulot_id, tugadi })),
    filialQabul: (filial_id, ochiq) => x(sb.rpc('filial_qabul_qil', { filial_id, ochiq })),
    kafeQabul: (ochiq) => x(sb.rpc('qabul_ochiq_qil', { ochiq })),
    // Davr: dan ≤ kun ≤ gacha (1000 tadan bo'lib olinadi)
    async davr(dan, gacha) {
      const out = []
      for (let i = 0; ; i += 1000) {
        const l = await x(sb.from('buyurtmalar').select('id, raqam, kun, created_at, olish_vaqti, filial_id, jami, holat, qatorlar, tg_id')
          .gte('kun', dan).lte('kun', gacha).order('id').range(i, i + 999))
        out.push(...l); if (l.length < 1000) break
      }
      return out
    },
    async saqla(jadval, qator) {
      if (jadval === 'kafe') return x(sb.from('kafe').update(qator).eq('id', 1).select().single())
      const kalit = jadval === 'xodimlar' ? 'user_id' : 'id'
      if (qator[kalit] == null) { const { [kalit]: _, ...q } = qator; return x(sb.from(jadval).insert(q).select().single()) }
      return x(sb.from(jadval).update(qator).eq(kalit, qator[kalit]).select().single())
    },
    ochir: (jadval, id) => x(sb.from(jadval).delete().eq(jadval === 'xodimlar' ? 'user_id' : 'id', id)),
    async rasmYukla(blob, nom) {
      const yol = `${nom}-${Date.now().toString(36)}.${blob.type.split('/')[1] || 'jpg'}`
      await x(sb.storage.from('rasmlar').upload(yol, blob, { upsert: false, contentType: blob.type, cacheControl: '31536000' }))
      return sb.storage.from('rasmlar').getPublicUrl(yol).data.publicUrl
    },
    // Xodimlar: akkaunt yaratish/o'chirish server funksiyasi orqali (faqat admin)
    async xodim(amal, data = {}) {
      const { data: d, error } = await sb.functions.invoke('xodim', { body: { amal, ...data } })
      if (error) {
        let m = error.message
        try { const j = await error.context?.json(); m = j?.error || m } catch { /* */ }
        throw new Error(/Failed to send|fetch/i.test(m) ? 'Server bilan bog‘lanib bo‘lmadi — internetni tekshiring' : m)
      }
      return d
    },
  }
}

/* ============================ namuna ============================ */
function namuna() {
  const h = demoHolat()
  const kut = (v, ms = 120) => new Promise((r) => setTimeout(() => r(v), ms))
  const tinglovchilar = new Set()
  let taymer = 0
  const kopiya = (v) => JSON.parse(JSON.stringify(v))
  let rol = 'admin'
  return {
    namuna: true,
    async sessiya() { return { user: { email: 'namuna' } } },
    async kirish() {},
    chiqish: async () => {},
    rolTanla(r) { rol = r },
    async men() { return rol === 'admin' ? { ism: 'Admin (namuna)', rol: 'admin', filial_id: null, email: 'admin@coffeeland.uz' } : { ism: 'Barista (namuna)', rol: 'barista', filial_id: 1, email: 'barista1@coffeeland.uz' } },
    async hammasi() {
      const { buyurtmalar, saqla, yangiBuyurtma, keyingiId, ...d } = h
      return kut(kopiya(d))
    },
    async bugungi() { const b = toshkentKun(); return kut(kopiya(h.buyurtmalar.filter((o) => o.kun === b || FAOL.includes(o.holat)))) },
    async holat(id, holat) {
      const o = h.buyurtmalar.find((x) => x.id === id); if (o) { o.holat = holat; o.updated_at = new Date().toISOString() }
      h.saqla(); tinglovchilar.forEach((cb) => cb({ tur: 'ozgardi', o: kopiya(o) })); return kut(null, 80)
    },
    obuna(cb) {
      tinglovchilar.add(cb)
      if (!taymer) taymer = setInterval(() => { if (document.hidden) return; const o = h.yangiBuyurtma(); tinglovchilar.forEach((f) => f({ tur: 'yangi', o: kopiya(o) })) }, 40000)
      return () => { tinglovchilar.delete(cb); if (!tinglovchilar.size) { clearInterval(taymer); taymer = 0 } }
    },
    async tugadi(filial_id, mahsulot_id, tugadi) {
      h.filial_tugagan = h.filial_tugagan.filter((x) => !(x.filial_id === filial_id && x.mahsulot_id === mahsulot_id))
      if (tugadi) h.filial_tugagan.push({ filial_id, mahsulot_id })
      h.saqla(); return kut(null, 80)
    },
    async filialQabul(id, ochiq) { const f = h.filiallar.find((x) => x.id === id); if (f) f.qabul_ochiq = ochiq; h.saqla(); return kut(null, 80) },
    async kafeQabul(ochiq) { h.kafe.qabul_ochiq = ochiq; h.saqla(); return kut(null, 80) },
    async davr(dan, gacha) { return kut(h.buyurtmalar.filter((o) => o.kun >= dan && o.kun <= gacha), 250) },
    async saqla(jadval, qator) {
      if (jadval === 'kafe') { Object.assign(h.kafe, qator); h.saqla(); return kut(kopiya(h.kafe)) }
      const l = h[jadval]; const kalit = jadval === 'xodimlar' ? 'user_id' : 'id'
      let r = qator[kalit] != null && l.find((x) => x[kalit] === qator[kalit])
      if (r) Object.assign(r, qator)
      else { r = { ...qator, [kalit]: kalit === 'id' ? l.reduce((a, x) => Math.max(a, x.id), 0) + 1 : 'u' + Date.now() }; l.push(r) }
      h.saqla(); return kut(kopiya(r))
    },
    async ochir(jadval, id) { const kalit = jadval === 'xodimlar' ? 'user_id' : 'id'; h[jadval] = h[jadval].filter((x) => x[kalit] !== id); h.saqla(); return kut(null) },
    async xodim(amal, d = {}) {
      const l = h.xodimlar
      if (amal === 'royxat') return kut(kopiya(l.map((x) => ({ ...x, men: x.user_id === 'a1' }))))
      if (amal === 'yarat') {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) throw new Error('Email noto‘g‘ri')
        if (String(d.parol || '').length < 8) throw new Error('Parol kamida 8 ta belgi bo‘lsin')
        const x = { user_id: 'u' + Date.now(), email: d.email.trim().toLowerCase(), ism: d.ism || d.email.split('@')[0], rol: d.rol, filial_id: d.rol === 'barista' ? d.filial_id || null : null }
        l.push(x); h.saqla(); return kut(kopiya(x), 400)
      }
      const x = l.find((y) => y.user_id === d.user_id)
      if (amal === 'yangila') { if (x.user_id === 'a1' && d.rol !== 'admin') throw new Error('O‘zingizni adminlikdan chiqara olmaysiz'); Object.assign(x, { ism: d.ism, rol: d.rol, filial_id: d.rol === 'admin' ? null : d.filial_id || null }); h.saqla(); return kut(kopiya(x)) }
      if (amal === 'parol') { if (String(d.parol || '').length < 8) throw new Error('Parol kamida 8 ta belgi bo‘lsin'); return kut({ ok: true }) }
      if (amal === 'ochir') { if (x.user_id === 'a1') throw new Error('O‘zingizni o‘chira olmaysiz'); h.xodimlar = l.filter((y) => y !== x); h.saqla(); return kut({ ok: true }) }
    },
    async rasmYukla(blob) {
      // namunada rasm brauzerda (data-URL) saqlanadi
      return kut(await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob) }), 300)
    },
  }
}

export const SOZLANGAN = !!(SUPABASE_URL && SUPABASE_KEY)
export function bazaOl(namunaMi) { return namunaMi || !SOZLANGAN ? namuna() : haqiqiy() }
