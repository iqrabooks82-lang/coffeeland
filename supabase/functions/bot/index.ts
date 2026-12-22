// Coffee Land bot — Telegram webhook (Supabase Edge Function nomi: "bot")
//
// Secrets (Edge Functions → Secrets): TELEGRAM_BOT_TOKEN, WEBHOOK_SECRET, MINIAPP_URL
// Funksiya sozlamasida "Verify JWT" O'CHIRILGAN bo'lsin — Telegram kalit yubormaydi,
// o'rniga WEBHOOK_SECRET tekshiriladi.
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
const TOKEN = env('TELEGRAM_BOT_TOKEN')
const SECRET = env('WEBHOOK_SECRET')
const APP = env('MINIAPP_URL')
const SB = env('SUPABASE_URL')
const KEY = env('SUPABASE_SERVICE_ROLE_KEY') || env('SERVICE_ROLE_KEY')

const HOLAT: Record<string, string> = {
  yangi: '🕐 Qabul qilindi', tayyorlanmoqda: '☕ Tayyorlanmoqda', tayyor: '🔔 Tayyor', berildi: '✅ Berildi', bekor: '❌ Bekor',
}
const som = (n: number) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m'
const html = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!r.ok) console.error(method, r.status, await r.text())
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
const menyuTugma = () => (APP ? { reply_markup: { inline_keyboard: [[{ text: '☕ Menyuni ochish', web_app: { url: APP } }]] } } : {})

// deno-lint-ignore no-explicit-any
export async function ishla(update: any) {
  const m = update?.message
  if (!m?.chat) return
  const chat = m.chat.id
  const shaxsiy = m.chat.type === 'private'
  const matn: string = (m.text ?? '').trim()
  const buyruq = matn.startsWith('/') ? matn.split(/[\s@]/)[0].toLowerCase() : ''

  if (buyruq === '/chatid') return yoz(chat, `Bu chat ID: <code>${chat}</code>\nUni <b>kafe</b> jadvalidagi <b>barista_chat_id</b> ga yozing.`)

  // Barista guruhi: mijoz xabariga "Reply" → javob mijozga boradi
  if (!shaxsiy) {
    const asl = m.reply_to_message?.text ?? ''
    const id = asl.match(/ID:\s*(\d+)/)?.[1]
    if (id && matn && m.reply_to_message?.from?.is_bot) {
      await yoz(id, `☕ <b>Coffee Land:</b> ${html(matn)}`)
      await yoz(chat, '✅ Javob mijozga yuborildi', { reply_to_message_id: m.message_id })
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
    return yoz(chat, '📱 Raqamingiz saqlandi. Rahmat!')
  }

  if (buyruq === '/start' || buyruq === '/menyu') {
    const k = await kafe()
    return yoz(chat, buyruq === '/start'
      ? `Assalomu alaykum, ${ism}! ${html(k.nomi || 'Coffee Land')}’ga xush kelibsiz ☕\n\nPastdagi tugmani bosing — qahva tanlang va buyurtma bering. Tayyor bo‘lganda shu yerga xabar keladi.`
      : 'Menyuni ochish uchun tugmani bosing 👇', menyuTugma())
  }

  if (buyruq === '/buyurtmalarim') {
    const l = await db(`buyurtmalar?tg_id=eq.${Number(m.from.id)}&select=raqam,holat,jami,created_at&order=created_at.desc&limit=5`)
    if (!l?.length) return yoz(chat, 'Hali buyurtma yo‘q. Menyuni oching 👇', menyuTugma())
    // deno-lint-ignore no-explicit-any
    const qator = l.map((o: any) => `<b>#${o.raqam}</b> · ${HOLAT[o.holat] ?? o.holat} · ${som(o.jami)}`)
    return yoz(chat, `Oxirgi buyurtmalaringiz:\n\n${qator.join('\n')}`)
  }

  if (buyruq === '/manzil') {
    const k = await kafe()
    return yoz(chat, `📍 ${html(k.manzil || 'Manzil hali kiritilmagan')}\n🕐 Har kuni ${html(k.ish_vaqti || '')}`)
  }

  if (buyruq === '/yordam') {
    return yoz(chat, 'Savolingizni shu yerga oddiy xabar qilib yozing — Coffee Land xodimlari javob beradi.\n\n/menyu — menyu\n/buyurtmalarim — buyurtmalar holati\n/manzil — manzil va ish vaqti')
  }

  if (buyruq) return yoz(chat, 'Bunday buyruq yo‘q. /yordam ni bosing.')

  // Oddiy xabar → barista guruhiga
  if (matn) {
    const k = await kafe()
    if (!k.barista_chat_id) return yoz(chat, 'Xabaringiz qabul qilindi. Tez orada javob beramiz.')
    await yoz(k.barista_chat_id, `💬 <b>${ism}</b>${m.from?.username ? ' @' + html(m.from.username) : ''}\n${html(matn)}\n\nID: ${m.from.id}\n<i>Javob berish uchun shu xabarga Reply qiling</i>`)
    return yoz(chat, '✅ Xabaringiz Coffee Land’ga yetkazildi. Javob shu yerga keladi.')
  }
}

Deno.serve(async (req) => {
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
