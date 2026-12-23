-- Coffee Land — boshlang‘ich menyu (postlardagi mahsulotlar). sxema.sql dan keyin bir marta ishga tushiring.
-- Narxlar namuna — admin paneldan yoki Table Editor’dan o‘zgartiring.

update public.kafe set nomi = 'Coffee Land', manzil = 'Aviasozlar 3-tor, 22, Angren', ish_vaqti = '8:00–22:00', qabul_ochiq = true,
  rasm_uslubi = 'asl', bonus_har = 6,
  olib_ketish = array['Tezroq (~10 daq)', '15 daqiqada', '30 daqiqada', '1 soatda'], tolov = array['Olishda to‘layman'],
  promo = '{"kichik":"Faqat bugun","katta":"−20%","pastki":"Kapuchino ertalab","mahsulot_id":3}'::jsonb where id = 1;

update public.filiallar set manzil = (select manzil from public.kafe where id = 1) where nomi = '1-filial' and manzil = '';
insert into public.kategoriyalar (id, nomi, tartib) values
  (1, 'Issiq qahva', 0),
  (2, 'Sovuq qahva', 1),
  (3, 'Choy', 2),
  (4, 'Shirinlik', 3),
  (5, 'Taomlar', 4)
on conflict (id) do nothing;

insert into public.mahsulotlar (id, kategoriya_id, nomi, tavsif, hajm, narx, aksiya_narx, rasm, rasm_fonsiz, tanlov, mashhur, tartib) values
  (1, 1, 'Espresso', 'Quyuq, achchiqroq', '30 ml', 20000, null, '', '', true, false, 0),
  (2, 1, 'Amerikano', 'Klassik qora qahva', '250 ml', 25000, null, '', '', true, false, 1),
  (3, 1, 'Kapuchino', 'Yumshoq sutli ta’m va iliq kuzgi kayfiyat', '330 ml', 30000, 24000, 'rasmlar/kapuchino.jpg', 'rasmlar/fonsiz/kapuchino.webp', true, true, 2),
  (4, 1, 'Latte', 'Yumshoq, sutli', '330 ml', 32000, null, 'rasmlar/latte.jpg', 'rasmlar/fonsiz/latte.webp', true, true, 3),
  (5, 1, 'Raf', 'Kremli, mayin va shirinroq', '330 ml', 35000, null, 'rasmlar/raf.jpg', 'rasmlar/fonsiz/raf.webp', true, false, 4),
  (6, 1, 'Mokkachino', 'Qahva va shokolad uyg‘unligi', '330 ml', 35000, null, 'rasmlar/mokkachino.jpg', 'rasmlar/fonsiz/mokkachino.webp', true, false, 5),
  (7, 2, 'Karamel frappe', 'Qaymoq va karamel', '400 ml', 40000, null, '', '', true, true, 6),
  (8, 2, 'Ays latte', 'Muzli latte', '400 ml', 35000, null, '', '', true, true, 7),
  (9, 2, 'Mokko frappe', 'Shokoladli, qaymoqli', '400 ml', 42000, null, '', '', true, false, 8),
  (10, 2, 'Ays amerikano', 'Muzli qora qahva', '400 ml', 28000, null, '', '', true, false, 9),
  (11, 3, 'Matcha latte', 'Yapon matchasi', '330 ml', 38000, null, '', '', true, false, 10),
  (19, 3, 'Asalli choy', 'Iliq, yumshoq va xotirjam kechalar uchun', '400 ml', 22000, null, 'rasmlar/asalli-choy.jpg', 'rasmlar/fonsiz/asalli-choy.webp', false, true, 11),
  (20, 3, 'Malina choy', 'Nordon-shirin ta’m, kuzgi kayfiyat', '400 ml', 24000, null, 'rasmlar/malina-choy.jpg', 'rasmlar/fonsiz/malina-choy.webp', false, false, 12),
  (12, 3, 'Qora choy', 'Choynakda', '500 ml', 15000, null, '', '', false, false, 13),
  (13, 3, 'Ko‘k choy', 'Choynakda', '500 ml', 15000, null, '', '', false, false, 14),
  (21, 4, 'Trileçe fıstıklı', 'Sutli krem va pista uyg‘unligidagi turk shirinligi', '1 bo‘lak', 35000, null, 'rasmlar/trilece-fistik.jpg', 'rasmlar/fonsiz/trilece-fistik.webp', false, true, 15),
  (22, 4, 'Trileçe karamel', 'Uch xil sutdan, karamelli, mayin', '1 bo‘lak', 32000, null, 'rasmlar/trilece-karamel.jpg', 'rasmlar/fonsiz/trilece-karamel.webp', false, false, 16),
  (23, 4, 'San Sebastian', 'Mayin chizkeyk, shokoladli sous bilan', '1 bo‘lak', 38000, null, 'rasmlar/san-sebastian.jpg', 'rasmlar/fonsiz/san-sebastian.webp', false, true, 17),
  (24, 4, 'Soğuk baklava', 'Sutli sous, shokolad va pista bilan', '1 bo‘lak', 40000, null, 'rasmlar/baklava.jpg', 'rasmlar/fonsiz/baklava.webp', false, false, 18),
  (14, 4, 'Chizkeyk', 'Klassik, Nyu-York', '120 g', 35000, null, '', '', false, false, 19),
  (15, 4, 'Brauni', 'Shokoladli', '100 g', 25000, null, '', '', false, false, 20),
  (16, 4, 'Kruassan', 'Sariyog‘li', '80 g', 22000, null, '', '', false, false, 21),
  (17, 5, 'Klab sendvich', 'Tovuq, pishloq', '250 g', 38000, null, '', '', false, false, 22),
  (18, 5, 'Panini', 'Mol go‘shti, pishloq', '220 g', 36000, null, '', '', false, false, 23)
