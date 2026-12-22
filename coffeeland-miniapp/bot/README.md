# Coffee Land bot — BotFather sozlamalari

Hammasi @BotFather → /mybots → botni tanlang → **Edit Bot** orqali kiritiladi.

| Nima | Buyruq | Qiymat |
|---|---|---|
| Nomi | Edit Name | `Coffee Land` |
| Rasmi (userpic) | Edit Botpic | `bot-rasmi-640x640.png` |
| Qisqa tavsif (About, ≤120) | Edit About | pastda |
| Tavsif (Description, ≤512) | Edit Description | pastda |
| Tavsif rasmi | Edit Description Picture | `bot-tavsif-rasmi-640x360.png` |
| Buyruqlar | Edit Commands | pastda |
| Menyu tugmasi | Bot Settings → Menu Button | matn `Menyu`, havola — mini-app manzili |
| Asosiy Mini App | Bot Settings → Configure Mini App | mini-app manzili |

## About (112 belgi)
Coffee Land, Angren ☕ Qahva va shirinliklarni oldindan buyurtma qiling — tayyor bo‘lsa, shu yerga xabar beramiz.

## Description (308 belgi)
Coffee Land — qahva va shirinliklar san’atga aylanadigan joy.

☕ Menyu: qahva, choy va turk shirinliklari
🛒 Oldindan buyurtma bering — navbatda turmaysiz
🔔 Buyurtma tayyor bo‘lganda shu yerga xabar keladi
📍 Aviasozlar 3-tor, 22, Angren · har kuni 8:00–22:00

Boshlash uchun pastdagi «Menyu» tugmasini bosing.

## Commands
```
start - Botni ishga tushirish
menyu - Menyuni ochish
buyurtmalarim - Buyurtmalarim holati
manzil - Manzil va ish vaqti
yordam - Yordam va aloqa
```
Buyruqlarga javobni bot server qismi beradi (4-bosqich, Supabase funksiyasi).

## /start javobi
Assalomu alaykum, {ism}! Coffee Land’ga xush kelibsiz ☕
Pastdagi «Menyu» tugmasini bosing — qahva tanlang va buyurtma bering. Tayyor bo‘lganda shu yerga xabar keladi.
Tugma: [☕ Menyuni ochish]

## Buyurtma xabarlari
- Qabul: ✅ #{raqam} buyurtmangiz qabul qilindi va tayyorlanmoqda.
- Tayyor: ☕ #{raqam} tayyor! Kassaga kelib raqamingizni ayting.
- Bekor: ❌ #{raqam} bekor qilindi. Savol bo‘lsa, shu yerga yozing.
