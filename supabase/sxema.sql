-- =====================================================================
-- Coffee Land — Supabase sxemasi
-- Supabase → SQL Editor → New query → hammasini qo'ying → Run.
-- Qayta ishga tushirsa ham buzilmaydi (ma'lumotlar o'chmaydi).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------
-- 1. Jadvallar
-- ---------------------------------------------------------------------

-- Kafe sozlamalari (bitta qator)
create table if not exists public.kafe (
  id              int primary key default 1 check (id = 1),
  nomi            text not null default 'Coffee Land',
  manzil          text not null default '',
  ish_vaqti       text not null default '8:00–22:00',
  qabul_ochiq     boolean not null default true,          -- barista "pauza" qilsa false
  rasm_uslubi     text not null default 'asl' check (rasm_uslubi in ('asl', 'fonsiz')),
  bonus_har       int not null default 0 check (bonus_har >= 0), -- 0 = bonus karta ko'rinmaydi
  olib_ketish     text[] not null default array['Tezroq (~10 daq)', '15 daqiqada', '30 daqiqada', '1 soatda'],
  tolov           text[] not null default array['Olishda to‘layman'],
  promo           jsonb,                                    -- {kichik, katta, pastki, mahsulot_id}
  barista_chat_id text not null default '',                 -- yangi buyurtma shu Telegram chatga ham boradi
  miniapp_url     text not null default '',                 -- bot "Menyuni ochish" tugmasi shu manzilni ochadi
  updated_at      timestamptz not null default now()
);
insert into public.kafe (id) values (1) on conflict (id) do nothing;

-- Filiallar: mijoz qaysi filialdan olib ketishini tanlaydi; har biriga o'z barista guruhi
create table if not exists public.filiallar (
  id              serial primary key,
  nomi            text not null,
  manzil          text not null default '',
  moljal          text not null default '',               -- mo'ljal: "bozor yonida" va h.k.
  lat             double precision,
  lng             double precision,
  ish_vaqti       text not null default '8:00–22:00',
  telefon         text not null default '',
  barista_chat_id text not null default '',               -- shu filial buyurtmalari tushadigan Telegram guruh
  qabul_ochiq     boolean not null default true,          -- filial "pauza"
  slot_daqiqa     int not null default 10 check (slot_daqiqa between 5 and 60),  -- olib ketish vaqti oralig'i
  slot_sigim      int not null default 2 check (slot_sigim between 1 and 50),    -- bitta oraliqqa nechta buyurtma
  tayyorlash_daqiqa int not null default 10 check (tayyorlash_daqiqa between 0 and 120), -- eng erta vaqt: hozir + shuncha
  faol            boolean not null default true,          -- false = mijozga ko'rinmaydi
  tartib          int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.filiallar add column if not exists slot_daqiqa int not null default 10 check (slot_daqiqa between 5 and 60);
alter table public.filiallar add column if not exists slot_sigim int not null default 2 check (slot_sigim between 1 and 50);
alter table public.filiallar add column if not exists tayyorlash_daqiqa int not null default 10 check (tayyorlash_daqiqa between 0 and 120);
-- Birinchi o'rnatishda ikkita filial (keyin admin paneldan o'zgartiriladi)
insert into public.filiallar (nomi, manzil, lat, lng, ish_vaqti, barista_chat_id, tartib)
select v.nomi, v.manzil, v.lat, v.lng, v.ish_vaqti, v.chat, v.tartib
from public.kafe k,
     lateral (values ('1-filial', k.manzil, 41.008898::float8, 70.093691::float8, k.ish_vaqti, k.barista_chat_id, 1),
                     ('2-filial', '', null::float8, null::float8, k.ish_vaqti, '', 2)) v(nomi, manzil, lat, lng, ish_vaqti, chat, tartib)
where k.id = 1 and not exists (select 1 from public.filiallar);

create table if not exists public.kategoriyalar (
  id     serial primary key,
  nomi   text not null,
  tartib int not null default 0,
  faol   boolean not null default true
);

create table if not exists public.mahsulotlar (
  id            serial primary key,
  kategoriya_id int references public.kategoriyalar (id) on delete set null,
  nomi          text not null,
  tavsif        text not null default '',
  hajm          text not null default '',
  narx          int not null check (narx >= 0),
  aksiya_narx   int check (aksiya_narx >= 0),
  rasm          text not null default '',
  rasm_fonsiz   text not null default '',
  tanlov        boolean not null default false,  -- hajm/qo'shimcha/shakar tanlanadimi
  mashhur       boolean not null default false,
  mavjud        boolean not null default true,   -- stop-list: false = "Bugun tugadi"
  faol          boolean not null default true,   -- false = menyuda umuman ko'rinmaydi
  tartib        int not null default 0,
  created_at    timestamptz not null default now()
);

