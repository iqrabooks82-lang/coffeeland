// Namuna menyu — Supabase sozlanmaganda ishlatiladi. Haqiqiy menyu Supabase'dagi jadvallardan keladi (supabase/seed.sql shu fayldan yasalgan).
// rasm: repo ichidagi fayl (public/rasmlar/...) yoki to'liq havola. Admin paneldan yuklangan rasm shu maydonni almashtiradi.
const m = (id, kategoriya_id, nomi, tavsif, hajm, narx, o = {}) => ({ id, kategoriya_id, nomi, tavsif, hajm, narx, aksiya_narx: null, rasm: '', tanlov: kategoriya_id <= 3, mashhur: false, ...o })
// Har mahsulotda ikki rasm: asl fonli (postdagi foto) va fonsiz (solishtirish uchun)
const r = (f) => ({ rasm: `rasmlar/${f}.jpg`, rasm_fonsiz: `rasmlar/fonsiz/${f}.webp` })

export const MOCK_MENYU = {
  ok: true,
  kafe: {
    nomi: 'Coffee Land', manzil: 'Aviasozlar 3-tor, 22, Angren', ish_vaqti: '8:00–22:00', qabul_ochiq: true,
    rasm_uslubi: 'asl', // 'asl' — rasm foni bilan (kartochkani to'ldiradi), 'fonsiz' — shaffof rasm
    bonus_har: 6, // har nechanchi buyurtmada sovg'a (namuna shart — Coffeeland bilan kelishiladi). 0 bo'lsa bonus karta ko'rinmaydi
  },
  // Kirish ekranidagi slaydlar
  kirish: [
    { sarlavha: 'Qahva —\nbir bosishda', matn: 'Sevimli qahvangizni oldindan buyurtma qiling — navbatda turmaysiz.', mahsulot_id: 3 },
    { sarlavha: 'Tayyor bo‘lsa,\nxabar keladi', matn: 'Buyurtma tayyor bo‘lganda Telegram’ga xabar boradi. Kassada raqamingizni aytasiz.', mahsulot_id: 5 },
    { sarlavha: 'Qahvangizga\nmos shirinlik', matn: 'Trileçe, San Sebastian va sovuq baklava — qahva bilan birga buyurtma qiling.', mahsulot_id: 21 },
  ],
  // Bosh sahifadagi bannerlar (aksiya kartochkasidan keyin suriladi)
  bannerlar: [
    { rasm: 'rasmlar/banner-kuz.jpg', alt: 'Kuzning iliq ta’mlari', kategoriya_id: 1 },
    { rasm: 'rasmlar/banner-shirinlik.jpg', alt: 'Qahvangizga mos 4 xil shirinlik', kategoriya_id: 4 },
  ],
  // Filiallar (admin paneldan qo'shiladi). tugagan — shu filialda tugagan mahsulotlar
  filiallar: [
    { id: 1, nomi: '1-filial', manzil: 'Aviasozlar 3-tor, 22, Angren', moljal: '', lat: 41.008898, lng: 70.093691, ish_vaqti: '8:00–22:00', telefon: '', qabul_ochiq: true, slot_daqiqa: 10, slot_sigim: 2, tayyorlash_daqiqa: 10, tugagan: [] },
    { id: 2, nomi: '2-filial', manzil: '', moljal: '', lat: null, lng: null, ish_vaqti: '8:00–22:00', telefon: '', qabul_ochiq: true, slot_daqiqa: 10, slot_sigim: 2, tayyorlash_daqiqa: 10, tugagan: [22, 24] },
  ],
  olib_ketish: ['Tezroq (~10 daq)', '15 daqiqada', '30 daqiqada', '1 soatda'],
  tolov: ['Olishda to‘layman'],
  promo: { kichik: 'Faqat bugun', katta: '−20%', pastki: 'Kapuchino ertalab', mahsulot_id: 3 },
  kategoriyalar: [
    { id: 1, nomi: 'Issiq qahva' }, { id: 2, nomi: 'Sovuq qahva' }, { id: 3, nomi: 'Choy' },
    { id: 4, nomi: 'Shirinlik' }, { id: 5, nomi: 'Taomlar' },
  ],
  mahsulotlar: [
    m(1, 1, 'Espresso', 'Quyuq, achchiqroq', '30 ml', 20000),
    m(2, 1, 'Amerikano', 'Klassik qora qahva', '250 ml', 25000),
    m(3, 1, 'Kapuchino', 'Yumshoq sutli ta’m va iliq kuzgi kayfiyat', '330 ml', 30000, { aksiya_narx: 24000, mashhur: true, ...r('kapuchino') }),
    m(4, 1, 'Latte', 'Yumshoq, sutli', '330 ml', 32000, { mashhur: true, ...r('latte') }),
    m(5, 1, 'Raf', 'Kremli, mayin va shirinroq', '330 ml', 35000, { ...r('raf') }),
    m(6, 1, 'Mokkachino', 'Qahva va shokolad uyg‘unligi', '330 ml', 35000, { ...r('mokkachino') }),
    m(7, 2, 'Karamel frappe', 'Qaymoq va karamel', '400 ml', 40000, { mashhur: true }),
    m(8, 2, 'Ays latte', 'Muzli latte', '400 ml', 35000, { mashhur: true }),
    m(9, 2, 'Mokko frappe', 'Shokoladli, qaymoqli', '400 ml', 42000),
    m(10, 2, 'Ays amerikano', 'Muzli qora qahva', '400 ml', 28000),
    m(11, 3, 'Matcha latte', 'Yapon matchasi', '330 ml', 38000),
    m(19, 3, 'Asalli choy', 'Iliq, yumshoq va xotirjam kechalar uchun', '400 ml', 22000, { tanlov: false, mashhur: true, ...r('asalli-choy') }),
    m(20, 3, 'Malina choy', 'Nordon-shirin ta’m, kuzgi kayfiyat', '400 ml', 24000, { tanlov: false, ...r('malina-choy') }),
    m(12, 3, 'Qora choy', 'Choynakda', '500 ml', 15000, { tanlov: false }),
    m(13, 3, 'Ko‘k choy', 'Choynakda', '500 ml', 15000, { tanlov: false }),
    m(21, 4, 'Trileçe fıstıklı', 'Sutli krem va pista uyg‘unligidagi turk shirinligi', '1 bo‘lak', 35000, { mashhur: true, ...r('trilece-fistik') }),
    m(22, 4, 'Trileçe karamel', 'Uch xil sutdan, karamelli, mayin', '1 bo‘lak', 32000, { ...r('trilece-karamel') }),
    m(23, 4, 'San Sebastian', 'Mayin chizkeyk, shokoladli sous bilan', '1 bo‘lak', 38000, { mashhur: true, ...r('san-sebastian') }),
    m(24, 4, 'Soğuk baklava', 'Sutli sous, shokolad va pista bilan', '1 bo‘lak', 40000, { ...r('baklava') }),
    m(14, 4, 'Chizkeyk', 'Klassik, Nyu-York', '120 g', 35000),
    m(15, 4, 'Brauni', 'Shokoladli', '100 g', 25000),
    m(16, 4, 'Kruassan', 'Sariyog‘li', '80 g', 22000),
    m(17, 5, 'Klab sendvich', 'Tovuq, pishloq', '250 g', 38000),
    m(18, 5, 'Panini', 'Mol go‘shti, pishloq', '220 g', 36000),
  ],
  qoshimchalar: [
    { id: 1, guruh: 'hajm', nomi: 'S', narx: 0 }, { id: 2, guruh: 'hajm', nomi: 'M', narx: 5000 }, { id: 3, guruh: 'hajm', nomi: 'L', narx: 10000 },
    { id: 4, guruh: 'qoshimcha', nomi: 'Sirop', narx: 5000 }, { id: 5, guruh: 'qoshimcha', nomi: '+1 shot', narx: 7000 }, { id: 6, guruh: 'qoshimcha', nomi: 'O‘simlik suti', narx: 8000 },
    { id: 7, guruh: 'shakar', nomi: 'Shakarsiz', narx: 0 }, { id: 8, guruh: 'shakar', nomi: '1 qoshiq', narx: 0 }, { id: 9, guruh: 'shakar', nomi: '2 qoshiq', narx: 0 },
  ],
}
