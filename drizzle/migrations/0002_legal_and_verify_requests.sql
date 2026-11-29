
alter table public.profiles add column accepted_legal_at timestamptz;

create or replace function public.accept_legal()
returns void language sql security definer set search_path = public as $$
  update public.profiles set accepted_legal_at = coalesce(accepted_legal_at, now()) where user_id = auth.uid();
$$;
revoke execute on function public.accept_legal() from public, anon;
grant execute on function public.accept_legal() to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  claim record;
  base text;
  candidate text;
  n int := 0;
  legal timestamptz := case when (new.raw_user_meta_data->>'accepted_legal') = 'true' then now() else null end;
begin
  select * into claim from public.admin_claims where lower(email) = lower(new.email);
  if found then
    update public.profiles set user_id = new.id, accepted_legal_at = coalesce(accepted_legal_at, legal) where handle = claim.handle and user_id is null;
    if found then
      insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
      return new;
    end if;
  end if;
  base := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'handle', split_part(new.email, '@', 1)), '[^a-zA-Z0-9_]', '', 'g'));
  if length(base) < 3 then base := base || 'otaku'; end if;
  base := left(base, 15);
  candidate := base;
  while exists (select 1 from public.profiles where handle = candidate) or candidate in ('tsugweb','brennanxz','admin') loop
    n := n + 1;
    candidate := base || n::text;
  end loop;
  insert into public.profiles (user_id, handle, display_name, avatar_url, accepted_legal_at)
  values (new.id, candidate,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''), new.raw_user_meta_data->>'full_name', candidate),
    new.raw_user_meta_data->>'avatar_url', legal);
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  return new;
end;
$$;

create table public.verify_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  stage_name text not null check (length(stage_name) between 1 and 80),
  platform text not null check (length(platform) between 1 and 80),
  proof text not null check (length(proof) between 1 and 1500),
  will_promote boolean not null,
  promotion_details text not null default '' check (length(promotion_details) <= 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index verify_requests_profile_idx on public.verify_requests (profile_id);
create index verify_requests_created_idx on public.verify_requests (will_promote, created_at desc);
grant select, insert, update on public.verify_requests to authenticated;
grant all on public.verify_requests to service_role;
alter table public.verify_requests enable row level security;
create policy "Own or admin read requests" on public.verify_requests for select to authenticated
  using (profile_id = (select public.my_profile_id()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Submit own request" on public.verify_requests for insert to authenticated
  with check (profile_id = (select public.my_profile_id()) and status = 'pending');
create policy "Admins update requests" on public.verify_requests for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
