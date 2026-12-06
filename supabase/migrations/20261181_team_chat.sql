-- جروبات الفريق (6/12، بـ"نفذ" بعد موكب "جروبات الفريق")
-- العضو في الشات = مفتاح واحد للشخص: 0 للأدمن، وأصغر رقم بين الحسابين المربوطين (د غادة، ا رغده) للباقي.

create table public.chat_groups (
  id bigserial primary key,
  kind text not null check (kind in ('ann','all','ss','mg','custom')),
  name text not null check (length(name) between 1 and 60),
  created_by bigint,
  created_at timestamptz not null default now(),
  rev bigint not null default 0
);
insert into public.chat_groups (kind, name) values ('ann','إعلانات تِلاد'), ('all','الفريق كله'), ('ss','السيلز والمشرفين'), ('mg','الإدارة');

create table public.chat_members (group_id bigint not null references public.chat_groups on delete cascade, member bigint not null, primary key (group_id, member));
create table public.chat_msgs (
  id bigserial primary key,
  group_id bigint not null references public.chat_groups on delete cascade,
  author bigint not null, author_name text not null,
  body text check (length(body) <= 4000), reply_to bigint, img text,
  sys boolean not null default false, pinned boolean not null default false,
  deleted_at timestamptz, deleted_by_name text,
  created_at timestamptz not null default now()
);
create index chat_msgs_g on public.chat_msgs (group_id, id);
create index chat_msgs_at on public.chat_msgs (created_at);
create table public.chat_reads (group_id bigint not null references public.chat_groups on delete cascade, member bigint not null, last_id bigint not null default 0, primary key (group_id, member));
create table public.chat_acks (msg_id bigint not null references public.chat_msgs on delete cascade, member bigint not null, at timestamptz not null default now(), primary key (msg_id, member));
create table public.chat_mutes (group_id bigint not null references public.chat_groups on delete cascade, member bigint not null, primary key (group_id, member));
-- اللي اتبعتله إشعار على طول (عشان الملخص ميكررهوش)
create table public.chat_pushed (msg_id bigint not null references public.chat_msgs on delete cascade, member bigint not null, primary key (msg_id, member));

alter table public.chat_groups enable row level security; alter table public.chat_members enable row level security;
alter table public.chat_msgs enable row level security; alter table public.chat_reads enable row level security;
alter table public.chat_acks enable row level security; alter table public.chat_mutes enable row level security;
alter table public.chat_pushed enable row level security;
revoke all on public.chat_groups, public.chat_members, public.chat_msgs, public.chat_reads, public.chat_acks, public.chat_mutes, public.chat_pushed from public, anon, authenticated;

-- ---------- الهوية ----------
create or replace function public._chat_me() returns bigint language sql stable security definer set search_path to '' as $$
  select case when public._acting() is null and public.is_admin() then 0::bigint
    else (select least(s.id, coalesce(s.alt_id, s.id)) from public._me() s where s.id is not null) end $$;
create or replace function public._chat_mgmt() returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce(public._role() in ('owner','gm','super','sadmin','web'), false) $$;
-- كل الناس: المفتاح والاسم والأدوار وأحسن حساب للإشعار
create or replace function public._chat_people() returns table(k bigint, name text, roles text[], uid uuid) language sql stable security definer set search_path to '' as $$
  select 0::bigint, 'الأدمن', array['owner'], (select a.user_id from public.admins a join public.push_subs p on p.user_id = a.user_id limit 1)
  union all
  select least(s.id, coalesce(s.alt_id, s.id)) k,
    (array_agg(s.name order by s.id))[1],
    array_agg(s.role order by s.id),
    (array_agg(s.user_id order by (exists (select 1 from public.push_subs p where p.user_id = s.user_id)) desc, s.id) filter (where s.user_id is not null))[1]
  from public.staff s where s.active and (s.user_id is null or s.user_id not in (select user_id from public.admins))
  group by 1 $$;
