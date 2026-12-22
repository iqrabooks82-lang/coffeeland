# Coffee Land — Supabase'ni ulash (2–3-bosqich)

Hammasi Supabase saytida, brauzerda qilinadi. Maxfiy kalitlarni (bot tokeni, `service_role`/`secret` kalit) hech kimga yubormang.

## 1. Baza
1. **SQL Editor → New query** → `sxema.sql` ni to'liq qo'ying → **Run**.
2. Yangi query → `seed.sql` → **Run** (boshlang'ich menyu: 24 mahsulot, bannerlar, kirish slaydlari).

## 2. Bot tokeni (Vault)
**Integrations → Vault → Add new secret**: Name = `telegram_bot_token`, Secret = BotFather bergan token.
Shu token bilan baza buyurtmani tekshiradi (Telegram imzosi) va mijozga "qabul qilindi / tayyor" xabarini yuboradi.

## 3. Bot funksiyasi (Edge Function)
1. **Edge Functions → Deploy a new function → Via editor**, nomi: `bot`.
2. `functions/bot/index.ts` ni to'liq qo'ying → **Deploy**.
3. Funksiya sozlamasida **Verify JWT** ni o'chiring (Telegram kalit yubormaydi).
4. **Edge Functions → Secrets**:
   - `TELEGRAM_BOT_TOKEN` — bot tokeni
   - `WEBHOOK_SECRET` — o'zingiz o'ylab topgan uzun so'z (faqat harf, raqam, `_` va `-`)
   - `MINIAPP_URL` — mini-app manzili (GitHub Pages)
5. Brauzerda bir marta oching (o'z qiymatlaringiz bilan):
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<PROJECT_REF>.supabase.co/functions/v1/bot&secret_token=<WEBHOOK_SECRET>`
   Javobda `"ok":true` chiqishi kerak.

## 4. Barista guruhi (ixtiyoriy, lekin tavsiya)
1. Telegram'da guruh oching, botni qo'shing, guruhda `/chatid` yozing.
2. SQL Editor: `update public.kafe set barista_chat_id = '<chat_id>' where id = 1;`
Endi yangi buyurtma va mijozlarning savollari shu guruhga keladi. Savolga **Reply** qilsangiz, javob mijozga boradi.

## 5. Xodimlar (4-bosqichdagi panel uchun)
1. **Authentication → Users → Add user → Create new user** (email, parol).
2. SQL Editor:
   `insert into public.xodimlar (user_id, ism, rol) select id, 'Ism', 'admin' from auth.users where email = 'email@misol.uz';`
   Barista uchun `'admin'` o'rniga `'barista'`.

## 6. Mini-app'ni ulash
**Project Settings → API**: *Project URL* va *anon* (yoki *publishable*) kalitni `src/config.js` ga yozing.
Bu ikkisi ochiq qiymatlar — ilovada turishi xavfsiz, himoya bazada (RLS va funksiyalar).

## 7. Uxlab qolmasin
GitHub repo → **Settings → Secrets and variables → Actions**: `SUPABASE_URL`, `SUPABASE_KEY` (o'sha ikki qiymat).
`.github/workflows/supabase-ping.yml` har kuni bir marta bazaga so'rov yuboradi.

## Nima qayerda
| Vazifa | Qayerda |
|---|---|
| Menyu (bitta so'rov) | `menyu()` |
| Buyurtma berish, narxni qayta hisoblash, Telegram imzosi | `buyurtma_ber()` |
| Mijozning buyurtmalari | `buyurtmalarim()` |
| Mijozga va barista guruhiga xabar | `buyurtmalar` jadvalidagi trigger (pg_net) |
| Pauza, stop-list | `qabul_ochiq_qil()`, `mavjud_qil()` — faqat xodimlar |
| Bot buyruqlari | Edge Function `bot` |
