// Coffee Land bot — Telegram webhook (Supabase Edge Function nomi: "bot")
//
// Sozlamalar bazadan olinadi (public.bot_sozlama(), faqat service_role):
//   bot tokeni va webhook siri — Vault'da, mini-app manzili — kafe.miniapp_url.
// Bazada bo'lmasa, Secrets'dagi TELEGRAM_BOT_TOKEN, WEBHOOK_SECRET, MINIAPP_URL ishlatiladi.
// Funksiya sozlamasida "Verify JWT" O'CHIRILGAN bo'lsin — Telegram kalit yubormaydi,
// o'rniga webhook siri tekshiriladi.
//
// Nima qiladi:
//   /start, /menyu      — salom va "Menyuni ochish" tugmasi
//   /buyurtmalarim      — oxirgi 5 ta buyurtma holati
//   /manzil             — manzil va ish vaqti
//   /yordam             — qanday yozish kerakligi
//   /chatid             — guruh ID'sini ko'rsatadi (barista guruhini ulash uchun)
//   kontakt (raqam)     — mijozning telefonini saqlaydi
//   oddiy matn          — barista guruhiga yuboriladi; guruhda shu xabarga "Reply" qilinsa, javob mijozga boradi

const env = (k: string) => Deno.env.get(k) ?? ''
const SB = env('SUPABASE_URL')
const KEY = env('SUPABASE_SERVICE_ROLE_KEY') || env('SERVICE_ROLE_KEY')
let TOKEN = env('TELEGRAM_BOT_TOKEN')
let SECRET = env('WEBHOOK_SECRET')
let APP = env('MINIAPP_URL')
let sozlandi = 0

// Bazadagi sozlamalarni 5 daqiqada bir yangilaydi
async function sozla() {
  if (Date.now() - sozlandi < 300_000) return
  try {
    const c = await db('rpc/bot_sozlama', { method: 'POST', body: '{}' })
    TOKEN = c?.token || TOKEN
    SECRET = c?.secret || SECRET
    APP = c?.app || APP
    sozlandi = Date.now()
  } catch (e) {
    console.error('sozlama', e)
  }
}

const HOLAT: Record<string, string> = {
  yangi: '◷ Qabul qilindi', tayyorlanmoqda: '◔ Tayyorlanmoqda', tayyor: '✓ Tayyor', berildi: '✓ Berildi', bekor: '✕ Bekor',
}
const som = (n: number) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m'
const html = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!r.ok) console.error(method, r.status, await r.text())
  return r.ok
}
const yoz = (chat: number | string, text: string, extra: Record<string, unknown> = {}) =>
  tg('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra })

async function db(path: string, init: RequestInit = {}) {
  const auth: Record<string, string> = KEY.startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}
  const r = await fetch(`${SB}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: KEY, ...auth, 'Content-Type': 'application/json', ...(init.headers as Record<string, string> || {}) },
  })
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`)
  const t = await r.text()
  return t ? JSON.parse(t) : null
}

const kafe = async () => (await db('kafe?id=eq.1&select=nomi,manzil,ish_vaqti,barista_chat_id'))?.[0] ?? {}
// deno-lint-ignore no-explicit-any
const filiallar = async (): Promise<any[]> =>
  (await db('filiallar?faol=is.true&select=id,nomi,manzil,moljal,ish_vaqti,telefon,lat,lng,barista_chat_id&order=tartib,id')) ?? []
const xarita = (lat: number, lng: number) => `https://yandex.uz/maps/?pt=${lng},${lat}&z=17&l=map`

// Mijoz xabari qaysi guruhga: oxirgi buyurtma bergan filiali → guruhi bor birinchi filial → kafe guruhi
async function guruhTop(tgId: number) {
  const [k, f, m] = await Promise.all([kafe(), filiallar(), db(`mijozlar?tg_id=eq.${Number(tgId)}&select=filial_id`)])
  const meni = f.find((x) => x.id === m?.[0]?.filial_id && x.barista_chat_id)
  const fil = meni ?? f.find((x) => x.barista_chat_id)
  return { chat: fil?.barista_chat_id || k.barista_chat_id || '', filial: fil?.nomi ?? '' }
}
const menyuTugma = () => (APP ? { reply_markup: { inline_keyboard: [[{ text: 'Menyuni ochish →', web_app: { url: APP } }]] } } : {})

