alter table public.community_profile add column open_to_replies boolean not null default false;
create table public.pilot_account_tag (
 user_id uuid primary key references auth.users(id) on delete cascade,
 is_test_account boolean not null default false
);
alter table public.pilot_account_tag enable row level security;
revoke all on public.pilot_account_tag from anon;
grant select,insert,update on public.pilot_account_tag to authenticated;
create policy pilot_tag_read on public.pilot_account_tag for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy pilot_tag_insert on public.pilot_account_tag for insert to authenticated with check (user_id = (select auth.uid()) or public.is_admin());
create policy pilot_tag_update on public.pilot_account_tag for update to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
create unique index if not exists discovery_module_one_choice_once on public.discovery_record (created_by_id, md5(body)) where source->>'kind' = 'module_one_carry';
create or replace function public.keep_module_one_choice(p_text text)
returns void language plpgsql security invoker set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if btrim(coalesce(p_text,'')) = '' then return; end if;
  insert into public.discovery_record (created_by_id,title,body,source)
  values (auth.uid(),'Something I want to explore',p_text,jsonb_build_object('kind','module_one_carry','lesson_code','M1-L3','label','Chosen in Module 1'))
  on conflict (created_by_id, md5(body)) where source->>'kind' = 'module_one_carry' do nothing;
end; $$;
revoke execute on function public.keep_module_one_choice(text) from public,anon;
grant execute on function public.keep_module_one_choice(text) to authenticated;
create table public.module_one_kept_choice (
 user_id uuid not null references auth.users(id) on delete cascade,
 choice_hash text not null,
 primary key(user_id,choice_hash)
);
alter table public.module_one_kept_choice enable row level security;
revoke all on public.module_one_kept_choice from anon;
grant select,insert on public.module_one_kept_choice to authenticated;
create policy kept_choice_read on public.module_one_kept_choice for select to authenticated using (user_id=(select auth.uid()));
create policy kept_choice_insert on public.module_one_kept_choice for insert to authenticated with check (user_id=(select auth.uid()));
create or replace function public.keep_module_one_choice(p_text text)
returns void language plpgsql security invoker set search_path=public as $$
declare marked integer;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 if btrim(coalesce(p_text,'')) = '' then return; end if;
 insert into public.module_one_kept_choice(user_id,choice_hash) values(auth.uid(),md5(p_text)) on conflict do nothing;
 get diagnostics marked = row_count;
 if marked = 0 then return; end if;
 insert into public.discovery_record (created_by_id,title,body,source)
 values(auth.uid(),'Something I want to explore',p_text,jsonb_build_object('kind','module_one_carry','lesson_code','M1-L3','label','Chosen in Module 1'))
 on conflict (created_by_id,md5(body)) where source->>'kind'='module_one_carry' do nothing;
end; $$;