-- =====================================================================
--  ITCH · EVALÚA — Supabase schema (tables, triggers, views, RLS)
--  Created by Kaiser
--
--  Run in Supabase → SQL Editor, in this order:
--    1) supabase/schema.sql       (this file)
--    2) supabase/seed.sql         (majors, subjects, professors)
--    3) supabase/demo_seed.sql    (OPTIONAL demo reviews for development)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Helpers
-- ---------------------------------------------------------------------

-- Closed tag vocabulary (mirrored in lib/constants.ts). Free-form tags are a troll vector.
create or replace function public.allowed_tags()
returns text[] language sql immutable as $$
  select array[
    'Explica claro','Califica justo','Da asesorías','Clases dinámicas','Inspirador',
    'Cubre el temario','Laboratorios prácticos','Usa plataforma digital',
    'Exámenes difíciles','Mucha tarea','Proyectos pesados','Muy estricto',
    'Pasa lista','Llega tarde','Tolerante'
  ]::text[]
$$;

-- Returns a human-readable reason when text looks abusive / spammy, otherwise NULL.
-- Mirrored (best-effort) in lib/validation.ts so users get instant feedback.
create or replace function public.abuse_reason(t text)
returns text language plpgsql immutable as $$
declare
  letters int;
  caps int;
begin
  if t is null or btrim(t) = '' then
    return null;
  end if;
  if t ~* '(https?://|www\.|\.(com|net|org|mx|io|ly)\M|@[a-z0-9_.]{3,})' then
    return 'No se permiten enlaces, correos ni menciones.';
  end if;
  if t ~ '(.)\1{6,}' then
    return 'El texto tiene caracteres repetidos (spam).';
  end if;
  if t ~* '\m(pendej[oa]s?|put[oa]s?|putiza|verga|vergas|chingad[oa]s?|chingar|ching[oa]n|culer[oa]s?|mierda|cabr[oó]n|cabronas?|jot[oa]s?|maric[oó]n|mam[oó]n|mamona|idiotas?|imb[eé]cil(es)?|est[uú]pid[oa]s?|pinche|pinches|hdp|ptm|alv|naco|fuck|shit|bitch|asshole)\M' then
    return 'El comentario contiene lenguaje ofensivo.';
  end if;
  letters := char_length(regexp_replace(t, '[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]', '', 'g'));
  caps    := char_length(regexp_replace(t, '[^A-ZÁÉÍÓÚÜÑ]', '', 'g'));
  if letters >= 20 and caps::numeric / letters > 0.6 then
    return 'Evita escribir todo en mayúsculas.';
  end if;
  return null;
end $$;

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  handle           text not null unique,            -- public pseudonym; emails are NEVER exposed
  is_institutional boolean not null default false,  -- signed up with an @chihuahua.tecnm.mx email
  created_at       timestamptz not null default now()
);

create table if not exists public.majors (
  id         smallserial primary key,
  code       text not null unique,
  name       text not null,
  sort_order int  not null default 0
);

create table if not exists public.subjects (
  id    serial primary key,
  code  text not null unique,
  name  text not null,
  area  text not null            -- academic department, e.g. 'Ciencias Básicas'
);

-- A subject (e.g. Cálculo Diferencial) can belong to many majors, in different semesters.
create table if not exists public.major_subjects (
  major_id   smallint not null references public.majors(id)   on delete cascade,
  subject_id int      not null references public.subjects(id) on delete cascade,
  semester   smallint check (semester between 1 and 12),
  primary key (major_id, subject_id)
);