create or replace function public._chat_role_txt(p_roles text[]) returns text language sql immutable set search_path to '' as $$
  select string_agg(case r when 'owner' then 'الأدمن' when 'gm' then 'GM' when 'super' then 'سوبر أدمن' when 'sadmin' then 'سيلز أدمن' when 'web' then 'ويب أدمن'
    when 'tl' then 'تيم ليدر' when 'sup' then 'مشرف' when 'senior' then 'سينيور' when 'junior' then 'جونيور' else r end, ' و') from unnest(p_roles) r $$;
create or replace function public._chat_in_roles(p_kind text, p_roles text[]) returns boolean language sql immutable set search_path to '' as $$
  select case p_kind when 'ann' then true when 'all' then true
    when 'ss' then p_roles && array['owner','tl','sup','senior','junior']
    when 'mg' then p_roles && array['owner','gm','super','sadmin','web','tl'] else false end $$;
-- أعضاء جروب
create or replace function public._chat_members(p_group bigint) returns table(k bigint, name text, roles text[], uid uuid) language sql stable security definer set search_path to '' as $$
  select p.* from public._chat_people() p join public.chat_groups g on g.id = p_group
  where case when g.kind = 'custom' then exists (select 1 from public.chat_members m where m.group_id = g.id and m.member = p.k) else public._chat_in_roles(g.kind, p.roles) end $$;
create or replace function public._chat_in(p_group bigint, p_k bigint) returns boolean language sql stable security definer set search_path to '' as $$
  select p_k is not null and exists (select 1 from public._chat_members(p_group) m where m.k = p_k) $$;
create or replace function public._chat_bump(p_group bigint) returns void language sql security definer set search_path to '' as $$
  update public.chat_groups set rev = rev + 1 where id = p_group $$;

-- ---------- القراية ----------
create or replace function public.chat_list() returns jsonb language plpgsql stable security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); nm text; mg boolean := public._chat_mgmt();
begin
  if k is null then raise exception 'not_team'; end if;
  select p.name into nm from public._chat_people() p where p.k = k;
  return jsonb_build_object('me', k, 'name', nm, 'mgmt', mg, 'groups', coalesce((
    select jsonb_agg(jsonb_build_object('id', g.id, 'kind', g.kind, 'name', g.name, 'rev', g.rev,
      'n', (select count(*) from public._chat_members(g.id)),
      'muted', exists (select 1 from public.chat_mutes u where u.group_id = g.id and u.member = k),
      'write', g.kind <> 'ann' or mg,
      'unread', (select count(*) from public.chat_msgs m where m.group_id = g.id and m.id > coalesce(r.last_id, 0) and m.author <> k and m.deleted_at is null),
      'at', (select count(*) from public.chat_msgs m where m.group_id = g.id and m.id > coalesce(r.last_id, 0) and m.author <> k and m.deleted_at is null
              and (position('@' || nm in m.body) > 0 or position('@الكل' in m.body) > 0)),
      'last', (select jsonb_build_object('id', m.id, 'who', m.author_name, 'me', m.author = k, 'body', left(m.body, 120), 'img', m.img is not null, 'del', m.deleted_at is not null, 'at', m.created_at)
               from public.chat_msgs m where m.group_id = g.id order by m.id desc limit 1))
      order by case g.kind when 'ann' then 1 when 'all' then 2 when 'ss' then 3 when 'mg' then 4 else 5 end, g.id)
    from public.chat_groups g left join public.chat_reads r on r.group_id = g.id and r.member = k
    where public._chat_in(g.id, k)), '[]'::jsonb));
end $$;

