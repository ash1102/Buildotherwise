create table if not exists public.community_profile (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  display_name text not null default '' check (char_length(display_name) <= 100),
  introduction text not null default '' check (char_length(introduction) <= 1000),
  interests text not null default '' check (char_length(interests) <= 1000),
  looking_for text not null default '' check (char_length(looking_for) <= 1000),
  can_offer text not null default '' check (char_length(can_offer) <= 1000),
  published boolean not null default false,
  updated_date timestamptz not null default now(),
  check (not published or char_length(btrim(display_name)) > 0)
);
alter table public.community_profile enable row level security;
revoke all on public.community_profile from anon;
grant select,insert,update,delete on public.community_profile to authenticated;
create policy community_profile_read on public.community_profile for select to authenticated using (user_id = (select auth.uid()) or published);
create policy community_profile_insert on public.community_profile for insert to authenticated with check (user_id = (select auth.uid()));
create policy community_profile_update on public.community_profile for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy community_profile_delete on public.community_profile for delete to authenticated using (user_id = (select auth.uid()));
create trigger community_profile_touch before update on public.community_profile for each row execute function public.touch_updated_date();