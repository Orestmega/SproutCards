-- SproutCards: accounts and sync between devices (2026-12-03).
-- Run once in the Supabase project: SQL Editor -> paste this file -> Run (see docs/SUPABASE_SETUP.md).
--
-- One table holds every synced record of every user as JSON: decks, cards, progress, answers, settings.
-- The app keeps working offline with its own database on the device; this table is the meeting point
-- of a user's devices. The rules of merging are in src/core/sync.ts; the server keeps two of them:
--   * the newer change wins (an older write is silently ignored, see the trigger below);
--   * every accepted write gets the next number (`seq`), so a device asks only for what is new.
-- Nobody can see or change another user's records: row level security, owner only.

create sequence if not exists public.sync_seq;

create table if not exists public.sync_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('deck', 'card', 'progress', 'log', 'settings')),
  id text not null check (char_length(id) between 1 and 200),
  -- the record itself; null for a deletion
  data jsonb,
  -- when the record changed on the device (ms since 1970); the newer change wins
  updated_at bigint not null,
  deleted boolean not null default false,
  -- order of arrival on the server: "give me everything after N"
  seq bigint not null default nextval('public.sync_seq'),
  primary key (user_id, kind, id),
  constraint sync_records_deletion check (deleted = (data is null)),
  -- one record is small (a card, an answer); this stops a broken client from storing megabytes
  constraint sync_records_size check (data is null or pg_column_size(data) < 65536)
);

comment on table public.sync_records is
  'SproutCards: every synced record of a user (deck, card, progress, log, settings) as JSON.';

-- "everything of this user after seq N", in order: the only query of a pull
create index if not exists sync_records_user_seq on public.sync_records (user_id, seq);

-- The newer change wins, decided on the server too: an update with an older or equal time is skipped
-- (the row stays as it is), and every accepted write gets a new seq so other devices see it.
create or replace function public.sync_records_keep_newer()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at <= old.updated_at then
      return null; -- older change: keep the stored one
    end if;
    if new.user_id <> old.user_id then
      raise exception 'a record cannot change its owner';
    end if;
  end if;
  new.seq := nextval('public.sync_seq');
  return new;
end;
$$;

drop trigger if exists sync_records_keep_newer on public.sync_records;
create trigger sync_records_keep_newer
  before insert or update on public.sync_records
  for each row execute function public.sync_records_keep_newer();

-- Owner only. Signed-out visitors get nothing at all.
alter table public.sync_records enable row level security;

-- exactly these rights, whatever the project grants new tables by default (delete and truncate stay
-- off: a deletion is a row, and truncate would not even ask row level security)
revoke all on public.sync_records from anon, authenticated;
grant select, insert, update on public.sync_records to authenticated;
-- the numbering of writes runs as the signed-in user (default value and trigger), so it needs the
-- sequence; granted explicitly, since new objects get no automatic API grants in this project
grant usage on sequence public.sync_seq to authenticated;

drop policy if exists "sync: read own" on public.sync_records;
create policy "sync: read own" on public.sync_records
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "sync: add own" on public.sync_records;
create policy "sync: add own" on public.sync_records
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "sync: change own" on public.sync_records;
create policy "sync: change own" on public.sync_records
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
-- no delete policy: a deletion is a row too (deleted = true), so it reaches the other devices

-- "Delete my account": removes the user and, through the cascade, every record of theirs.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
