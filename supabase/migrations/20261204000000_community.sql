-- SproutCards: shared decks (2026-12-04). A public catalog of decks that users publish, with likes,
-- search and pages. Run once in the Supabase project: SQL Editor -> paste this file -> Run.
--
-- Tables
--   profiles      the public name of a user (the author shown on shared decks)
--   shared_decks  a published copy of a user's deck (its cards as JSON), one per deck of the author
--   deck_likes    one like per user and deck
-- Access (row level security)
--   everyone can read the catalog and the authors' names; only the author changes or removes a deck;
--   a like is given and taken back only by its user; the like counter is kept by a trigger and no
--   one can write it directly (column privileges).
-- Indexes
--   full text search (GIN) over the name, description and the words of the cards; one index per sort
--   order for keyset pages ("popular": likes, id; "new": created_at, id); the language filter.

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  updated_at timestamptz not null default now()
);

-- ---------- shared decks ----------
create table if not exists public.shared_decks (
  id uuid primary key default gen_random_uuid(),
  -- the author; deleting the account (auth.users -> profiles) removes their shared decks
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- the deck's id on the author's devices: publishing the same deck again updates this row
  source_deck_id text not null check (char_length(source_deck_id) between 1 and 200),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  learning_lang text not null check (char_length(learning_lang) between 2 and 20),
  translation_lang text not null check (char_length(translation_lang) between 2 and 20),
  card_count integer not null check (card_count between 1 and 2000),
  -- [{ term, translations, examples?, notes?, reviewed }]
  cards jsonb not null check (jsonb_typeof(cards) = 'array' and pg_column_size(cards) < 1048576),
  likes_count integer not null default 0 check (likes_count >= 0),
  -- what the search looks in: the name, the description and every term of the cards
  search tsvector generated always as (
    to_tsvector(
      'simple',
      name || ' ' || description || ' ' || coalesce(jsonb_path_query_array(cards, '$[*].term')::text, '')
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, source_deck_id)
);

create index if not exists shared_decks_search on public.shared_decks using gin (search);
create index if not exists shared_decks_popular on public.shared_decks (likes_count desc, id desc);
create index if not exists shared_decks_new on public.shared_decks (created_at desc, id desc);
create index if not exists shared_decks_lang on public.shared_decks (learning_lang, translation_lang);

-- ---------- likes ----------
create table if not exists public.deck_likes (
  deck_id uuid not null references public.shared_decks (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (deck_id, user_id)
);

create index if not exists deck_likes_user on public.deck_likes (user_id);

-- ---------- triggers ----------
-- the like counter follows the likes (runs as the table owner: a liker cannot write other decks)
create or replace function public.deck_likes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.shared_decks set likes_count = likes_count + 1 where id = new.deck_id;
    return new;
  end if;
  update public.shared_decks set likes_count = greatest(likes_count - 1, 0) where id = old.deck_id;
  return old;
end;
$$;

drop trigger if exists deck_likes_count on public.deck_likes;
create trigger deck_likes_count
  after insert or delete on public.deck_likes
  for each row execute function public.deck_likes_count();

-- a new version of a deck (not a new like) moves its "updated" time
create or replace function public.shared_decks_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists shared_decks_touch on public.shared_decks;
create trigger shared_decks_touch
  before update on public.shared_decks
  for each row
  when (old.likes_count = new.likes_count)
  execute function public.shared_decks_touch();

-- at most 50 shared decks per author (a simple guard against flooding the catalog)
create or replace function public.shared_decks_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.shared_decks where owner_id = new.owner_id) >= 50 then
    raise exception 'too many shared decks' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists shared_decks_limit on public.shared_decks;
create trigger shared_decks_limit
  before insert on public.shared_decks
  for each row execute function public.shared_decks_limit();

-- ---------- access ----------
alter table public.profiles enable row level security;
alter table public.shared_decks enable row level security;
alter table public.deck_likes enable row level security;

revoke all on public.profiles, public.shared_decks, public.deck_likes from anon, authenticated;

-- reading the catalog and the authors' names: everyone
grant select on public.profiles, public.shared_decks to anon, authenticated;
-- writing: only these columns (never likes_count, owner_id or the times). An upsert writes every column
-- it sends, the key columns included, so they are listed too (row level security keeps them the user's).
grant insert (id, display_name), update (id, display_name) on public.profiles to authenticated;
grant
  insert (source_deck_id, name, description, learning_lang, translation_lang, card_count, cards),
  update (source_deck_id, name, description, learning_lang, translation_lang, card_count, cards),
  delete
  on public.shared_decks to authenticated;
grant select, insert (deck_id), delete on public.deck_likes to authenticated;

drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "profiles: add own" on public.profiles;
create policy "profiles: add own" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "profiles: change own" on public.profiles;
create policy "profiles: change own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "shared: read" on public.shared_decks;
create policy "shared: read" on public.shared_decks for select to anon, authenticated using (true);
drop policy if exists "shared: publish own" on public.shared_decks;
create policy "shared: publish own" on public.shared_decks
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "shared: change own" on public.shared_decks;
create policy "shared: change own" on public.shared_decks
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "shared: remove own" on public.shared_decks;
create policy "shared: remove own" on public.shared_decks
  for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "likes: read own" on public.deck_likes;
create policy "likes: read own" on public.deck_likes
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "likes: give own" on public.deck_likes;
create policy "likes: give own" on public.deck_likes
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "likes: take back own" on public.deck_likes;
create policy "likes: take back own" on public.deck_likes
  for delete to authenticated using (user_id = (select auth.uid()));
