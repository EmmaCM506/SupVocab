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

-- opened_at: la persona abrio el enlace (desbloquea la siguiente sopa).
-- completed_at: confirmo sus palabras (cuenta para "primeras 3 sopas completadas").
create table user_units (
  user_id      uuid not null references auth.users(id) on delete cascade,
  unit_code    text not null references units(code) on delete cascade,
  opened_at    timestamptz not null default now(),
  completed_at timestamptz,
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
  (select count(*) from user_units where user_id = auth.uid() and completed_at is not null) as units_completed,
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
  insert into user_units (user_id, unit_code, completed_at)
  values (auth.uid(), p_unit, now())
  on conflict (user_id, unit_code)
  do update set completed_at = coalesce(user_units.completed_at, now());

  -- la BD refleja la ultima confirmacion: quita lo que se desmarco...
  delete from user_words uw
  using words w
  where uw.word_id = w.id and uw.user_id = auth.uid()
    and w.unit_code = p_unit and not (w.id = any(p_word_ids));

  -- ...y agrega lo marcado (reescanear no duplica)
  insert into user_words (user_id, word_id)
  select auth.uid(), w.id from words w
  where w.unit_code = p_unit and w.id = any(p_word_ids)
  on conflict do nothing;
end;
$$;

-- Registra que la persona abrio la sopa (desbloquea la siguiente).
create or replace function open_unit(p_unit text)
returns void
language sql
security invoker
as $$
  insert into user_units (user_id, unit_code) values (auth.uid(), p_unit)
  on conflict do nothing;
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
