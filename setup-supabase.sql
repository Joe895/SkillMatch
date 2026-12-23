-- Run once in a NEW dedicated Supabase Free project, SQL Editor.
-- Idempotent. Never resets a previously initialized checkpoint.
begin;
create table if not exists public.skillmatch_checkpoint (
  id integer primary key check (id = 1),
  revision text not null,
  path text,
  previous_path text,
  check (path is null or path ~ '^snapshots/[a-f0-9-]{36}\.smc$'),
  check (previous_path is null or previous_path ~ '^snapshots/[a-f0-9-]{36}\.smc$')
);
alter table public.skillmatch_checkpoint enable row level security;
revoke all on table public.skillmatch_checkpoint from public, anon, authenticated;
grant select, update on table public.skillmatch_checkpoint to service_role;
insert into public.skillmatch_checkpoint (id, revision, path, previous_path)
values (1, 'initial', null, null) on conflict (id) do nothing;
commit;
-- Create the bucket named skillmatch-checkpoints using the Storage dashboard.
-- It MUST be private, with application/octet-stream allowed and a 32 MB or higher limit.
-- Do not add public access policies. Only the server secret key is used.