create or replace function public.chat_msgs(p_group bigint, p_before bigint default null) returns jsonb language plpgsql stable security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); tot int; mem bigint[]; rl jsonb;
begin
  if not public._chat_in(p_group, k) then raise exception 'not_member'; end if;
  select array_agg(m.k) into mem from public._chat_members(p_group) m;
  tot := cardinality(mem);
  select jsonb_object_agg(p.k::text, public._chat_role_txt(p.roles)) into rl from public._chat_people() p;
  return jsonb_build_object('rev', (select rev from public.chat_groups where id = p_group), 'total', tot,
    'pins', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'who', m.author_name, 'body', left(m.body, 200), 'at', m.created_at) order by m.id desc), '[]') from public.chat_msgs m where m.group_id = p_group and m.pinned and m.deleted_at is null),
    'more', exists (select 1 from public.chat_msgs m where m.group_id = p_group and m.id < (select min(x.id) from (select id from public.chat_msgs where group_id = p_group and (p_before is null or id < p_before) order by id desc limit 150) x)),
    'msgs', coalesce((select jsonb_agg(x order by (x->>'id')::bigint) from (
      select jsonb_build_object('id', m.id, 'a', m.author, 'who', m.author_name,
        'role', rl->>(m.author::text),
        'body', case when m.deleted_at is null then m.body end, 'img', case when m.deleted_at is null then m.img end,
        'sys', m.sys, 'pin', m.pinned, 'del', m.deleted_by_name, 'at', m.created_at,
        'rep', case when m.reply_to is not null then (select jsonb_build_object('id', q.id, 'who', q.author_name, 'body', case when q.deleted_at is null then coalesce(left(q.body, 120), '📷 صورة') end) from public.chat_msgs q where q.id = m.reply_to) end,
        'seen', (select count(*) from public.chat_reads r where r.group_id = p_group and r.last_id >= m.id and r.member <> m.author and r.member = any(mem)),
        'ack', exists (select 1 from public.chat_acks c where c.msg_id = m.id and c.member = k)) x
      from public.chat_msgs m where m.group_id = p_group and (p_before is null or m.id < p_before) order by m.id desc limit 150) y), '[]'));
end $$;

create or replace function public.chat_seen(p_msg bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); m public.chat_msgs;
begin
  select * into m from public.chat_msgs where id = p_msg;
  if m.id is null or not public._chat_in(m.group_id, k) then raise exception 'not_member'; end if;
  return (select jsonb_agg(jsonb_build_object('k', p.k, 'name', p.name, 'role', public._chat_role_txt(p.roles),
      'seen', exists (select 1 from public.chat_reads r where r.group_id = m.group_id and r.member = p.k and r.last_id >= m.id),
      'ack', exists (select 1 from public.chat_acks c where c.msg_id = m.id and c.member = p.k)) order by p.name)
    from public._chat_members(m.group_id) p where p.k <> m.author);
end $$;

create or replace function public.chat_info(p_group bigint) returns jsonb language plpgsql stable security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); g public.chat_groups;
begin
  if not public._chat_in(p_group, k) then raise exception 'not_member'; end if;
  select * into g from public.chat_groups where id = p_group;
  return jsonb_build_object('id', g.id, 'kind', g.kind, 'name', g.name,
    'by', (select p.name from public._chat_people() p where p.k = g.created_by),
    'muted', exists (select 1 from public.chat_mutes u where u.group_id = g.id and u.member = k),
    'members', (select jsonb_agg(jsonb_build_object('k', p.k, 'name', p.name, 'role', public._chat_role_txt(p.roles), 'r', p.roles[1],
        'writes', g.kind <> 'ann' or p.roles && array['owner','gm','super','sadmin','web']) order by array_position(array['owner','gm','super','sadmin','web','tl','sup','senior','junior'], p.roles[1]), p.name)
      from public._chat_members(g.id) p));
end $$;

-- كل الناس (لاختيار أعضاء جروب جديد، وللـ@)
create or replace function public.chat_people() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if public._chat_me() is null then raise exception 'not_team'; end if;
  return (select jsonb_agg(jsonb_build_object('k', p.k, 'name', p.name, 'role', public._chat_role_txt(p.roles), 'r', p.roles[1])
    order by array_position(array['owner','gm','super','sadmin','web','tl','sup','senior','junior'], p.roles[1]), p.name) from public._chat_people() p);