-- Filial bo'yicha stop-list: qator bor = shu filialda tugagan
create table if not exists public.filial_tugagan (
  filial_id   int not null references public.filiallar (id) on delete cascade,
  mahsulot_id int not null references public.mahsulotlar (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (filial_id, mahsulot_id)
);

create table if not exists public.qoshimchalar (
  id     serial primary key,
  guruh  text not null check (guruh in ('hajm', 'qoshimcha', 'shakar')),
  nomi   text not null,
  narx   int not null default 0 check (narx >= 0),
  tartib int not null default 0,
  faol   boolean not null default true
);

create table if not exists public.bannerlar (
  id            serial primary key,
  rasm          text not null,
  alt           text not null default '',
  kategoriya_id int references public.kategoriyalar (id) on delete set null,
  mahsulot_id   int references public.mahsulotlar (id) on delete set null,
  tartib        int not null default 0,
  faol          boolean not null default true
);

create table if not exists public.kirish_slaydlar (
  id          serial primary key,
  sarlavha    text not null,
  matn        text not null default '',
  mahsulot_id int references public.mahsulotlar (id) on delete set null,
  tartib      int not null default 0,
  faol        boolean not null default true
);

create table if not exists public.mijozlar (
  tg_id      bigint primary key,
  ism        text,
  telefon    text,
  username   text,
  til        text,
  filial_id  int references public.filiallar (id) on delete set null,  -- oxirgi tanlagan filiali
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.mijozlar add column if not exists filial_id int references public.filiallar (id) on delete set null;

-- Har kuni har filialda raqam 1 dan boshlanadi (#1, #2 ...) — kassada aytish oson
create table if not exists public.kunlik_raqam (
  kun       date not null,
  filial_id int not null,
  oxirgi    int not null,
  primary key (kun, filial_id)
);

create table if not exists public.buyurtmalar (
  id          bigserial primary key,
  raqam       int not null,
  kun         date not null,
  tg_id       bigint not null,
  ism         text not null,
  telefon     text not null,
  savat       jsonb not null,   -- mijoz yuborgani (takrorlash uchun)
  qatorlar    jsonb not null,   -- serverda hisoblangan: nomi, qism, soni, birlik, summa
  jami        int not null,
  olib_ketish text not null default '',
  tolov       text not null default '',
  izoh        text not null default '',
  filial_id   int references public.filiallar (id) on delete set null,
  olish_vaqti timestamptz,      -- mijoz tanlagan olib ketish oralig'ining boshi
  holat       text not null default 'yangi' check (holat in ('yangi', 'tayyorlanmoqda', 'tayyor', 'berildi', 'bekor')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists buyurtmalar_mijoz on public.buyurtmalar (tg_id, created_at desc);
create index if not exists buyurtmalar_holat on public.buyurtmalar (holat, created_at desc);

-- Oldingi o'rnatishdan o'tish: filial ustuni, raqam filial bo'yicha, eski hisoblagich
alter table public.buyurtmalar add column if not exists filial_id int references public.filiallar (id) on delete set null;
update public.buyurtmalar set filial_id = (select id from public.filiallar order by tartib, id limit 1) where filial_id is null;
alter table public.buyurtmalar drop constraint if exists buyurtmalar_kun_raqam_key;
create unique index if not exists buyurtmalar_filial_raqam on public.buyurtmalar (filial_id, kun, raqam);
create index if not exists buyurtmalar_filial_holat on public.buyurtmalar (filial_id, holat, created_at desc);
alter table public.buyurtmalar add column if not exists olish_vaqti timestamptz;
create index if not exists buyurtmalar_filial_vaqt on public.buyurtmalar (filial_id, olish_vaqti);
insert into public.kunlik_raqam (kun, filial_id, oxirgi)
  select kun, filial_id, max(raqam) from public.buyurtmalar where filial_id is not null group by kun, filial_id
  on conflict (kun, filial_id) do update set oxirgi = greatest(public.kunlik_raqam.oxirgi, excluded.oxirgi);
drop table if exists public.kunlik_hisob;

-- Xodimlar: Supabase Auth foydalanuvchisi + rol
create table if not exists public.xodimlar (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  ism        text not null default '',
  rol        text not null check (rol in ('admin', 'barista')),
  filial_id  int references public.filiallar (id) on delete set null,  -- barista qaysi filialda (bo'sh = hammasi)
  created_at timestamptz not null default now()
);
alter table public.xodimlar add column if not exists filial_id int references public.filiallar (id) on delete set null;

-- ---------------------------------------------------------------------
-- 2. Yordamchi funksiyalar
-- ---------------------------------------------------------------------

-- Joriy xodimning roli ('admin' | 'barista' | null)
create or replace function public.rolim() returns text
language sql stable security definer set search_path = public as $$
  select rol from public.xodimlar where user_id = auth.uid()
$$;

-- Xodim shu filial bilan ishlay oladimi (admin — hammasi; barista — o'z filiali yoki filiali bo'sh bo'lsa hammasi)
create or replace function public._filialga_ruxsat(p_filial int) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select x.rol = 'admin' or x.filial_id is null or x.filial_id = p_filial
                   from public.xodimlar x where x.user_id = auth.uid()), false)
$$;

-- Ish vaqti ichidami: "8:00–22:00" (tun bo'yi bo'lsa "20:00–2:00"). Tushunib bo'lmasa (masalan "24/7") — doim ochiq
create or replace function public._ochiqmi(p_ish text, p_t timestamptz) returns boolean
language plpgsql immutable as $$
declare
  m text[] := regexp_match(coalesce(p_ish, ''), '(\d{1,2})[:.](\d{2})\D+(\d{1,2})[:.](\d{2})');
  v_t time := (p_t at time zone 'Asia/Tashkent')::time;
  v_a time;
  v_b time;
begin
  if m is null then return true; end if;
  v_a := make_time(least(m[1]::int, 23), least(m[2]::int, 59), 0);
  v_b := case when m[3]::int >= 24 then time '23:59:59' else make_time(m[3]::int, least(m[4]::int, 59), 0) end;
  if v_a = v_b then return true; end if;
  if v_a < v_b then return v_t >= v_a and v_t < v_b; end if;
  return v_t >= v_a or v_t < v_b;
end $$;

-- Vaqtni oraliq boshiga yaxlitlash (Toshkent soati bo'yicha: 09:00, 09:10 ...)
create or replace function public._oraliq(p_daqiqa int, p_t timestamptz, p_yuqoriga boolean default false) returns timestamptz
language sql immutable as $$
  select case when p_yuqoriga and b < p_t then b + make_interval(mins => p_daqiqa) else b end
  from (select date_bin(make_interval(mins => p_daqiqa), p_t, timestamptz '2000-01-01 00:00:00+05') b) x
$$;

create or replace function public._som(n int) returns text
language sql immutable as $$
  select replace(to_char(coalesce(n, 0), 'FM999,999,990'), ',', ' ') || ' so‘m'
$$;

create or replace function public._html(s text) returns text
language sql immutable as $$
  select replace(replace(replace(coalesce(s, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;')
$$;

-- URL-kodlangan matnni ochish (%D0%9C → М, + → bo'sh joy)
create or replace function public._url_decode(s text) returns text
language plpgsql immutable strict as $$
declare
  b bytea := ''::bytea;
  i int := 1;
  n int;
  c text;
begin
  s := replace(s, '+', ' ');
  n := length(s);
  while i <= n loop
    c := substr(s, i, 1);
    if c = '%' and i + 2 <= n and substr(s, i + 1, 2) ~ '^[0-9A-Fa-f]{2}$' then
      b := b || decode(substr(s, i + 1, 2), 'hex');
      i := i + 3;
    else
      b := b || convert_to(c, 'UTF8');
      i := i + 1;
    end if;
  end loop;
  return convert_from(b, 'UTF8');
end $$;

-- Telegram Mini App initData imzosini tekshiradi va foydalanuvchini qaytaradi.
-- Bot tokeni Vault'da: name = 'telegram_bot_token'.
create or replace function public._tg_tekshir(p_init text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  v_token text;
  v_hash  text;
  v_dcs   text;
  v_user  text;
  v_auth  text;
  v_calc  text;
begin
  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token' limit 1;
  if v_token is null then
    raise exception 'Server sozlanmagan: bot tokeni yo‘q';
  end if;
  if coalesce(p_init, '') = '' then
    raise exception 'Mini-app''ni Telegram ichida oching';
  end if;

  with juft as (
    select public._url_decode(split_part(kv, '=', 1)) as k,
           public._url_decode(substr(kv, strpos(kv, '=') + 1)) as v
    from unnest(string_to_array(p_init, '&')) as kv
    where strpos(kv, '=') > 0
  )
  select max(v) filter (where k = 'hash'),
         string_agg(k || '=' || v, E'\n' order by k collate "C") filter (where k <> 'hash'),
         max(v) filter (where k = 'user'),
         max(v) filter (where k = 'auth_date')
    into v_hash, v_dcs, v_user, v_auth
  from juft;

  v_calc := encode(
    hmac(convert_to(v_dcs, 'UTF8'),
         hmac(convert_to(v_token, 'UTF8'), convert_to('WebAppData', 'UTF8'), 'sha256'),
         'sha256'),
    'hex');

  if v_hash is null or v_user is null or v_calc <> lower(v_hash) then
    raise exception 'Telegram tekshiruvidan o‘tmadi — mini-app''ni qayta oching';
  end if;
  if v_auth is null or extract(epoch from now()) - v_auth::bigint > 172800 then
    raise exception 'Sessiya eskirgan — mini-app''ni yopib, qayta oching';
  end if;
  return v_user::jsonb;
end $$;

-- Telegram'ga xabar (pg_net orqali, kutmasdan). Xato bo'lsa buyurtmani to'xtatmaydi.
create or replace function public._tg_yubor(p_chat text, p_text text, p_markup jsonb default null) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_token text;
begin
  if coalesce(p_chat, '') = '' or coalesce(p_text, '') = '' then return; end if;
  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token' limit 1;
  if v_token is null then return; end if;
  perform net.http_post(
    url     := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    body    := jsonb_strip_nulls(jsonb_build_object('chat_id', p_chat, 'text', p_text, 'parse_mode', 'HTML', 'reply_markup', p_markup)),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
exception when others then
  raise warning 'Telegram xabari yuborilmadi: %', sqlerrm;
end $$;

-- Buyurtma qatorlari matn ko'rinishida
create or replace function public._qatorlar_matn(p jsonb, p_html boolean default false) returns text
language sql immutable as $$
  select string_agg(
    format('• %s%s ×%s',
      case when p_html then public._html(q->>'nomi') else q->>'nomi' end,
      case when jsonb_array_length(coalesce(q->'qism', '[]')) > 0
        then ' (' || (select string_agg(t, ', ') from jsonb_array_elements_text(q->'qism') t) || ')' else '' end,
      q->>'soni'),
    E'\n')
  from jsonb_array_elements(p) q
$$;

-- ---------------------------------------------------------------------
-- 3. Mijoz uchun funksiyalar (mini-app chaqiradi)
-- ---------------------------------------------------------------------

-- Butun menyu bitta so'rovda
create or replace function public.menyu() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ok', true,
    'kafe', (select jsonb_build_object('nomi', nomi, 'manzil', manzil, 'ish_vaqti', ish_vaqti, 'qabul_ochiq', qabul_ochiq,
                                       'rasm_uslubi', rasm_uslubi, 'bonus_har', bonus_har) from public.kafe where id = 1),
    'olib_ketish', (select to_jsonb(olib_ketish) from public.kafe where id = 1),
    'tolov', (select to_jsonb(tolov) from public.kafe where id = 1),
    'promo', (select promo from public.kafe where id = 1),
    'kategoriyalar', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nomi', nomi) order by tartib, id)
                                 from public.kategoriyalar where faol), '[]'::jsonb),
    'mahsulotlar', coalesce((select jsonb_agg(jsonb_build_object(
                                'id', id, 'kategoriya_id', kategoriya_id, 'nomi', nomi, 'tavsif', tavsif, 'hajm', hajm,
                                'narx', narx, 'aksiya_narx', aksiya_narx, 'rasm', rasm, 'rasm_fonsiz', rasm_fonsiz,
                                'tanlov', tanlov, 'mashhur', mashhur, 'mavjud', mavjud) order by tartib, id)
                               from public.mahsulotlar where faol), '[]'::jsonb),
    'qoshimchalar', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'guruh', guruh, 'nomi', nomi, 'narx', narx) order by guruh, tartib, id)
                                from public.qoshimchalar where faol), '[]'::jsonb),
    'bannerlar', coalesce((select jsonb_agg(jsonb_build_object('rasm', rasm, 'alt', alt, 'kategoriya_id', kategoriya_id, 'mahsulot_id', mahsulot_id) order by tartib, id)
                             from public.bannerlar where faol), '[]'::jsonb),
    'kirish', coalesce((select jsonb_agg(jsonb_build_object('sarlavha', sarlavha, 'matn', matn, 'mahsulot_id', mahsulot_id) order by tartib, id)
                          from public.kirish_slaydlar where faol), '[]'::jsonb),
    'filiallar', coalesce((select jsonb_agg(jsonb_build_object(
                             'id', f.id, 'nomi', f.nomi, 'manzil', f.manzil, 'moljal', f.moljal, 'lat', f.lat, 'lng', f.lng,
                             'ish_vaqti', f.ish_vaqti, 'telefon', f.telefon, 'qabul_ochiq', f.qabul_ochiq,
                             'ochiq', public._ochiqmi(f.ish_vaqti, now()), 'slot_daqiqa', f.slot_daqiqa,
                             'tugagan', coalesce((select jsonb_agg(t.mahsulot_id order by t.mahsulot_id) from public.filial_tugagan t where t.filial_id = f.id), '[]'::jsonb)
                           ) order by f.tartib, f.id)
                           from public.filiallar f where f.faol), '[]'::jsonb)
  )
$$;

-- Olib ketish vaqtlari: bugungi eng yaqin 18 ta oraliq, bandlari belgilangan
create or replace function public.vaqtlar(filial_id int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_variable
declare
  f public.filiallar%rowtype;
  v_bosh timestamptz;
  v_tun  timestamptz;
begin
  select * into f from public.filiallar x where x.id = filial_id and x.faol;
  if f.id is null then return '[]'::jsonb; end if;
  v_bosh := public._oraliq(f.slot_daqiqa, now() + make_interval(mins => f.tayyorlash_daqiqa), true);
  v_tun := ((now() at time zone 'Asia/Tashkent')::date + 1)::timestamp at time zone 'Asia/Tashkent';
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'vaqt', s.t, 'soat', to_char(s.t at time zone 'Asia/Tashkent', 'HH24:MI'),
             'qoldi', greatest(0, f.slot_sigim - s.n), 'band', s.n >= f.slot_sigim) order by s.t)
    from (
      select g.t, (select count(*)::int from public.buyurtmalar b
                   where b.filial_id = f.id and b.olish_vaqti = g.t and b.holat <> 'bekor') n
      from generate_series(v_bosh, v_tun - interval '1 minute', make_interval(mins => f.slot_daqiqa)) g(t)
      where public._ochiqmi(f.ish_vaqti, g.t)
      order by g.t
      limit 18
    ) s
  ), '[]'::jsonb);
end $$;

-- Buyurtma berish: Telegram tekshiruvi + narx serverda qayta hisoblanadi
drop function if exists public.buyurtma_ber(text, jsonb, text, text, text, text, text);
drop function if exists public.buyurtma_ber(text, jsonb, text, text, text, text, text, int);
create or replace function public.buyurtma_ber(
  init_data text, savat jsonb, ism text, telefon text,
  olib_ketish text default '', tolov text default '', izoh text default '', filial_id int default null,
  olish_vaqti timestamptz default null
) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
#variable_conflict use_variable
declare
  v_u      jsonb;
  v_tg     bigint;
  v_ochiq  boolean;
  v_line   jsonb;
  m        public.mahsulotlar%rowtype;
  q        record;
  v_soni   int;
  v_birlik int;
  v_qism   text[];
  v_ids    int[];
  v_qator  jsonb := '[]'::jsonb;
  v_jami   int := 0;
  v_kun    date := (now() at time zone 'Asia/Tashkent')::date;
  v_raqam  int;
  v_id     bigint;
  v_ism    text;
  v_tel    text;
  f        public.filiallar%rowtype;
  v_vaqt   timestamptz;
  v_eng    timestamptz;
  v_tun    timestamptz;
begin
  v_u := public._tg_tekshir(init_data);
  v_tg := (v_u->>'id')::bigint;

  select qabul_ochiq into v_ochiq from public.kafe where id = 1;
  if not coalesce(v_ochiq, false) then raise exception 'Hozir buyurtma qabul qilinmayapti — birozdan keyin urinib ko‘ring'; end if;

  -- Filial: tanlangani yoki (eski ilova uchun) birinchi faol filial
  if filial_id is null then
    select * into f from public.filiallar x where x.faol order by x.tartib, x.id limit 1;
  else
    select * into f from public.filiallar x where x.id = filial_id and x.faol;
  end if;
  if f.id is null then raise exception 'Filialni tanlang'; end if;
  if not f.qabul_ochiq then raise exception '«%» hozir buyurtma qabul qilmayapti — boshqa filialni tanlang', f.nomi; end if;

  -- Olib ketish vaqti: bitta oraliqqa slot_sigim tadan ortiq buyurtma yo'q (bir vaqtda bosilsa ham — qulf)
  perform pg_advisory_xact_lock(hashtext('coffeeland_navbat'), f.id);
  v_eng := public._oraliq(f.slot_daqiqa, now() + make_interval(mins => f.tayyorlash_daqiqa), true);
  v_tun := ((now() at time zone 'Asia/Tashkent')::date + 1)::timestamp at time zone 'Asia/Tashkent';
  if olish_vaqti is null then
    select g.t into v_vaqt
    from generate_series(v_eng, v_tun - interval '1 minute', make_interval(mins => f.slot_daqiqa)) g(t)
    where public._ochiqmi(f.ish_vaqti, g.t)
      and (select count(*) from public.buyurtmalar b where b.filial_id = f.id and b.olish_vaqti = g.t and b.holat <> 'bekor') < f.slot_sigim
    order by g.t limit 1;
    if v_vaqt is null then raise exception '«%» bugun boshqa buyurtma ololmaydi — ish vaqti %', f.nomi, f.ish_vaqti; end if;
  else
    v_vaqt := public._oraliq(f.slot_daqiqa, olish_vaqti);
    if v_vaqt < now() + make_interval(mins => f.tayyorlash_daqiqa / 2) then raise exception 'Bu vaqt o‘tib ketdi — boshqa vaqtni tanlang'; end if;
    if v_vaqt >= v_tun then raise exception 'Faqat bugungi vaqtni tanlash mumkin'; end if;
    if not public._ochiqmi(f.ish_vaqti, v_vaqt) then raise exception 'Bu vaqtda filial yopiq — ish vaqti %', f.ish_vaqti; end if;
    if (select count(*) from public.buyurtmalar b where b.filial_id = f.id and b.olish_vaqti = v_vaqt and b.holat <> 'bekor') >= f.slot_sigim then
      raise exception '% band — boshqa vaqtni tanlang', to_char(v_vaqt at time zone 'Asia/Tashkent', 'HH24:MI');
    end if;
  end if;

  v_ism := left(btrim(coalesce(ism, '')), 60);
  if length(v_ism) < 2 then raise exception 'Ismingizni yozing'; end if;
  v_tel := left(regexp_replace(coalesce(telefon, ''), '[^0-9+]', '', 'g'), 20);
  if length(regexp_replace(v_tel, '\D', '', 'g')) < 9 then raise exception 'Telefon raqamni to‘liq yozing'; end if;

  if jsonb_typeof(savat) is distinct from 'array' or jsonb_array_length(savat) = 0 then raise exception 'Savat bo‘sh'; end if;
  if jsonb_array_length(savat) > 30 then raise exception 'Savatda juda ko‘p qator'; end if;
  if (select count(*) from public.buyurtmalar b where b.tg_id = v_tg and b.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Juda ko‘p buyurtma — bir necha daqiqa kuting';
  end if;

  for v_line in select value from jsonb_array_elements(savat) loop
    select * into m from public.mahsulotlar where id = (v_line->>'id')::int and faol;
    if not found then raise exception 'Menyuda yo‘q mahsulot — menyuni yangilang'; end if;
    if not m.mavjud or exists (select 1 from public.filial_tugagan t where t.filial_id = f.id and t.mahsulot_id = m.id) then
      raise exception '«%» bu filialda tugadi', m.nomi;
    end if;

    v_soni := greatest(1, least(20, coalesce((v_line->>'soni')::int, 1)));
    v_birlik := coalesce(m.aksiya_narx, m.narx);
    v_qism := '{}';
    if m.tanlov then
      v_ids := array_remove(
        array[(v_line->>'hajm_id')::int, (v_line->>'shakar_id')::int]
        || coalesce((select array_agg(x::int) from jsonb_array_elements_text(coalesce(v_line->'qoshimcha_ids', '[]'::jsonb)) x), '{}'::int[]),
        null);
      for q in select k.nomi, k.narx from public.qoshimchalar k
               where k.id = any (v_ids) and k.faol
               order by case k.guruh when 'hajm' then 0 when 'qoshimcha' then 1 else 2 end, k.tartib, k.id loop
        v_birlik := v_birlik + q.narx;
        v_qism := v_qism || q.nomi;
      end loop;
    end if;

    v_jami := v_jami + v_birlik * v_soni;
    v_qator := v_qator || jsonb_build_array(jsonb_build_object(
      'id', m.id, 'nomi', m.nomi, 'qism', to_jsonb(v_qism), 'soni', v_soni, 'birlik', v_birlik, 'summa', v_birlik * v_soni));
  end loop;

  insert into public.kunlik_raqam as h (kun, filial_id, oxirgi) values (v_kun, f.id, 1)
    on conflict on constraint kunlik_raqam_pkey do update set oxirgi = h.oxirgi + 1
    returning h.oxirgi into v_raqam;

  insert into public.mijozlar as c (tg_id, ism, telefon, username, til, filial_id)
    values (v_tg, v_ism, v_tel, v_u->>'username', v_u->>'language_code', f.id)
    on conflict (tg_id) do update set ism = excluded.ism, telefon = excluded.telefon, username = excluded.username,
                                      filial_id = excluded.filial_id, updated_at = now();

  insert into public.buyurtmalar (raqam, kun, tg_id, ism, telefon, savat, qatorlar, jami, olib_ketish, tolov, izoh, filial_id, olish_vaqti)
    values (v_raqam, v_kun, v_tg, v_ism, v_tel, savat, v_qator, v_jami,
            to_char(v_vaqt at time zone 'Asia/Tashkent', 'HH24:MI'), left(coalesce(tolov, ''), 60), left(btrim(coalesce(izoh, '')), 300), f.id, v_vaqt)
    returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'raqam', v_raqam, 'jami', v_jami, 'filial', f.nomi,
                            'olish_vaqti', v_vaqt, 'soat', to_char(v_vaqt at time zone 'Asia/Tashkent', 'HH24:MI'));
end $$;

-- Mijozning oxirgi 30 ta buyurtmasi
create or replace function public.buyurtmalarim(init_data text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  v_tg bigint;
begin
  v_tg := (public._tg_tekshir(init_data)->>'id')::bigint;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', b.id, 'raqam', b.raqam, 'sana', b.created_at, 'holat', b.holat, 'jami', b.jami,
      'olib_ketish', b.olib_ketish, 'tolov', b.tolov, 'izoh', b.izoh, 'savat', b.savat,
      'filial_id', b.filial_id, 'filial', (select f.nomi from public.filiallar f where f.id = b.filial_id), 'olish_vaqti', b.olish_vaqti,
      'mahsulotlar', (select jsonb_agg(format('%s%s ×%s — %s', q->>'nomi',
                        case when jsonb_array_length(q->'qism') > 0
                          then ' (' || (select string_agg(t, ', ') from jsonb_array_elements_text(q->'qism') t) || ')' else '' end,
                        q->>'soni', public._som((q->>'summa')::int)))
                      from jsonb_array_elements(b.qatorlar) q)
    ) order by b.created_at desc)
    from (select * from public.buyurtmalar where tg_id = v_tg order by created_at desc limit 30) b
  ), '[]'::jsonb);
