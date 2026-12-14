create type public.app_role as enum ('admin', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_first_admin()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_admin after insert on auth.users
for each row execute function public.handle_first_admin();

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null default '',
  body text not null default '',
  category text not null default 'bangladesh',
  image_url text not null default '',
  image_caption text not null default '',
  reporter text not null default 'নিজস্ব প্রতিবেদক',
  is_breaking boolean not null default false,
  is_lead boolean not null default false,
  views integer not null default 0,
  youtube_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index articles_category_created_idx on public.articles (category, created_at desc);
create index articles_created_idx on public.articles (created_at desc);
grant select on public.articles to anon, authenticated;
grant insert, update, delete on public.articles to authenticated;
grant all on public.articles to service_role;
alter table public.articles enable row level security;
create policy "Anyone reads articles" on public.articles for select to anon, authenticated using (true);
create policy "Admins insert articles" on public.articles for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update articles" on public.articles for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete articles" on public.articles for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admins read news images" on storage.objects for select to authenticated using (bucket_id = 'news-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins upload news images" on storage.objects for insert to authenticated with check (bucket_id = 'news-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update news images" on storage.objects for update to authenticated using (bucket_id = 'news-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete news images" on storage.objects for delete to authenticated using (bucket_id = 'news-images' and (select public.has_role((select auth.uid()), 'admin')));