end $$;

-- ---------- الكتابة ----------
create or replace function public.chat_send(p_group bigint, p_body text, p_reply bigint default null, p_img text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); g public.chat_groups; nm text; b text := nullif(trim(coalesce(p_body, '')), ''); mid bigint; mg boolean := public._chat_mgmt();
begin
  if not public._chat_in(p_group, k) then raise exception 'not_member'; end if;
  select * into g from public.chat_groups where id = p_group;
  if g.kind = 'ann' and not mg then raise exception 'ann_only_mgmt'; end if;
  if b is null and p_img is null then raise exception 'empty'; end if;
  if length(b) > 4000 then raise exception 'too_long'; end if;
  if p_img is not null and p_img !~ ('^g' || p_group || '/[A-Za-z0-9_.-]+$') then raise exception 'bad_img'; end if;
  if position('@الكل' in coalesce(b, '')) > 0 and not mg then raise exception 'all_mgmt'; end if;
  if p_reply is not null and not exists (select 1 from public.chat_msgs where id = p_reply and group_id = p_group) then p_reply := null; end if;
  if (select count(*) from public.chat_msgs where author = k and created_at > now() - interval '1 minute') >= 30 then raise exception 'slow_down'; end if;
  select p.name into nm from public._chat_people() p where p.k = k;
  insert into public.chat_msgs (group_id, author, author_name, body, reply_to, img) values (p_group, k, nm, b, p_reply, p_img) returning id into mid;
  insert into public.chat_reads (group_id, member, last_id) values (p_group, k, mid) on conflict (group_id, member) do update set last_id = greatest(public.chat_reads.last_id, mid);
  perform public._chat_bump(p_group);
  -- إشعار على طول: الإعلانات للكل، وأي حد اسمه مكتوب بـ@ (أو @الكل)
  with t as (
    select p.k, p.uid from public._chat_members(p_group) p
    where p.k <> k and p.uid is not null
      and (g.kind = 'ann' or position('@الكل' in coalesce(b, '')) > 0 or position('@' || p.name in coalesce(b, '')) > 0)
  ), ins as (insert into public.chat_pushed (msg_id, member) select mid, t.k from t returning member)
  insert into public.push_out (user_id, title, body, url, tag)
    select t.uid, g.name, nm || ': ' || coalesce(left(b, 140), '📷 صورة'), '/admin?chat=' || p_group, 'chat-' || p_group || '-' || mid from t;
  perform public._push_kick();
  return jsonb_build_object('id', mid);
end $$;

create or replace function public.chat_read(p_group bigint, p_last bigint) returns void language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); mx bigint;
begin
  if not public._chat_in(p_group, k) then return; end if;
  select max(id) into mx from public.chat_msgs where group_id = p_group and id <= p_last;
  if mx is null then return; end if;
  insert into public.chat_reads (group_id, member, last_id) values (p_group, k, mx)
    on conflict (group_id, member) do update set last_id = excluded.last_id where public.chat_reads.last_id < excluded.last_id;
  if found then perform public._chat_bump(p_group); end if;
end $$;

create or replace function public.chat_ack(p_msg bigint) returns void language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); g bigint;
begin
  select group_id into g from public.chat_msgs where id = p_msg and deleted_at is null;
  if g is null or not public._chat_in(g, k) then raise exception 'not_member'; end if;
  insert into public.chat_acks (msg_id, member) values (p_msg, k) on conflict do nothing;
  insert into public.chat_reads (group_id, member, last_id) values (g, k, p_msg) on conflict (group_id, member) do update set last_id = greatest(public.chat_reads.last_id, p_msg);
  perform public._chat_bump(g);
end $$;