end $$;

-- Profildan ism/telefonni saqlash
create or replace function public.mijoz_saqla(init_data text, ism text, telefon text) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
#variable_conflict use_variable
declare
  v_u jsonb := public._tg_tekshir(init_data);
begin
  insert into public.mijozlar as c (tg_id, ism, telefon, username, til)
    values ((v_u->>'id')::bigint, left(btrim(coalesce(ism, '')), 60), left(regexp_replace(coalesce(telefon, ''), '[^0-9+]', '', 'g'), 20),
            v_u->>'username', v_u->>'language_code')
    on conflict (tg_id) do update set ism = excluded.ism, telefon = excluded.telefon, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 4. Xodimlar uchun funksiyalar (barista/admin panel chaqiradi)
-- ---------------------------------------------------------------------

-- Butun kafe pauzasi va umumiy stop-list — faqat admin
create or replace function public.qabul_ochiq_qil(ochiq boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.rolim() is distinct from 'admin' then raise exception 'Ruxsat yo‘q'; end if;
  update public.kafe set qabul_ochiq = ochiq, updated_at = now() where id = 1;
end $$;

create or replace function public.mavjud_qil(mahsulot_id int, mavjud boolean) returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
begin
  if public.rolim() is distinct from 'admin' then raise exception 'Ruxsat yo‘q'; end if;
  update public.mahsulotlar set mavjud = mavjud where id = mahsulot_id;
end $$;

-- Filial pauzasi — o'z filialining baristasi yoki admin
create or replace function public.filial_qabul_qil(filial_id int, ochiq boolean) returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
begin
  if not public._filialga_ruxsat(filial_id) then raise exception 'Ruxsat yo‘q'; end if;
  update public.filiallar set qabul_ochiq = ochiq, updated_at = now() where id = filial_id;
end $$;

-- Filialda mahsulot tugadi / qaytib keldi
create or replace function public.tugadi_qil(filial_id int, mahsulot_id int, tugadi boolean) returns void
language plpgsql security definer set search_path = public as $$
#variable_conflict use_variable
begin
  if not public._filialga_ruxsat(filial_id) then raise exception 'Ruxsat yo‘q'; end if;
  if tugadi then
    insert into public.filial_tugagan (filial_id, mahsulot_id) values (filial_id, mahsulot_id) on conflict do nothing;
  else
    delete from public.filial_tugagan t where t.filial_id = filial_id and t.mahsulot_id = mahsulot_id;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 5. Triggerlar: vaqt belgisi va Telegram xabarlari
-- ---------------------------------------------------------------------

create or replace function public._yangilandi() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists buyurtmalar_yangilandi on public.buyurtmalar;
create trigger buyurtmalar_yangilandi before update on public.buyurtmalar
  for each row execute function public._yangilandi();

create or replace function public._buyurtma_xabar() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_royxat text := public._qatorlar_matn(new.qatorlar, true);
  v_chat   text;
  v_matn   text;
  v_filial text;
  v_har    int;
  v_soni   int;
begin
  select f.nomi, nullif(f.barista_chat_id, '') into v_filial, v_chat from public.filiallar f where f.id = new.filial_id;
  v_filial := coalesce(v_filial, '');

  if tg_op = 'INSERT' then
    perform public._tg_yubor(new.tg_id::text, format(
      E'✓ <b>#%s</b> buyurtmangiz qabul qilindi.%s\n\n%s\n\nJami: <b>%s</b>\nTayyor bo‘lganda shu yerga yozamiz. Bizni tanlaganingiz uchun rahmat!',
      new.raqam, case when v_filial <> '' then E'\nOlib ketish: ' || public._html(v_filial) || coalesce(', ' || public._html(nullif(new.olib_ketish, '')), '') else '' end,
      v_royxat, public._som(new.jami)));

    if v_chat is null then select nullif(barista_chat_id, '') into v_chat from public.kafe where id = 1; end if;
    perform public._tg_yubor(v_chat, format(
      E'● <b>#%s</b> Yangi buyurtma%s · %s · %s\nOlib ketadi: <b>%s</b>\n\n%s\n\nJami: <b>%s</b>%s',
      new.raqam, case when v_filial <> '' then ' · ' || public._html(v_filial) else '' end,
      public._html(new.ism), public._html(new.telefon), public._html(new.olib_ketish), v_royxat, public._som(new.jami),
      case when new.izoh <> '' then E'\nIzoh: ' || public._html(new.izoh) else '' end));

  elsif new.holat is distinct from old.holat then
    v_matn := case new.holat
      when 'tayyorlanmoqda' then format('◔ <b>#%s</b> tayyorlanmoqda.', new.raqam)
      when 'tayyor'         then format('✓ <b>#%s</b> tayyor! %s raqamingizni ayting.', new.raqam,
                                        case when v_filial <> '' then public._html(v_filial) || ' kassasiga kelib' else 'Kassaga kelib' end)
      when 'bekor'          then format('✕ <b>#%s</b> bekor qilindi. Savol bo‘lsa, shu yerga yozing.', new.raqam)
    end;
    -- Berildi: rahmat + sodiqlik kartasi holati
    if new.holat = 'berildi' then
      select bonus_har into v_har from public.kafe where id = 1;
      select count(*) into v_soni from public.buyurtmalar b where b.tg_id = new.tg_id and b.holat = 'berildi';
      v_matn := format(E'✓ <b>#%s</b> — yoqimli ishtaha!\nBizni tanlaganingiz uchun rahmat. Yana kutib qolamiz.', new.raqam)
        || case
             when coalesce(v_har, 0) <= 0 then ''
             when v_soni % v_har = 0 then E'\n\nSodiqlik kartangiz to‘ldi — keyingi ichimlik <b>sovg‘a</b>! Kassada shu xabarni ko‘rsating.'
             else format(E'\n\nSodiqlik kartasi: <b>%s/%s</b> — yana %s ta, keyingisi sovg‘a.', v_soni % v_har, v_har, v_har - v_soni % v_har)
           end;
    end if;
    perform public._tg_yubor(new.tg_id::text, v_matn);
  end if;
  return null;
end $$;

drop trigger if exists buyurtmalar_xabar on public.buyurtmalar;
create trigger buyurtmalar_xabar after insert or update of holat on public.buyurtmalar
  for each row execute function public._buyurtma_xabar();

alter table public.kafe add column if not exists miniapp_url text not null default '';

-- Telegram webhook siri (Vault'da, birinchi marta avtomatik yaratiladi)
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'telegram_webhook_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'telegram_webhook_secret', 'Telegram webhook secret_token');
  end if;
end $$;

-- Bot funksiyasi (service_role) uchun: token, webhook siri va mini-app manzili
create or replace function public.bot_sozlama()
returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'token',  (select decrypted_secret from vault.decrypted_secrets where name = 'telegram_bot_token'),
    'secret', (select decrypted_secret from vault.decrypted_secrets where name = 'telegram_webhook_secret'),
    'app',    (select miniapp_url from public.kafe where id = 1));
$$;
revoke execute on function public.bot_sozlama() from public, anon, authenticated;
grant execute on function public.bot_sozlama() to service_role;

-- ---------------------------------------------------------------------
-- 6. Xavfsizlik (RLS va ruxsatlar)
-- ---------------------------------------------------------------------

alter table public.kafe            enable row level security;
alter table public.kategoriyalar   enable row level security;
alter table public.mahsulotlar     enable row level security;
alter table public.qoshimchalar    enable row level security;
alter table public.bannerlar       enable row level security;
alter table public.kirish_slaydlar enable row level security;
alter table public.mijozlar        enable row level security;
alter table public.kunlik_raqam    enable row level security;
alter table public.filiallar       enable row level security;
alter table public.filial_tugagan  enable row level security;
alter table public.buyurtmalar     enable row level security;
alter table public.xodimlar        enable row level security;

-- Menyu: hamma o'qiydi, faqat admin o'zgartiradi
do $$
declare t text;
begin
  foreach t in array array['kafe', 'filiallar', 'filial_tugagan', 'kategoriyalar', 'mahsulotlar', 'qoshimchalar', 'bannerlar', 'kirish_slaydlar'] loop
    execute format('drop policy if exists "hamma oqiydi" on public.%I', t);
    execute format('create policy "hamma oqiydi" on public.%I for select using (true)', t);
    execute format('drop policy if exists "admin yozadi" on public.%I', t);
    execute format('create policy "admin yozadi" on public.%I for all to authenticated using (public.rolim() = ''admin'') with check (public.rolim() = ''admin'')', t);
  end loop;
end $$;
-- Bu loyihada yangi jadvallarga huquq avtomatik berilmasligi mumkin — aniq beramiz (qatorlarni RLS cheklaydi)
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on public.kafe, public.filiallar, public.kategoriyalar, public.mahsulotlar, public.qoshimchalar,
  public.bannerlar, public.kirish_slaydlar, public.filial_tugagan, public.xodimlar, public.mijozlar, public.buyurtmalar to authenticated;
grant insert, update, delete on public.kafe, public.filiallar, public.kategoriyalar, public.mahsulotlar, public.qoshimchalar,
  public.bannerlar, public.kirish_slaydlar, public.filial_tugagan, public.xodimlar to authenticated;
grant usage, select on all sequences in schema public to authenticated;
-- Rasm ombori: o'qish hammaga (bucket ochiq); yuklashdan keyin Supabase faylni qayta o'qiydi
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    drop policy if exists "rasmlar: hamma koradi" on storage.objects;
    create policy "rasmlar: hamma koradi" on storage.objects for select using (bucket_id = 'rasmlar');
  end if;
end $$;

-- Guruh ID'lari mijozga kerak emas: mini-app menyuni menyu() orqali oladi
revoke select on public.kafe, public.filiallar from anon;

-- Buyurtmalar: xodim faqat o'z filialinikini ko'radi; o'zgartirish faqat "holat" ustuni
drop policy if exists "xodim koradi" on public.buyurtmalar;
create policy "xodim koradi" on public.buyurtmalar for select to authenticated using (public._filialga_ruxsat(filial_id));
drop policy if exists "xodim holatni ozgartiradi" on public.buyurtmalar;
create policy "xodim holatni ozgartiradi" on public.buyurtmalar for update to authenticated
  using (public._filialga_ruxsat(filial_id)) with check (public._filialga_ruxsat(filial_id));
revoke insert, update, delete on public.buyurtmalar from anon, authenticated;
grant update (holat) on public.buyurtmalar to authenticated;

-- Mijozlar: faqat xodimlar ko'radi
drop policy if exists "xodim koradi" on public.mijozlar;
create policy "xodim koradi" on public.mijozlar for select to authenticated using (public.rolim() is not null);

-- Xodimlar: o'zini ko'radi; admin hammasini boshqaradi
drop policy if exists "ozini koradi" on public.xodimlar;
create policy "ozini koradi" on public.xodimlar for select to authenticated using (user_id = auth.uid() or public.rolim() = 'admin');
drop policy if exists "admin boshqaradi" on public.xodimlar;
create policy "admin boshqaradi" on public.xodimlar for all to authenticated using (public.rolim() = 'admin') with check (public.rolim() = 'admin');

-- Ichki funksiyalarni tashqaridan chaqirib bo'lmaydi
revoke all on function public._tg_tekshir(text) from public, anon, authenticated;
revoke all on function public._tg_yubor(text, text, jsonb) from public, anon, authenticated;
revoke all on function public._buyurtma_xabar() from public, anon, authenticated;

grant execute on function public.menyu() to anon, authenticated;
grant execute on function public.buyurtma_ber(text, jsonb, text, text, text, text, text, int, timestamptz) to anon, authenticated;
grant execute on function public.vaqtlar(int) to anon, authenticated;
grant execute on function public.buyurtmalarim(text) to anon, authenticated;
grant execute on function public.mijoz_saqla(text, text, text) to anon, authenticated;
revoke all on function public.qabul_ochiq_qil(boolean) from public, anon;
revoke all on function public.mavjud_qil(int, boolean) from public, anon;
grant execute on function public.qabul_ochiq_qil(boolean) to authenticated;
grant execute on function public.mavjud_qil(int, boolean) to authenticated;
revoke all on function public.filial_qabul_qil(int, boolean) from public, anon;
revoke all on function public.tugadi_qil(int, int, boolean) from public, anon;
grant execute on function public.filial_qabul_qil(int, boolean) to authenticated;
grant execute on function public.tugadi_qil(int, int, boolean) to authenticated;
revoke all on function public._filialga_ruxsat(int) from public, anon;
grant execute on function public._filialga_ruxsat(int) to authenticated;

-- Yordamchi funksiyalarga qat'iy search_path; rolim() faqat ro'yxatdan o'tganlarga
alter function public._yangilandi() set search_path = public;
alter function public._som(int) set search_path = public;
alter function public._html(text) set search_path = public;
alter function public._url_decode(text) set search_path = public;
alter function public._qatorlar_matn(jsonb, boolean) set search_path = public;
alter function public._ochiqmi(text, timestamptz) set search_path = public;
alter function public._oraliq(int, timestamptz, boolean) set search_path = public;
revoke execute on function public.rolim() from public, anon;
grant execute on function public.rolim() to authenticated;

-- ---------------------------------------------------------------------
-- 7. Real vaqt (barista paneli yangi buyurtmani shu zahoti ko'radi)
-- ---------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.buyurtmalar;
exception when duplicate_object or undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.filial_tugagan;
exception when duplicate_object or undefined_object then null;
end $$;

-- ---------------------------------------------------------------------
-- 8. Rasmlar uchun ochiq papka (admin panel yuklaydi)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('rasmlar', 'rasmlar', true) on conflict (id) do nothing;

drop policy if exists "rasmlar: admin yuklaydi" on storage.objects;
create policy "rasmlar: admin yuklaydi" on storage.objects for insert to authenticated
  with check (bucket_id = 'rasmlar' and public.rolim() = 'admin');
drop policy if exists "rasmlar: admin almashtiradi" on storage.objects;
create policy "rasmlar: admin almashtiradi" on storage.objects for update to authenticated
  using (bucket_id = 'rasmlar' and public.rolim() = 'admin');
drop policy if exists "rasmlar: admin ochiradi" on storage.objects;
create policy "rasmlar: admin ochiradi" on storage.objects for delete to authenticated
  using (bucket_id = 'rasmlar' and public.rolim() = 'admin');
