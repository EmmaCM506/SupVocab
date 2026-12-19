-- Esquema MVP (PostgreSQL / Supabase).
-- En Postgres puro, reemplace auth.users y auth.uid() por su propia tabla/funcion de usuarios.

-- ========== Catalogo (publico, de solo lectura) ==========
create table units (
  code        text primary key,                          -- 'e1-a1-01' (es lo que va en el QR)
  edition     smallint not null,
  level       text not null check (level in ('A1','A2','B1','B2')),
  theme       text not null,
  title       text,
  created_at  timestamptz not null default now()
);

create table words (
  id          bigint generated always as identity primary key,
  unit_code   text not null references units(code) on delete cascade,
  term        text not null,                             -- palabra en el idioma meta
  translation text not null,
  example     text,
  position    smallint not null,                         -- orden de aparicion en la lista
  unique (unit_code, term)                               -- permite upsert desde el seed sin cambiar ids
);

-- ========== Progreso del usuario ==========
-- Palabras que la persona marco como aprendidas. La PK compuesta hace idempotente el reescaneo.
create table user_words (
  user_id  uuid   not null references auth.users(id) on delete cascade,
  word_id  bigint not null references words(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, word_id)
  -- futuro (repeticion espaciada): next_review_at, ease, interval_days, etc.
);

-- Sopas confirmadas por el usuario (para "primeras 3 sopas completadas").
create table user_units (
  user_id      uuid not null references auth.users(id) on delete cascade,
  unit_code    text not null references units(code) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, unit_code)
);

create index on words (unit_code);
create index on user_words (word_id);

-- ========== Logros (definicion en datos, calculo en vista) ==========
create table achievements (
  code      text primary key,
  title     text not null,
  metric    text not null check (metric in ('units','words')),
  threshold int  not null
);

insert into achievements (code, title, metric, threshold) values
  ('first_unit',  'Primera sopa completada', 'units', 1),
  ('three_units', '3 sopas completadas',     'units', 3),
  ('words_50',    '50 palabras anadidas',    'words', 50),
  ('words_100',   '100 palabras anadidas',   'words', 100)
on conflict (code) do nothing;

create view my_stats with (security_invoker = true) as
select
  (select count(*) from user_units where user_id = auth.uid()) as units_completed,
  (select count(*) from user_words where user_id = auth.uid()) as words_added;

create view my_achievements with (security_invoker = true) as
select a.code, a.title, a.metric, a.threshold,
       (case a.metric when 'units' then s.units_completed else s.words_added end) >= a.threshold as unlocked
from achievements a cross join my_stats s;

-- ========== Guardado atomico desde la app ==========
-- La app llama: supabase.rpc('confirm_unit', { p_unit: 'e1-a1-01', p_word_ids: [1,2,3] })
create or replace function confirm_unit(p_unit text, p_word_ids bigint[])
returns void
language plpgsql
security invoker
as $$
begin
  insert into user_units (user_id, unit_code)
  values (auth.uid(), p_unit)
  on conflict do nothing;

  insert into user_words (user_id, word_id)
  select auth.uid(), w.id
  from words w
  where w.unit_code = p_unit and w.id = any(p_word_ids)
  on conflict do nothing;
end;
$$;

-- ========== Seguridad (Row Level Security) ==========
alter table units        enable row level security;
alter table words        enable row level security;
alter table achievements enable row level security;
alter table user_words   enable row level security;
alter table user_units   enable row level security;

create policy "units_public_read"        on units        for select using (true);
create policy "words_public_read"        on words        for select using (true);
create policy "achievements_public_read" on achievements for select using (true);

create policy "user_words_own" on user_words for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "user_units_own" on user_units for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