// deno-lint-ignore no-explicit-any
export async function ishla(update: any) {
  const m = update?.message
  if (!m?.chat) return
  const chat = m.chat.id
  const shaxsiy = m.chat.type === 'private'
  const matn: string = (m.text ?? '').trim()
  const buyruq = matn.startsWith('/') ? matn.split(/[\s@]/)[0].toLowerCase() : ''

  if (buyruq === '/chatid') return yoz(chat, `Bu chat ID: <code>${chat}</code>\nUni admin paneldagi filial sozlamasiga — «Telegram guruh» maydoniga qo‘ying.`)

  // Barista guruhi: mijoz xabariga "Reply" → javob mijozga boradi
  if (!shaxsiy) {
    const asl = m.reply_to_message?.text ?? ''
    const id = asl.match(/ID:\s*(\d+)/)?.[1]
    if (id && matn && m.reply_to_message?.from?.is_bot) {
      await yoz(id, `<b>Coffee Land:</b> ${html(matn)}`)
      await yoz(chat, '✓ Javob mijozga yuborildi', { reply_to_message_id: m.message_id })
    }
    return
  }

  const ism = html(m.from?.first_name ?? '')

  // Mini-app'dan raqam ulashilganda
  if (m.contact?.phone_number && m.contact.user_id === m.from?.id) {
    const tel = (m.contact.phone_number.startsWith('+') ? '' : '+') + m.contact.phone_number
    await db('mijozlar?on_conflict=tg_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ tg_id: m.from.id, telefon: tel, ism: m.from.first_name ?? null, username: m.from.username ?? null, updated_at: new Date().toISOString() }),
    })
    return yoz(chat, '✓ Raqamingiz saqlandi. Rahmat!')
  }

  if (buyruq === '/start') {
    const [k, f] = await Promise.all([kafe(), filiallar().catch(() => [])])
    const vaqt = f[0]?.ish_vaqti || k.ish_vaqti || ''
    const matn = [
      `Assalomu alaykum, ${ism}!`,
      `<b>${html(k.nomi || 'Coffee Land')}</b> — qahva va shirinliklar san’atga aylanadigan joy.`,
      ['✓ Qahva, choy va turk shirinliklari', '✓ Oldindan buyurtma — navbatda turmaysiz', '✓ Tayyor bo‘lganda shu yerga xabar keladi'].join('\n'),
      [f.length > 1 ? `${f.length} ta filial` : 'Angren', vaqt ? `har kuni ${html(vaqt)}` : ''].filter(Boolean).join(' · '),
      'Menyuni ochish uchun pastdagi tugmani bosing ↓',
    ].join('\n\n')
    // Rasmli post; rasm ochilmasa — oddiy matn
    if (APP && await tg('sendPhoto', { chat_id: chat, photo: new URL('bot-start.jpg', APP).href, caption: matn, parse_mode: 'HTML', ...menyuTugma() })) return
    return yoz(chat, matn, menyuTugma())
  }

  if (buyruq === '/menyu') return yoz(chat, 'Menyuni ochish uchun tugmani bosing ↓', menyuTugma())

  if (buyruq === '/buyurtmalarim') {
    const l = await db(`buyurtmalar?tg_id=eq.${Number(m.from.id)}&select=raqam,holat,jami,created_at,filiallar(nomi)&order=created_at.desc&limit=5`)
    if (!l?.length) return yoz(chat, 'Hali buyurtma yo‘q. Menyuni oching ↓', menyuTugma())
    // deno-lint-ignore no-explicit-any
    const qator = l.map((o: any) => `<b>#${o.raqam}</b> · ${HOLAT[o.holat] ?? o.holat} · ${som(o.jami)}${o.filiallar?.nomi ? ' · ' + html(o.filiallar.nomi) : ''}`)
    return yoz(chat, `Oxirgi buyurtmalaringiz:\n\n${qator.join('\n')}`)
  }

  if (buyruq === '/manzil') {
    const f = await filiallar()
    if (!f.length) {
      const k = await kafe()
      return yoz(chat, `Manzil: ${html(k.manzil || 'hali kiritilmagan')}\nIsh vaqti: har kuni ${html(k.ish_vaqti || '')}`)
    }
    const bloklar = f.map((x) => [
      `<b>${html(x.nomi)}</b>`,
      x.manzil ? `Manzil: ${html(x.manzil)}` : '',
      x.moljal ? `Mo‘ljal: ${html(x.moljal)}` : '',
      x.ish_vaqti ? `Ish vaqti: har kuni ${html(x.ish_vaqti)}` : '',
      x.telefon ? `Telefon: ${html(x.telefon)}` : '',
      x.lat != null && x.lng != null ? `<a href="${xarita(x.lat, x.lng)}">Xaritada ochish →</a>` : '',
    ].filter(Boolean).join('\n'))
    return yoz(chat, bloklar.join('\n\n'))
  }

  if (buyruq === '/yordam') {
    return yoz(chat, 'Savolingizni shu yerga oddiy xabar qilib yozing — Coffee Land xodimlari javob beradi.\n\n/menyu — menyu\n/buyurtmalarim — buyurtmalar holati\n/manzil — manzil va ish vaqti')
  }

  if (buyruq) return yoz(chat, 'Bunday buyruq yo‘q. /yordam ni bosing.')

  // Oddiy xabar → barista guruhiga
  if (matn) {
    const g = await guruhTop(m.from.id)
    if (!g.chat) return yoz(chat, 'Xabaringiz qabul qilindi. Tez orada javob beramiz.')
    await yoz(g.chat, `<b>Xabar</b>${g.filial ? ' · ' + html(g.filial) : ''} · <b>${ism}</b>${m.from?.username ? ' @' + html(m.from.username) : ''}\n${html(matn)}\n\nID: ${m.from.id}\n<i>Javob berish uchun shu xabarga Reply qiling</i>`)
    return yoz(chat, '✓ Xabaringiz Coffee Land’ga yetkazildi. Javob shu yerga keladi.')
  }
}

Deno.serve(async (req) => {
  await sozla()
  if (req.method !== 'POST' || !SECRET || req.headers.get('x-telegram-bot-api-secret-token') !== SECRET) {
    return new Response('ruxsat yo‘q', { status: 401 })
  }
  try {
    await ishla(await req.json())
  } catch (e) {
    console.error(e)
  }
  return new Response('ok') // Telegram qayta yubormasligi uchun har doim 200
})
