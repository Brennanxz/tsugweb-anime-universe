
create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '',
  avatar_url text,
  banner_url text,
  bio text not null default '',
  otaku_tags text[] not null default '{}',
  tsug_verified boolean not null default false,
  verification_badge text,
  created_at timestamptz not null default now()
);
grant select on public.profiles to anon, authenticated;
grant update (handle, display_name, avatar_url, banner_url, bio, otaku_tags) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles are public" on public.profiles for select to anon, authenticated using (true);
create policy "Users edit only their own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.my_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.profiles where user_id = auth.uid()
$$;
revoke execute on function public.my_profile_id() from public, anon;
grant execute on function public.my_profile_id() to authenticated, service_role;

create table public.admin_claims (
  email text primary key,
  handle text not null
);
grant all on public.admin_claims to service_role;
alter table public.admin_claims enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  claim record;
  base text;
  candidate text;
  n int := 0;
begin
  select * into claim from public.admin_claims where lower(email) = lower(new.email);
  if found then
    update public.profiles set user_id = new.id where handle = claim.handle and user_id is null;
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
  insert into public.profiles (user_id, handle, display_name, avatar_url)
  values (new.id, candidate,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''), new.raw_user_meta_data->>'full_name', candidate),
    new.raw_user_meta_data->>'avatar_url');
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null default '' check (length(content) <= 1000),
  category text not null check (category in ('anime','manga','fanarts','cosplay','vtubers','figuras','gaming')),
  media_url text,
  media_type text check (media_type in ('image','video')),
  created_at timestamptz not null default now()
);
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_created_idx on public.posts (created_at desc);
grant select on public.posts to anon, authenticated;
grant delete on public.posts to authenticated;
grant all on public.posts to service_role;
alter table public.posts enable row level security;
create policy "Posts are public" on public.posts for select to anon, authenticated using (true);
create policy "Authors or admins delete posts" on public.posts for delete to authenticated
  using (author_id = (select public.my_profile_id()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);
create index likes_profile_idx on public.likes (profile_id);
create table public.reposts (like public.likes including all);
alter table public.reposts add foreign key (post_id) references public.posts(id) on delete cascade;
alter table public.reposts add foreign key (profile_id) references public.profiles(id) on delete cascade;
create index reposts_profile_idx on public.reposts (profile_id);
create table public.bookmarks (like public.likes including all);
alter table public.bookmarks add foreign key (post_id) references public.posts(id) on delete cascade;
alter table public.bookmarks add foreign key (profile_id) references public.profiles(id) on delete cascade;
create index bookmarks_profile_idx on public.bookmarks (profile_id, created_at desc);

grant select on public.likes, public.reposts to anon, authenticated;
grant select, insert, delete on public.likes, public.reposts, public.bookmarks to authenticated;
grant all on public.likes, public.reposts, public.bookmarks to service_role;
alter table public.likes enable row level security;
alter table public.reposts enable row level security;
alter table public.bookmarks enable row level security;
create policy "Likes public" on public.likes for select to anon, authenticated using (true);
create policy "Like as self" on public.likes for insert to authenticated with check (profile_id = (select public.my_profile_id()));
create policy "Unlike as self" on public.likes for delete to authenticated using (profile_id = (select public.my_profile_id()));
create policy "Reposts public" on public.reposts for select to anon, authenticated using (true);
create policy "Repost as self" on public.reposts for insert to authenticated with check (profile_id = (select public.my_profile_id()));
create policy "Unrepost as self" on public.reposts for delete to authenticated using (profile_id = (select public.my_profile_id()));
create policy "Own bookmarks" on public.bookmarks for select to authenticated using (profile_id = (select public.my_profile_id()));
create policy "Bookmark as self" on public.bookmarks for insert to authenticated with check (profile_id = (select public.my_profile_id()));
create policy "Unbookmark as self" on public.bookmarks for delete to authenticated using (profile_id = (select public.my_profile_id()));

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);
create index comments_author_idx on public.comments (author_id);
grant select on public.comments to anon, authenticated;
grant insert, delete on public.comments to authenticated;
grant all on public.comments to service_role;
alter table public.comments enable row level security;
create policy "Comments public" on public.comments for select to anon, authenticated using (true);
create policy "Comment as self" on public.comments for insert to authenticated with check (author_id = (select public.my_profile_id()));
create policy "Delete own comment or admin" on public.comments for delete to authenticated
  using (author_id = (select public.my_profile_id()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follows_following_idx on public.follows (following_id);
grant select on public.follows to anon, authenticated;
grant insert, delete on public.follows to authenticated;
grant all on public.follows to service_role;
alter table public.follows enable row level security;
create policy "Follows public" on public.follows for select to anon, authenticated using (true);
create policy "Follow as self" on public.follows for insert to authenticated with check (follower_id = (select public.my_profile_id()));
create policy "Unfollow as self" on public.follows for delete to authenticated using (follower_id = (select public.my_profile_id()));

insert into public.profiles (id, handle, display_name, avatar_url, banner_url, bio, otaku_tags, tsug_verified, verification_badge) values
 ('10000000-0000-0000-0000-000000000001','tsugweb','TsuGWeb','/__l5e/assets-v1/8219adce-2229-48de-b983-729008688556/tsug-logo.jpg','/__l5e/assets-v1/80623a24-0188-4b19-aa02-250ebf998812/tsug-cover.jpg','Cuenta oficial de TsuGWeb — Anime Culture Network. Tu universo anime ✨⛩️','{Anime,Manga,FanArts,Cosplay,VTubers}',true,'staff'),
 ('10000000-0000-0000-0000-000000000002','brennanxz','Brennanxz','/__l5e/assets-v1/affe137f-818a-46dc-93f1-a32417e063b2/avatar-brennan.jpg','/__l5e/assets-v1/80623a24-0188-4b19-aa02-250ebf998812/tsug-cover.jpg','Fundador de TsuGWeb. Otaku de corazón, fan del shonen y del cyberpunk 🎌','{Shonen,Cyberpunk,Gaming,Figuras}',true,'staff');

insert into public.posts (author_id, content, category, media_url, media_type, created_at) values
 ('10000000-0000-0000-0000-000000000001','¡Bienvenidos a TsuGWeb! ⛩️ La red social hecha por y para otakus. Comparte tu anime favorito, fanarts, cosplays y clips. #TsuGWeb #Anime','anime','/__l5e/assets-v1/80623a24-0188-4b19-aa02-250ebf998812/tsug-cover.jpg','image', now() - interval '5 hours'),
 ('10000000-0000-0000-0000-000000000002','Fanart de samurái cyberpunk bajo la lluvia neón 🗡️💜 ¿Qué anime les recuerda? #FanArt #Cyberpunk','fanarts','/__l5e/assets-v1/adca8967-70cb-4a20-aab0-804e1fef143e/seed-fanart.jpg','image', now() - interval '4 hours'),
 ('10000000-0000-0000-0000-000000000001','Cosplay destacado de la semana en la convención 💙 Etiqueta tus cosplays con #Cosplay para aparecer aquí.','cosplay','/__l5e/assets-v1/2e9af8d2-8db6-4eba-8f38-d2fbda21e726/seed-cosplay.jpg','image', now() - interval '3 hours'),
 ('10000000-0000-0000-0000-000000000002','Ese panel de manga cuando el protagonista por fin libera su poder 🔥 #Manga #Shonen','manga','/__l5e/assets-v1/1ad4f7b7-c6e1-4947-91b0-00f3d859e5e2/seed-manga.jpg','image', now() - interval '2 hours'),
 ('10000000-0000-0000-0000-000000000001','Nueva sección de VTubers 🦊🎧 ¿Quién es tu VTuber favorita? #VTubers','vtubers','/__l5e/assets-v1/cee388e1-aba6-4311-9b34-42b82ee617f7/seed-vtuber.jpg','image', now() - interval '1 hour');