on conflict (id) do nothing;

insert into public.qoshimchalar (id, guruh, nomi, narx, tartib) values
  (1, 'hajm', 'S', 0, 0),
  (2, 'hajm', 'M', 5000, 1),
  (3, 'hajm', 'L', 10000, 2),
  (4, 'qoshimcha', 'Sirop', 5000, 3),
  (5, 'qoshimcha', '+1 shot', 7000, 4),
  (6, 'qoshimcha', 'O‘simlik suti', 8000, 5),
  (7, 'shakar', 'Shakarsiz', 0, 6),
  (8, 'shakar', '1 qoshiq', 0, 7),
  (9, 'shakar', '2 qoshiq', 0, 8)
on conflict (id) do nothing;

insert into public.bannerlar (id, rasm, alt, kategoriya_id, mahsulot_id, tartib) values
  (1, 'rasmlar/banner-kuz.jpg', 'Kuzning iliq ta’mlari', 1, null, 0),
  (2, 'rasmlar/banner-shirinlik.jpg', 'Qahvangizga mos 4 xil shirinlik', 4, null, 1)
on conflict (id) do nothing;

insert into public.kirish_slaydlar (id, sarlavha, matn, mahsulot_id, tartib) values
  (1, 'Qahva —' || E'\n' || 'bir bosishda', 'Sevimli qahvangizni oldindan buyurtma qiling — navbatda turmaysiz.', 3, 0),
  (2, 'Tayyor bo‘lsa,' || E'\n' || 'xabar keladi', 'Buyurtma tayyor bo‘lganda Telegram’ga xabar boradi. Kassada raqamingizni aytasiz.', 5, 1),
  (3, 'Qahvangizga' || E'\n' || 'mos shirinlik', 'Trileçe, San Sebastian va sovuq baklava — qahva bilan birga buyurtma qiling.', 21, 2)
on conflict (id) do nothing;

-- ketma-ketliklarni (id) davom ettirish
select setval(pg_get_serial_sequence('public.kategoriyalar', 'id'), (select coalesce(max(id), 1) from public.kategoriyalar));
select setval(pg_get_serial_sequence('public.mahsulotlar', 'id'), (select coalesce(max(id), 1) from public.mahsulotlar));
select setval(pg_get_serial_sequence('public.qoshimchalar', 'id'), (select coalesce(max(id), 1) from public.qoshimchalar));
select setval(pg_get_serial_sequence('public.bannerlar', 'id'), (select coalesce(max(id), 1) from public.bannerlar));
select setval(pg_get_serial_sequence('public.kirish_slaydlar', 'id'), (select coalesce(max(id), 1) from public.kirish_slaydlar));
