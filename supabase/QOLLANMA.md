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
4. Qo'shimcha sir kiritish shart emas: funksiya bot tokenini va webhook sirini bazadagi Vault'dan oladi
   (`sxema.sql` webhook sirini o'zi yaratadi), mini-app manzilini esa `kafe.miniapp_url` dan.
5. Webhook'ni ulash — SQL Editor'da bir marta (token ko'rinmaydi):
   ```sql
   select net.http_post('https://api.telegram.org/bot' || (select decrypted_secret from vault.decrypted_secrets where name = 'telegram_bot_token') || '/setWebhook',
     jsonb_build_object('url', 'https://<PROJECT_REF>.supabase.co/functions/v1/bot',
       'secret_token', (select decrypted_secret from vault.decrypted_secrets where name = 'telegram_webhook_secret'),
       'allowed_updates', jsonb_build_array('message')));
   ```

## 4. Filiallar va barista guruhlari
Boshida ikkita filial bor: «1-filial», «2-filial» (admin paneldan nomi, manzili, xaritadagi joyi, ish vaqti o'zgartiriladi).
1. Har filial uchun Telegram guruh oching, botni qo'shing, guruhda `/chatid` yozing.
2. SQL Editor (yoki admin panel): `update public.filiallar set barista_chat_id = '<chat_id>' where id = 1;`
Shu filialning buyurtmalari va mijozlarning savollari o'sha guruhga keladi. Savolga **Reply** qilsangiz, javob mijozga boradi.

**Navbat:** olib ketish vaqti 10 daqiqalik oraliqlarga bo'lingan, har biriga 2 tagacha buyurtma
(`filiallar.slot_daqiqa`, `slot_sigim`, `tayyorlash_daqiqa`). To'lgan vaqt mini-app'da «band» bo'lib, bosilmaydi.
Mahsulot tugasa — `tugadi_qil(filial_id, mahsulot_id, true)` (barista paneli shu tugmani bosadi).

## 5. Xodimlar (4-bosqichdagi panel uchun)
1. **Authentication → Users → Add user → Create new user** (email, parol).
2. SQL Editor:
   `insert into public.xodimlar (user_id, ism, rol) select id, 'Ism', 'admin' from auth.users where email = 'email@misol.uz';`
   Barista uchun: `insert into public.xodimlar (user_id, ism, rol, filial_id) select id, 'Ism', 'barista', 1 from auth.users where email = '...';`
   (barista faqat o'z filialining buyurtmalarini ko'radi).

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
| Buyurtma berish, narxni qayta hisoblash, Telegram imzosi, navbat | `buyurtma_ber()` |
| Olib ketish vaqtlari (band/bo'sh) | `vaqtlar(filial_id)` |
| Mijozning buyurtmalari | `buyurtmalarim()` |
| Mijozga va barista guruhiga xabar | `buyurtmalar` jadvalidagi trigger (pg_net) |
| Filial pauzasi, filial stop-listi | `filial_qabul_qil()`, `tugadi_qil()` — o'z filiali baristasi yoki admin |
| Butun kafe pauzasi, umumiy stop-list | `qabul_ochiq_qil()`, `mavjud_qil()` — faqat admin |
| Bot buyruqlari | Edge Function `bot` |