create table if not exists public.professors (
  id         serial primary key,
  full_name  text not null unique,
  department text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.professor_subjects (
  professor_id int not null references public.professors(id) on delete cascade,
  subject_id   int not null references public.subjects(id)   on delete cascade,
  primary key (professor_id, subject_id)
);

create table if not exists public.reviews (
  id              bigserial primary key,
  user_id         uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  professor_id    int  not null references public.professors(id) on delete cascade,
  subject_id      int  not null references public.subjects(id)   on delete cascade,
  clarity         smallint not null check (clarity     between 1 and 5),
  workload        smallint not null check (workload    between 1 and 5),  -- 5 = heaviest
  vibe            smallint not null check (vibe        between 1 and 5),
  punctuality     smallint not null check (punctuality between 1 and 5),
  would_recommend boolean  not null,
  tags            text[]   not null default '{}'
                  check (cardinality(tags) <= 5 and tags <@ public.allowed_tags()),
  semester_taken  text     not null
                  check (semester_taken ~ '^(Ene-Jun|Ago-Dic|Verano) 20[0-9]{2}$'),
  comment         text     not null
                  check (char_length(btrim(comment)) between 40 and 1200),
  hidden          boolean  not null default false,  -- auto-hidden after 3 reports
  report_count    int      not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- ANTI-TROLL #1: one review per account per professor + subject
  constraint reviews_one_per_user unique (user_id, professor_id, subject_id)
);

create table if not exists public.review_votes (
  review_id  bigint not null references public.reviews(id) on delete cascade,
  user_id    uuid   not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

create table if not exists public.saved_professors (
  user_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  professor_id int  not null references public.professors(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, professor_id)
);

create table if not exists public.review_reports (
  id          bigserial primary key,
  review_id   bigint not null references public.reviews(id) on delete cascade,
  reporter_id uuid   not null default auth.uid() references public.profiles(id) on delete cascade,
  reason      text   not null check (reason in ('offensive','spam','personal_info','fake','other')),
  details     text   check (details is null or char_length(details) <= 300),
  status      text   not null default 'open' check (status in ('open','dismissed','actioned')),
  created_at  timestamptz not null default now(),
  constraint review_reports_once unique (review_id, reporter_id)
);

-- Students propose missing professors / subjects; an admin approves them from the dashboard.
create table if not exists public.proposals (
  id             bigserial primary key,
  user_id        uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind           text not null check (kind in ('professor','subject','both')),
  major_id       smallint references public.majors(id) on delete set null,
  subject_id     int      references public.subjects(id) on delete set null,
  subject_name   text check (subject_name   is null or char_length(btrim(subject_name))   between 4 and 120),
  professor_name text check (professor_name is null or char_length(btrim(professor_name)) between 5 and 120),
  notes          text check (notes is null or char_length(notes) <= 500),
  status         text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at     timestamptz not null default now(),
  check (subject_name is not null or professor_name is not null)
);

-- ---------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------
create index if not exists reviews_professor_idx      on public.reviews (professor_id) where hidden = false;
create index if not exists reviews_prof_subject_idx   on public.reviews (professor_id, subject_id);
create index if not exists reviews_user_created_idx   on public.reviews (user_id, created_at desc);
create index if not exists review_votes_review_idx    on public.review_votes (review_id);
create index if not exists review_reports_review_idx  on public.review_reports (review_id);
create index if not exists review_reports_user_idx    on public.review_reports (reporter_id, created_at desc);
create index if not exists major_subjects_subject_idx on public.major_subjects (subject_id);
create index if not exists prof_subjects_subject_idx  on public.professor_subjects (subject_id);
create index if not exists proposals_user_idx         on public.proposals (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- 3. Triggers
-- ---------------------------------------------------------------------

-- 3a. Auto-create a pseudonymous profile for each new auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  -- Quick sign-up: students only type a name (Supabase anonymous sign-in with
  -- options.data.name). It becomes the public alias "Name #A1B2"; empty, invalid or
  -- offensive names fall back to the automatic EST-XXXXXX alias.
  base   text := btrim(regexp_replace(coalesce(new.raw_user_meta_data->>'name', ''), '\s+', ' ', 'g'));
  auto_h text := 'EST-' || upper(substr(md5(new.id::text), 1, 6));
  h      text;
begin
  -- OPTIONAL: only allow institutional accounts. Uncomment to enforce.
  -- if lower(split_part(new.email, '@', 2)) <> 'chihuahua.tecnm.mx' then
  --   raise exception 'Usa tu correo institucional @chihuahua.tecnm.mx';
  -- end if;
  base := left(btrim(regexp_replace(base, '[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ._-]', '', 'g')), 24);
  if char_length(regexp_replace(base, '[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]', '', 'g')) < 2
     or public.abuse_reason(base) is not null then
    h := auto_h;
  else
    h := base || ' #' || upper(substr(md5(new.id::text), 7, 4));
  end if;
  begin
    insert into public.profiles (id, handle, is_institutional)
    values (new.id, h, coalesce(lower(split_part(new.email, '@', 2)) = 'chihuahua.tecnm.mx', false))
    on conflict (id) do nothing;
  exception when unique_violation then
    insert into public.profiles (id, handle, is_institutional)
    values (new.id, auto_h, false)
    on conflict (id) do nothing;
  end;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3b. Review guard: profanity/spam, server-side cooldowns, daily cap, immutable keys.
--     Runs as the caller (SECURITY INVOKER). Only API roles (anon/authenticated) are throttled;
--     postgres / service_role (dashboard admins, seeds, internal triggers) bypass it.
create or replace function public.reviews_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  reason    text;
  recent    int;
  today     int;
  joined    timestamptz;
  daily_cap int;
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  new.comment := btrim(regexp_replace(regexp_replace(new.comment, '[ \t]+', ' ', 'g'), '\n{3,}', E'\n\n', 'g'));
  reason := public.abuse_reason(new.comment);
  if reason is not null then
    raise exception using errcode = 'P0001', message = reason;
  end if;

  if tg_op = 'INSERT' then
    if new.user_id is distinct from auth.uid() then
      raise exception using errcode = '42501', message = 'Usuario inválido.';
    end if;
    if not exists (select 1 from public.professors p where p.id = new.professor_id and p.is_active) then
      raise exception using errcode = 'P0001', message = 'Ese profesor no está activo.';
    end if;
    -- (professor ↔ subject link is created automatically by reviews_link_subject_trg)
    -- ANTI-TROLL #2: server-side cooldown (60 s between reviews) + daily cap
    select count(*) into recent from public.reviews
      where user_id = new.user_id and created_at > now() - interval '60 seconds';
    if recent > 0 then
      raise exception using errcode = 'P0001', message = 'Espera un minuto antes de publicar otra reseña.';
    end if;
    -- ANTI-BOT: new accounts (no email confirmation; sign-up is protected by CAPTCHA instead)
    --   · must wait 10 min after creating the account before the first review
    --   · max 3 reviews / 24 h during the first 7 days, or while they have an auto-hidden review
    select created_at into joined from public.profiles where id = new.user_id;
    if joined is null or joined > now() - interval '10 minutes' then
      raise exception using errcode = 'P0001',
        message = 'Tu cuenta es nueva: podrás publicar ' ||
                  greatest(1, ceil(extract(epoch from (coalesce(joined, now()) + interval '10 minutes' - now())) / 60))::int ||
                  ' min después de crearla.';
    end if;
    daily_cap := case
      when joined > now() - interval '7 days'
        or exists (select 1 from public.reviews r where r.user_id = new.user_id and r.hidden)
      then 3 else 8 end;
    select count(*) into today from public.reviews
      where user_id = new.user_id and created_at > now() - interval '24 hours';
    if today >= daily_cap then
      raise exception using errcode = 'P0001',
        message = 'Límite diario alcanzado (' || daily_cap || ' reseñas cada 24 h' ||
                  case when daily_cap = 3 then ' para cuentas nuevas' else '' end || ').';
    end if;
    new.hidden       := false;
    new.report_count := 0;
    new.created_at   := now();
    new.updated_at   := now();
  else
    if old.updated_at > now() - interval '30 seconds' then
      raise exception using errcode = 'P0001', message = 'Espera unos segundos antes de volver a editar.';
    end if;
    new.user_id      := old.user_id;
    new.professor_id := old.professor_id;
    new.subject_id   := old.subject_id;
    new.hidden       := old.hidden;
    new.report_count := old.report_count;
    new.created_at   := old.created_at;
    new.updated_at   := now();
  end if;
  return new;
end $$;

drop trigger if exists reviews_guard_trg on public.reviews;
create trigger reviews_guard_trg
  before insert or update on public.reviews
  for each row execute function public.reviews_guard();

-- 3b-bis. Students build the "who teaches what" map: the first review of a professor
--         for a subject links them in professor_subjects (clients can't write that table).
create or replace function public.reviews_link_subject()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.professor_subjects (professor_id, subject_id)
  values (new.professor_id, new.subject_id)
  on conflict do nothing;
  return null;
end $$;

drop trigger if exists reviews_link_subject_trg on public.reviews;
create trigger reviews_link_subject_trg
  after insert on public.reviews
  for each row execute function public.reviews_link_subject();

-- 3c. Reports: no self-reports, daily cap, auto-hide after 3 distinct reports.
create or replace function public.review_reports_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  owner uuid;
  n int;
begin
  select user_id into owner from public.reviews where id = new.review_id;
  if owner is null then
    raise exception using errcode = 'P0001', message = 'Reseña no encontrada.';
  end if;
  if owner = new.reporter_id then
    raise exception using errcode = 'P0001', message = 'No puedes reportar tu propia reseña.';
  end if;
  select count(*) into n from public.review_reports
    where reporter_id = new.reporter_id and created_at > now() - interval '24 hours';
  if n > 15 then
    raise exception using errcode = 'P0001', message = 'Demasiados reportes en 24 h.';
  end if;
  update public.reviews
     set report_count = report_count + 1,
         hidden       = hidden or (report_count + 1 >= 3)
   where id = new.review_id;
  return null;
end $$;

drop trigger if exists review_reports_after_insert_trg on public.review_reports;
create trigger review_reports_after_insert_trg
  after insert on public.review_reports
  for each row execute function public.review_reports_after_insert();

-- 3d. Votes: you can't upvote your own review.
create or replace function public.review_votes_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.reviews where id = new.review_id and user_id = new.user_id) then
    raise exception using errcode = 'P0001', message = 'No puedes votar tu propia reseña.';
  end if;
  return new;
end $$;

drop trigger if exists review_votes_guard_trg on public.review_votes;
create trigger review_votes_guard_trg
  before insert on public.review_votes
  for each row execute function public.review_votes_guard();

-- 3e. Proposals: abuse check + 5 per 24 h.
create or replace function public.proposals_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  reason text;
  n int;
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  reason := coalesce(public.abuse_reason(new.professor_name),
                     public.abuse_reason(new.subject_name),
                     public.abuse_reason(new.notes));
  if reason is not null then
    raise exception using errcode = 'P0001', message = reason;
  end if;
  select count(*) into n from public.proposals
    where user_id = auth.uid() and created_at > now() - interval '24 hours';
  if n >= 5 then
    raise exception using errcode = 'P0001', message = 'Máximo 5 propuestas cada 24 h.';
  end if;
  new.user_id := auth.uid();
  new.status  := 'pending';
  return new;
end $$;

drop trigger if exists proposals_guard_trg on public.proposals;
create trigger proposals_guard_trg
  before insert on public.proposals
  for each row execute function public.proposals_guard();

-- ---------------------------------------------------------------------
-- 4. Live-average views (SECURITY INVOKER → RLS of the caller applies)
-- ---------------------------------------------------------------------

create or replace view public.professor_stats with (security_invoker = on) as
select
  p.id                                                              as professor_id,
  count(r.id)::int                                                  as review_count,
  round(avg((r.clarity + r.vibe + r.punctuality) / 3.0), 2)         as overall,
  round(avg(r.clarity), 2)                                          as clarity,
  round(avg(r.workload), 2)                                         as workload,
  round(avg(r.vibe), 2)                                             as vibe,
  round(avg(r.punctuality), 2)                                      as punctuality,
  round(100.0 * avg(case when r.would_recommend then 1 else 0 end)) as recommend_pct,
  coalesce((
    select array_agg(t.tag order by t.n desc, t.tag)
    from (
      select tag, count(*) as n
      from public.reviews r2, unnest(r2.tags) as tag
      where r2.professor_id = p.id and r2.hidden = false
      group by tag order by n desc, tag limit 4
    ) t
  ), '{}')                                                          as top_tags,
  max(r.created_at)                                                 as last_review_at
from public.professors p
left join public.reviews r on r.professor_id = p.id and r.hidden = false
where p.is_active
group by p.id;

create or replace view public.professor_subject_stats with (security_invoker = on) as
select
  ps.professor_id,
  ps.subject_id,
  count(r.id)::int                                                  as review_count,
  round(avg((r.clarity + r.vibe + r.punctuality) / 3.0), 2)         as overall,
  round(avg(r.clarity), 2)                                          as clarity,
  round(avg(r.workload), 2)                                         as workload,
  round(avg(r.vibe), 2)                                             as vibe,
  round(avg(r.punctuality), 2)                                      as punctuality,
  round(100.0 * avg(case when r.would_recommend then 1 else 0 end)) as recommend_pct,
  coalesce((
    select array_agg(t.tag order by t.n desc, t.tag)
    from (
      select tag, count(*) as n
      from public.reviews r2, unnest(r2.tags) as tag
      where r2.professor_id = ps.professor_id and r2.subject_id = ps.subject_id and r2.hidden = false
      group by tag order by n desc, tag limit 4
    ) t
  ), '{}')                                                          as top_tags,
  max(r.created_at)                                                 as last_review_at
from public.professor_subjects ps
left join public.reviews r
  on r.professor_id = ps.professor_id and r.subject_id = ps.subject_id and r.hidden = false
group by ps.professor_id, ps.subject_id;

-- Public review feed: pseudonymous handle only — never user_id or email.
create or replace view public.review_feed with (security_invoker = on) as
select
  r.id,
  r.professor_id,
  r.subject_id,
  s.name               as subject_name,
  s.code               as subject_code,
  r.clarity, r.workload, r.vibe, r.punctuality,
  r.would_recommend,
  r.tags,
  r.semester_taken,
  r.comment,
  r.hidden,
  r.created_at,
  r.updated_at,
  pr.handle            as author_handle,
  pr.is_institutional  as author_institutional,
  (r.user_id = auth.uid()) as is_mine,
  (select count(*) from public.review_votes v where v.review_id = r.id)::int as helpful_count,
  exists (select 1 from public.review_votes v where v.review_id = r.id and v.user_id = auth.uid()) as voted_by_me
from public.reviews r
join public.subjects s  on s.id  = r.subject_id
join public.profiles pr on pr.id = r.user_id;

-- ---------------------------------------------------------------------
-- 5. Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.majors             enable row level security;
alter table public.subjects           enable row level security;
alter table public.major_subjects     enable row level security;
alter table public.professors         enable row level security;
alter table public.professor_subjects enable row level security;
alter table public.reviews            enable row level security;
alter table public.review_votes       enable row level security;
alter table public.saved_professors   enable row level security;
alter table public.review_reports     enable row level security;
alter table public.proposals          enable row level security;

-- Public catalog (read-only for clients; edit from the dashboard)
drop policy if exists "read profiles"           on public.profiles;
drop policy if exists "read majors"             on public.majors;
drop policy if exists "read subjects"           on public.subjects;
drop policy if exists "read major_subjects"     on public.major_subjects;
drop policy if exists "read professors"         on public.professors;
drop policy if exists "read professor_subjects" on public.professor_subjects;
create policy "read profiles"           on public.profiles           for select using (true);
create policy "read majors"             on public.majors             for select using (true);
create policy "read subjects"           on public.subjects           for select using (true);
create policy "read major_subjects"     on public.major_subjects     for select using (true);
create policy "read professors"         on public.professors         for select using (true);
create policy "read professor_subjects" on public.professor_subjects for select using (true);

-- Reviews
drop policy if exists "read visible reviews" on public.reviews;
drop policy if exists "insert own review"    on public.reviews;
drop policy if exists "update own review"    on public.reviews;
drop policy if exists "delete own review"    on public.reviews;
create policy "read visible reviews" on public.reviews for select
  using (hidden = false or user_id = auth.uid());
create policy "insert own review" on public.reviews for insert to authenticated
  with check (user_id = auth.uid());
create policy "update own review" on public.reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own review" on public.reviews for delete to authenticated
  using (user_id = auth.uid());

-- Votes
drop policy if exists "read votes"       on public.review_votes;
drop policy if exists "insert own vote"  on public.review_votes;
drop policy if exists "delete own vote"  on public.review_votes;
create policy "read votes"      on public.review_votes for select using (true);
create policy "insert own vote" on public.review_votes for insert to authenticated with check (user_id = auth.uid());
create policy "delete own vote" on public.review_votes for delete to authenticated using (user_id = auth.uid());

-- Saved professors (private)
drop policy if exists "own saved" on public.saved_professors;
create policy "own saved" on public.saved_professors for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Reports (write-only for users; they can see their own)
drop policy if exists "insert own report" on public.review_reports;
drop policy if exists "read own reports"  on public.review_reports;
create policy "insert own report" on public.review_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "read own reports"  on public.review_reports for select to authenticated using (reporter_id = auth.uid());

-- Proposals
drop policy if exists "insert own proposal" on public.proposals;
drop policy if exists "read own proposals"  on public.proposals;
create policy "insert own proposal" on public.proposals for insert to authenticated with check (user_id = auth.uid());
create policy "read own proposals"  on public.proposals for select to authenticated using (user_id = auth.uid());

-- Explicit table privileges (newer Supabase projects don't auto-grant to anon/authenticated).
-- RLS policies above still decide WHICH rows each role can touch.
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.majors, public.subjects, public.major_subjects,
  public.professors, public.professor_subjects, public.reviews, public.review_votes to anon, authenticated;
grant delete on public.reviews to authenticated;
grant insert, delete on public.review_votes to authenticated;
grant select, insert, delete on public.saved_professors to authenticated;
grant select, insert on public.review_reports to authenticated;
grant select, insert on public.proposals to authenticated;
grant usage, select on sequence public.reviews_id_seq, public.review_reports_id_seq, public.proposals_id_seq to authenticated;
grant execute on function public.allowed_tags(), public.abuse_reason(text) to anon, authenticated;

-- Column-level privileges: clients can never set hidden/report_count/timestamps or move a review.
revoke insert, update on public.reviews from anon, authenticated;
grant insert (user_id, professor_id, subject_id, clarity, workload, vibe, punctuality,
              would_recommend, tags, semester_taken, comment) on public.reviews to authenticated;
grant update (clarity, workload, vibe, punctuality, would_recommend, tags, semester_taken, comment)
  on public.reviews to authenticated;

revoke insert, update, delete on public.profiles, public.majors, public.subjects, public.major_subjects,
  public.professors, public.professor_subjects from anon, authenticated;
revoke update on public.review_reports, public.proposals, public.review_votes from anon, authenticated;

grant select on public.professor_stats, public.professor_subject_stats, public.review_feed to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Hardening (Supabase security advisor)
-- ---------------------------------------------------------------------
alter function public.allowed_tags() set search_path = '';
alter function public.abuse_reason(text) set search_path = '';
-- Trigger-only SECURITY DEFINER functions must not be callable through /rest/v1/rpc
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.review_reports_after_insert() from public, anon, authenticated;
revoke execute on function public.review_votes_guard() from public, anon, authenticated;
revoke execute on function public.reviews_link_subject() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 7. Professor photos (student submissions → moderator approval)
--    Approve: Table Editor → professor_photos → set status = 'approved'.
-- ---------------------------------------------------------------------
alter table public.professors add column if not exists photo_path text;

create table if not exists public.professor_photos (
  id           bigserial primary key,
  professor_id int  not null references public.professors(id) on delete cascade,
  user_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  path         text not null unique,
  status       text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at   timestamptz not null default now()
);
create index if not exists professor_photos_status_idx on public.professor_photos (status, created_at desc);
create index if not exists professor_photos_user_idx on public.professor_photos (user_id, created_at desc);

alter table public.professor_photos enable row level security;
drop policy if exists "insert own photo submission" on public.professor_photos;
drop policy if exists "read own photo submissions" on public.professor_photos;
create policy "insert own photo submission" on public.professor_photos for insert to authenticated
  with check (user_id = auth.uid() and path like 'submissions/' || auth.uid()::text || '/%');
create policy "read own photo submissions" on public.professor_photos for select to authenticated
  using (user_id = auth.uid());
grant select, insert on public.professor_photos to authenticated;
grant usage, select on sequence public.professor_photos_id_seq to authenticated;

create or replace function public.professor_photos_guard()
returns trigger language plpgsql set search_path = public as $$
declare n int;
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  select count(*) into n from public.professor_photos
    where user_id = auth.uid() and created_at > now() - interval '24 hours';
  if n >= 3 then
    raise exception using errcode = 'P0001', message = 'Máximo 3 fotos cada 24 h.';
  end if;
  new.user_id := auth.uid();
  new.status := 'pending';
  new.created_at := now();
  return new;
end $$;
drop trigger if exists professor_photos_guard_trg on public.professor_photos;
create trigger professor_photos_guard_trg before insert on public.professor_photos
  for each row execute function public.professor_photos_guard();

create or replace function public.professor_photos_on_approve()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    update public.professors set photo_path = new.path where id = new.professor_id;
  elsif old.status = 'approved' and new.status <> 'approved' then
    update public.professors set photo_path = null where id = new.professor_id and photo_path = old.path;
  end if;
  return null;
end $$;
drop trigger if exists professor_photos_on_approve_trg on public.professor_photos;
create trigger professor_photos_on_approve_trg after update of status on public.professor_photos
  for each row execute function public.professor_photos_on_approve();
revoke execute on function public.professor_photos_on_approve() from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('professor-photos', 'professor-photos', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "students upload own photo submissions" on storage.objects;
create policy "students upload own photo submissions" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'professor-photos'
    and (storage.foldername(name))[1] = 'submissions'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
