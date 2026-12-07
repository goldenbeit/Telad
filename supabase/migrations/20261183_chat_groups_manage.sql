-- جروبات الشات: إضافة وإخفاء ومسح من التيم ليدر فما فوق (7/12، موافقة صاحب المشروع على الاقتراح)
-- - الجروب المخفي بيختفي من عند كل أعضائه (الرسايل محفوظة) ويرجع بـ"رجّعه". الثابتة الـ4 متتخفيش ومتتمسحش.
-- - المسح نهائي (الرسايل كلها). صور الجروب بتفضل في التخزين بس محدش يقدر يفتحها (مفيش أعضاء).
-- - الإشعار (الجرس + الموبايل) للـGM والسيلز أدمن والويب أدمن بس (مش `_users_of` لأنها بتضيف السوبر والأدمن).

alter table public.chat_groups add column if not exists hidden_at timestamptz, add column if not exists hidden_by bigint;

create or replace function public._chat_grp() returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce(public._role() in ('owner','gm','super','sadmin','web','tl'), false) $$;

-- الجروب المخفي ملوش أعضاء: فمحدش يشوفه ولا يكتب فيه ولا يوصله ملخص
create or replace function public._chat_members(p_group bigint) returns table(k bigint, name text, roles text[], uid uuid) language sql stable security definer set search_path to '' as $$
  select p.* from public._chat_people() p join public.chat_groups g on g.id = p_group
  where g.hidden_at is null
    and case when g.kind = 'custom' then exists (select 1 from public.chat_members m where m.group_id = g.id and m.member = p.k) else public._chat_in_roles(g.kind, p.roles) end $$;

create or replace function public._chat_group_note(p_body text) returns void language plpgsql security definer set search_path to '' as $$
begin
  insert into public.notifications (user_id, request_id, body, tab)
    select distinct u, null::bigint, p_body, 'chat' from (select coalesce(s.user_id, public._staff_uid(s.id)) u from public.staff s where s.active and s.role in ('gm','sadmin','web')) x
    where u is not null and u is distinct from public._viewer_uid();
  insert into public.push_out (user_id, title, body, url, tag)
    select distinct p.uid, 'جروبات الشات', p_body, '/admin?bell=1', 'chat-grp'
    from public._push_people() p
    where p.role in ('gm','sadmin','web') and p.uid is distinct from public._viewer_uid()
      and exists (select 1 from public.push_subs s where s.user_id = p.uid);
  perform public._push_kick();
end $$;