create or replace function public.chat_pin(p_msg bigint, p_on boolean) returns void language plpgsql security definer set search_path to '' as $$
declare g bigint;
begin
  select group_id into g from public.chat_msgs where id = p_msg and deleted_at is null;
  if g is null or not public._chat_in(g, public._chat_me()) then raise exception 'not_member'; end if;
  if not public._chat_mgmt() then raise exception 'not_allowed'; end if;
  update public.chat_msgs set pinned = p_on where id = p_msg;
  perform public._chat_bump(g);
end $$;

-- المسح مش بيرجع: الكلام والصورة بيتشالوا ويفضل "اتمسحت"
create or replace function public.chat_delete(p_msg bigint) returns void language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); m public.chat_msgs;
begin
  select * into m from public.chat_msgs where id = p_msg;
  if m.id is null or m.deleted_at is not null or m.sys or not public._chat_in(m.group_id, k) then raise exception 'not_allowed'; end if;
  if m.author <> k and not public._chat_mgmt() then raise exception 'not_allowed'; end if;
  update public.chat_msgs set body = null, img = null, pinned = false, deleted_at = now(),
    deleted_by_name = case when m.author = k then m.author_name else (select p.name from public._chat_people() p where p.k = k) end where id = p_msg;
  perform public._chat_bump(m.group_id);
end $$;

create or replace function public.chat_mute(p_group bigint, p_on boolean) returns void language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me();
begin
  if not public._chat_in(p_group, k) then raise exception 'not_member'; end if;
  if (select kind from public.chat_groups where id = p_group) = 'ann' then raise exception 'ann_no_mute'; end if;
  if p_on then insert into public.chat_mutes values (p_group, k) on conflict do nothing;
  else delete from public.chat_mutes where group_id = p_group and member = k; end if;
end $$;

-- جروب جديد أو تعديل جروب عملته الإدارة (الاسم، وضيف، وشيل)
create or replace function public.chat_group_save(p_id bigint, p_name text, p_add bigint[] default '{}', p_remove bigint[] default '{}') returns jsonb language plpgsql security definer set search_path to '' as $$
#variable_conflict use_variable
declare k bigint := public._chat_me(); g public.chat_groups; nm text; v_add text; v_rm text; n text := nullif(trim(coalesce(p_name, '')), '');
begin
  if k is null or not public._chat_mgmt() then raise exception 'not_allowed'; end if;
  select p.name into nm from public._chat_people() p where p.k = k;
  if p_id is null then
    if n is null then raise exception 'name_required'; end if;
    insert into public.chat_groups (kind, name, created_by) values ('custom', left(n, 60), k) returning * into g;
    insert into public.chat_members select g.id, k on conflict do nothing;
    insert into public.chat_msgs (group_id, author, author_name, body, sys) values (g.id, k, nm, 'عمل الجروب "' || g.name || '"', true);
  else
    select * into g from public.chat_groups where id = p_id;
    if g.kind is distinct from 'custom' then raise exception 'fixed_group'; end if;
    if n is not null and n <> g.name then
      update public.chat_groups set name = left(n, 60) where id = g.id;
      insert into public.chat_msgs (group_id, author, author_name, body, sys) values (g.id, k, nm, 'غيّر اسم الجروب لـ "' || left(n, 60) || '"', true);
    end if;
  end if;
  select string_agg(p.name, '، ') into v_add from public._chat_people() p
    where p.k = any(coalesce(p_add, '{}')) and not exists (select 1 from public.chat_members m where m.group_id = g.id and m.member = p.k);
  insert into public.chat_members select g.id, p.k from public._chat_people() p where p.k = any(coalesce(p_add, '{}')) on conflict do nothing;
  if p_id is not null then
    select string_agg(p.name, '، ') into v_rm from public._chat_people() p join public.chat_members m on m.group_id = g.id and m.member = p.k
      where p.k = any(coalesce(p_remove, '{}')) and p.k <> k;
    delete from public.chat_members where group_id = g.id and member = any(coalesce(p_remove, '{}')) and member <> k;
  end if;
  if v_add is not null then insert into public.chat_msgs (group_id, author, author_name, body, sys) values (g.id, k, nm, 'ضاف ' || v_add, true); end if;
  if v_rm is not null then insert into public.chat_msgs (group_id, author, author_name, body, sys) values (g.id, k, nm, 'شال ' || v_rm, true); end if;
  perform public._chat_bump(g.id);
  return jsonb_build_object('id', g.id);
