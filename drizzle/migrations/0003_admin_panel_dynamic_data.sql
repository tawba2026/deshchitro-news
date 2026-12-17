alter table public.articles add column is_published boolean not null default true;
drop policy "Anyone reads articles" on public.articles;
create policy "Public reads published articles" on public.articles for select to anon using (is_published);
create policy "Signed-in read published, admins read all" on public.articles for select to authenticated
  using (is_published or (select public.has_role((select auth.uid()), 'admin')));
create index articles_views_idx on public.articles (views desc);

create table public.categories (
  slug text primary key,
  name_bn text not null,
  name_en text not null default '',
  sort_order integer not null default 0,
  show_in_menu boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Anyone reads categories" on public.categories for select to anon, authenticated using (true);
create policy "Admins insert categories" on public.categories for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update categories" on public.categories for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete categories" on public.categories for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
insert into public.categories (slug, name_bn, name_en, sort_order) values
  ('bangladesh', 'বাংলাদেশ', 'Bangladesh', 1),
  ('politics', 'রাজনীতি', 'Politics', 2),
  ('international', 'আন্তর্জাতিক', 'International', 3),
  ('sports', 'খেলাধুলা', 'Sports', 4),
  ('entertainment', 'বিনোদন', 'Entertainment', 5),
  ('tech', 'প্রযুক্তি', 'Tech', 6),
  ('opinion', 'মতামত', 'Opinion', 7);

create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  site_name text not null default 'দেশচিত্র',
  site_name_en text not null default 'DeshChitro Multimedia 24',
  tagline text not null default '',
  meta_description text not null default '',
  meta_keywords text not null default '',
  editor_name text not null default '',
  address text not null default '',
  email text not null default '',
  phone text not null default '',
  facebook_url text not null default '',
  youtube_url text not null default '',
  x_url text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Anyone reads site settings" on public.site_settings for select to anon, authenticated using (true);
create policy "Admins update site settings" on public.site_settings for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
insert into public.site_settings (id, tagline, meta_description, meta_keywords, editor_name, address, email, phone, facebook_url, youtube_url, x_url) values
  (1, 'সত্য, নিরপেক্ষ ও দায়িত্বশীল সাংবাদিকতায় বিশ্বাসী একটি বাংলা সংবাদমাধ্যম।',
   'বাংলাদেশ, রাজনীতি, আন্তর্জাতিক, খেলা, বিনোদন ও প্রযুক্তির সর্বশেষ খবর পড়ুন দেশচিত্রে।',
   'বাংলা সংবাদ, দেশচিত্র, DeshChitro, Bangladesh news',
   'নাদিম মাহমুদ', 'বাড়ি ২৭, সড়ক ১১, বনানী, ঢাকা-১২১৩', 'news@deshchitro.com', '+880 2 5501 2345',
   'https://facebook.com', 'https://youtube.com', 'https://x.com');

create table public.ads (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text not null default '',
  link_url text not null default '',
  placement text not null default 'sidebar',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index ads_placement_idx on public.ads (placement, sort_order);
grant select on public.ads to anon, authenticated;
grant insert, update, delete on public.ads to authenticated;
grant all on public.ads to service_role;
alter table public.ads enable row level security;
create policy "Public reads active ads" on public.ads for select to anon using (is_active);
create policy "Signed-in read active ads, admins read all" on public.ads for select to authenticated
  using (is_active or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert ads" on public.ads for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update ads" on public.ads for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete ads" on public.ads for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.daily_views (
  day date primary key,
  views integer not null default 0
);
grant select on public.daily_views to authenticated;
grant all on public.daily_views to service_role;
alter table public.daily_views enable row level security;
create policy "Admins read daily views" on public.daily_views for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.record_view(_article_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  update public.articles set views = views + 1 where id = _article_id and is_published;
  if found then
    insert into public.daily_views (day, views) values ((now() at time zone 'Asia/Dhaka')::date, 1)
    on conflict (day) do update set views = public.daily_views.views + 1;
  end if;
end $$;
revoke execute on function public.record_view(uuid) from public;
grant execute on function public.record_view(uuid) to anon, authenticated, service_role;

create or replace function public.admin_stats(_days integer default 7)
returns jsonb language sql stable security invoker set search_path = public
as $$
  select jsonb_build_object(
    'total', (select count(*) from articles),
    'published', (select count(*) from articles where is_published),
    'drafts', (select count(*) from articles where not is_published),
    'videos', (select count(*) from articles where youtube_url <> '' or facebook_url <> ''),
    'breaking', (select count(*) from articles where is_breaking),
    'views', (select coalesce(sum(views), 0) from articles),
    'today', (select count(*) from articles where (created_at at time zone 'Asia/Dhaka')::date = (now() at time zone 'Asia/Dhaka')::date),
    'by_category', (select coalesce(jsonb_agg(jsonb_build_object('category', t.category, 'count', t.c, 'views', t.v) order by t.c desc), '[]'::jsonb)
                    from (select category, count(*) c, coalesce(sum(views), 0) v from articles group by category) t),
    'daily', (select jsonb_agg(jsonb_build_object(
                'day', to_char(d, 'YYYY-MM-DD'),
                'posts', (select count(*) from articles a where (a.created_at at time zone 'Asia/Dhaka')::date = d::date),
                'views', coalesce((select dv.views from daily_views dv where dv.day = d::date), 0)) order by d)
              from generate_series(
                ((now() at time zone 'Asia/Dhaka')::date - (greatest(least(_days, 90), 1) - 1))::timestamp,
                ((now() at time zone 'Asia/Dhaka')::date)::timestamp,
                interval '1 day') d)
  )
$$;
revoke execute on function public.admin_stats(integer) from public, anon;
grant execute on function public.admin_stats(integer) to authenticated, service_role;