-- chat_group_save: التيم ليدر فما فوق، والجروب المخفي مبيتعدّلش، والجديد بيبعت إشعار
do $p$
declare d text := pg_get_functiondef('public.chat_group_save(bigint,text,bigint[],bigint[])'::regprocedure);
begin
  if (length(d) - length(replace(d, 'not public._chat_mgmt()', ''))) / length('not public._chat_mgmt()') <> 1 then raise exception 'patch1'; end if;
  d := replace(d, 'not public._chat_mgmt()', 'not public._chat_grp()');
  if (length(d) - length(replace(d, 'insert into public.chat_members select g.id, k on conflict do nothing;', ''))) / length('insert into public.chat_members select g.id, k on conflict do nothing;') <> 1 then raise exception 'patch2'; end if;
  d := replace(d, 'insert into public.chat_members select g.id, k on conflict do nothing;',
    'insert into public.chat_members select g.id, k on conflict do nothing;
    perform public._chat_group_note(coalesce(nm, ''الإدارة'') || '' عمل جروب جديد "'' || g.name || ''"'');');
  if (length(d) - length(replace(d, 'if g.kind is distinct from ''custom'' then raise exception ''fixed_group''; end if;', ''))) / length('if g.kind is distinct from ''custom'' then raise exception ''fixed_group''; end if;') <> 1 then raise exception 'patch3'; end if;
  d := replace(d, 'if g.kind is distinct from ''custom'' then raise exception ''fixed_group''; end if;',
    'if g.kind is distinct from ''custom'' then raise exception ''fixed_group''; end if;
    if g.hidden_at is not null then raise exception ''group_hidden''; end if;');
  execute d;
end $p$;

-- chat_list: علامة "يقدر يدير الجروبات" + عدد المخفي
do $p$
declare d text := pg_get_functiondef('public.chat_list()'::regprocedure);
begin
  if (length(d) - length(replace(d, '''mgmt'', mg,', ''))) / length('''mgmt'', mg,') <> 1 then raise exception 'patch4'; end if;
  d := replace(d, '''mgmt'', mg,', '''mgmt'', mg, ''grp'', public._chat_grp(),
    ''hidden'', case when public._chat_grp() then (select count(*) from public.chat_groups where hidden_at is not null) else 0 end,');
  execute d;
end $p$;

create or replace function public.chat_group_hide(p_id bigint, p_on boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); g public.chat_groups; nm text;
begin
  if k is null or not public._chat_grp() then raise exception 'not_allowed'; end if;
  select * into g from public.chat_groups where id = p_id;
  if g.id is null then raise exception 'not_found'; end if;
  if g.kind <> 'custom' then raise exception 'fixed_group'; end if;
  select p.name into nm from public._chat_people() p where p.k = k;
  nm := coalesce(nm, 'الإدارة');
  if p_on and g.hidden_at is null then
    insert into public.chat_msgs (group_id, author, author_name, body, sys) values (g.id, k, nm, 'خبّى الجروب', true);
    update public.chat_groups set hidden_at = now(), hidden_by = k where id = g.id;
    perform public._chat_group_note(nm || ' خبّى جروب "' || g.name || '"');
  elsif not p_on and g.hidden_at is not null then
    update public.chat_groups set hidden_at = null, hidden_by = null where id = g.id;
    insert into public.chat_msgs (group_id, author, author_name, body, sys) values (g.id, k, nm, 'رجّع الجروب', true);
    perform public._chat_group_note(nm || ' رجّع جروب "' || g.name || '"');
  end if;
  perform public._chat_bump(g.id);
  return jsonb_build_object('id', g.id);
end $$;

create or replace function public.chat_group_delete(p_id bigint) returns void language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); g public.chat_groups; nm text;
begin
  if k is null or not public._chat_grp() then raise exception 'not_allowed'; end if;
  select * into g from public.chat_groups where id = p_id;
  if g.id is null then raise exception 'not_found'; end if;
  if g.kind <> 'custom' then raise exception 'fixed_group'; end if;
  select p.name into nm from public._chat_people() p where p.k = k;
  delete from public.chat_groups where id = g.id;
  perform public._chat_group_note(coalesce(nm, 'الإدارة') || ' مسح جروب "' || g.name || '" نهائي');
end $$;

create or replace function public.chat_hidden() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if public._chat_me() is null or not public._chat_grp() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'at', g.hidden_at,
      'by', (select p.name from public._chat_people() p where p.k = g.hidden_by),
      'n', (select count(*) from public.chat_members m where m.group_id = g.id),
      'msgs', (select count(*) from public.chat_msgs m where m.group_id = g.id and not m.sys and m.deleted_at is null)) order by g.hidden_at desc)
    from public.chat_groups g where g.hidden_at is not null), '[]'::jsonb);
end $$;

revoke all on function public._chat_grp() from public, anon, authenticated;
revoke all on function public._chat_group_note(text) from public, anon, authenticated;
revoke all on function public.chat_group_hide(bigint, boolean) from public, anon;
revoke all on function public.chat_group_delete(bigint) from public, anon;
revoke all on function public.chat_hidden() from public, anon;
grant execute on function public.chat_group_hide(bigint, boolean) to authenticated;
grant execute on function public.chat_group_delete(bigint) to authenticated;
grant execute on function public.chat_hidden() to authenticated;