end $$;

-- ---------- الملخص كل 10 دقايق ----------
-- لكل عضو ولكل جروب مش مكتوم: الرسايل الجديدة اللي ماوصلهاش إشعار على طول ولسه ماتقرتش
create or replace function public._chat_digest(p_from timestamptz, p_to timestamptz) returns void language plpgsql security definer set search_path to '' as $$
begin
  insert into public.push_out (user_id, title, body, url, tag)
  select p.uid, g.name, count(*) || case when count(*) = 1 then ' رسالة جديدة' when count(*) <= 10 then ' رسايل جديدة' else ' رسالة جديدة' end
      || ' · ' || string_agg(distinct m.author_name, '، '), '/admin?chat=' || g.id, 'chatg-' || g.id
  from public.chat_msgs m join public.chat_groups g on g.id = m.group_id
  join lateral public._chat_members(g.id) p on true
  where m.created_at > p_from and m.created_at <= p_to and not m.sys and m.deleted_at is null and m.author <> p.k and p.uid is not null
    and not exists (select 1 from public.chat_pushed x where x.msg_id = m.id and x.member = p.k)
    and not exists (select 1 from public.chat_mutes u where u.group_id = g.id and u.member = p.k)
    and not exists (select 1 from public.chat_reads r where r.group_id = g.id and r.member = p.k and r.last_id >= m.id)
    and exists (select 1 from public.push_subs s where s.user_id = p.uid)
  group by p.uid, g.id, g.name;
end $$;

do $p$
declare d text := pg_get_functiondef('public.push_tick()'::regprocedure); a text := 'perform public._push_digest(v_last, v_now);';
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'push_tick patch: anchor not found once'; end if;
  execute replace(d, a, a || ' perform public._chat_digest(v_last, v_now);');
end $p$;

-- ---------- الصور ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('chat-files', 'chat-files', false, 3145728, array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create or replace function public._chat_file_ok(p_name text) returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce((select public._chat_in(substring(split_part(p_name, '/', 1) from 2)::bigint, public._chat_me()) where split_part(p_name, '/', 1) ~ '^g\d+$'), false) $$;
create policy "chat members upload" on storage.objects for insert to authenticated with check (bucket_id = 'chat-files' and public._chat_file_ok(name));
create policy "chat members read" on storage.objects for select to authenticated using (bucket_id = 'chat-files' and public._chat_file_ok(name));

-- ---------- الصلاحيات ----------
do $g$
declare f text;
begin
  foreach f in array array['_chat_me()','_chat_mgmt()','_chat_people()','_chat_role_txt(text[])','_chat_in_roles(text,text[])','_chat_members(bigint)','_chat_in(bigint,bigint)','_chat_bump(bigint)','_chat_digest(timestamptz,timestamptz)','_chat_file_ok(text)',
    'chat_list()','chat_msgs(bigint,bigint)','chat_seen(bigint)','chat_info(bigint)','chat_people()','chat_send(bigint,text,bigint,text)','chat_read(bigint,bigint)','chat_ack(bigint)','chat_pin(bigint,boolean)','chat_delete(bigint)','chat_mute(bigint,boolean)','chat_group_save(bigint,text,bigint[],bigint[])'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['_chat_file_ok(text)','chat_list()','chat_msgs(bigint,bigint)','chat_seen(bigint)','chat_info(bigint)','chat_people()','chat_send(bigint,text,bigint,text)','chat_read(bigint,bigint)','chat_ack(bigint)','chat_pin(bigint,boolean)','chat_delete(bigint)','chat_mute(bigint,boolean)','chat_group_save(bigint,text,bigint[],bigint[])'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $g$;
