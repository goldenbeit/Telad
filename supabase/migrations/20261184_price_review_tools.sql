-- 9/12 (بـ"نفذ" من صاحب المشروع):
-- 1) الـGM بقى عنده كل صلاحيات السوبر أدمن (بنك القطع، والطلبات، والحذف، والملاحظات) زيادة على إدارة الفريق.
-- 2) جوه "مراجعة السعر" للأدمن والسوبر والـGM: عدّل (شاشة التعديل الكاملة)، وامسح، و"اتضافت على المنصة"، و"ابعت ملاحظة".
-- 3) لو التعديل نزّل القطعة المستنية مراجعة السعر جوه النطاق، بتتنشر لوحدها.
-- 4) سجل القطعة (listing_log): التعديلات والملاحظات.

-- ---------- 1) GM = super ----------
create or replace function public._can_listings() returns boolean language sql stable security definer set search_path to ''
as $function$ select public.is_admin() or coalesce(public._role() in ('super','gm'), false); $function$;

create or replace function public._can_plots() returns boolean language sql stable security definer set search_path to ''
as $function$ select public.is_admin() or coalesce(public._role() in ('super','gm','web','tl'), false); $function$;

create or replace function public._can_edit_offer(p_listing bigint) returns boolean language sql stable security definer set search_path to ''
as $function$ select exists (select 1 from public.requests r where r.listing_id = p_listing and r.via in ('offer','verify') and r.stage <> 'closed' and public._can_see(r)
  and (public._role() in ('owner','gm','super','sadmin','web') or (public._role() in ('junior','senior') and r.stage = 'sales' and r.sales_id = (public._me()).id))); $function$;

create or replace function public.desk_delete(p_id bigint) returns void language plpgsql security definer set search_path to ''
as $function$
begin
  if not (public.is_admin() or coalesce(public._role() in ('super','gm'), false)) then raise exception 'not_allowed' using errcode = '42501'; end if;
  delete from public.requests where id = p_id;
  if not found then raise exception 'not_found' using errcode = '22023'; end if;
end $function$;

-- the GM gets what the super admin gets from the sales admin / web admin notifications
create or replace function public._users_of(p_role text) returns uuid[] language sql stable security definer set search_path to ''
as $function$ select coalesce(array_agg(distinct u), '{}') from (
  select coalesce(s.user_id, public._staff_uid(s.id)) u from public.staff s
    where s.active and (s.role = p_role or (p_role in ('sadmin','web') and s.role in ('super','gm')))
  union select a.user_id from public.admins a where p_role in ('sadmin','web','gm')) x; $function$;

-- patches: replace a piece of text exactly once
do $patch$
declare f text; n int;
  procedure_list text[][] := array[
    ['public.desk_act(bigint,jsonb)', 'v_role text := public._role();', 'v_role text := case when public._role() = ''gm'' then ''super'' else public._role() end;'],
    ['public.desk_plot_sold(bigint)', 'v_role in (''owner'',''super'')', 'v_role in (''owner'',''super'',''gm'')'],
    ['public.desk_status_undo(bigint,text)', 'v_role in (''owner'',''super'')', 'v_role in (''owner'',''super'',''gm'')'],
    ['public.listing_remove_decide(bigint,boolean,text)', 'v_role not in (''owner'',''super'',''sadmin'',''web'')', 'v_role not in (''owner'',''super'',''gm'',''sadmin'',''web'')'],
    ['public.listing_restore(bigint)', 'v_role not in (''owner'',''super'',''sadmin'',''web'')', 'v_role not in (''owner'',''super'',''gm'',''sadmin'',''web'')']];
  i int;
begin
  for i in 1 .. array_length(procedure_list, 1) loop
    f := pg_get_functiondef(procedure_list[i][1]::regprocedure);
    n := (length(f) - length(replace(f, procedure_list[i][2], ''))) / length(procedure_list[i][2]);
    if n <> 1 then raise exception 'patch % found % times', procedure_list[i][1], n; end if;
    execute replace(f, procedure_list[i][2], procedure_list[i][3]);
  end loop;
end $patch$;

-- ---------- 4) سجل القطعة ----------
create table if not exists public.listing_log (
  id bigserial primary key,
  listing_id bigint not null references public.listings(id) on delete cascade,
  at timestamptz not null default now(),
  by_name text,
  kind text not null check (kind in ('edit','note','publish')),
  target text,
  body text not null
);
create index if not exists listing_log_listing on public.listing_log (listing_id, at desc);
alter table public.listing_log enable row level security;
revoke all on public.listing_log from public, anon, authenticated;

create or replace function public.desk_listing_log(p_listing bigint) returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
begin
  if not (public._can_plots_view() or public._can_price_review()) then raise exception 'not_allowed' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('at', g.at, 'by', g.by_name, 'kind', g.kind, 'target', g.target, 'body', g.body) order by g.at desc)
    from public.listing_log g where g.listing_id = p_listing), '[]'::jsonb);
end $function$;
revoke all on function public.desk_listing_log(bigint) from public, anon;
grant execute on function public.desk_listing_log(bigint) to authenticated;

-- every edit of a plot goes in its log (price, required, area, place), and a plot that was waiting for the price review
-- and came back inside the band says it went live
do $patch2$
declare f text; a text; b text; n int;
begin
  f := pg_get_functiondef('public.admin_update_listing(bigint,jsonb)'::regprocedure);
  a := 'v_d smallint := nullif(p->>''district'','''')::smallint;';
  b := a || ' v_old public.listings; v_new public.listings; v_ch text;';
  n := (length(f) - length(replace(f, a, ''))) / length(a); if n <> 1 then raise exception 'patch a %', n; end if;
  f := replace(f, a, b);
  a := 'raise exception ''invalid_phone'' using errcode = ''22023''; end if;';
  b := a || E'\n  select * into v_old from public.listings where id = p_id;';
  n := (length(f) - length(replace(f, a, ''))) / length(a); if n <> 1 then raise exception 'patch b %', n; end if;
  f := replace(f, a, b);
  a := 'perform public._event(r.id, ''صلّح بيانات القطعة'')';
  b := E'select * into v_new from public.listings where id = p_id;\n  v_ch := public._listing_diff(v_old, v_new);\n'
    || E'  insert into public.listing_log (listing_id, by_name, kind, body) values (p_id, public._actor(), ''edit'', ''عدّل بيانات القطعة'' || coalesce('': '' || v_ch, ''''));\n'
    || E'  if v_old.price_hold and not v_new.price_hold and v_new.state = ''approved'' then\n'
    || E'    insert into public.listing_log (listing_id, by_name, kind, body) values (p_id, public._actor(), ''publish'', ''اتنشرت على الموقع لوحدها: المطلوب دفعه بقى جوه النطاق السعري'');\n  end if;\n  '
    || a;
  n := (length(f) - length(replace(f, a, ''))) / length(a); if n <> 1 then raise exception 'patch c %', n; end if;
  f := replace(f, a, b);
  execute f;
end $patch2$;

create or replace function public._listing_diff(o public.listings, n public.listings) returns text language sql immutable set search_path to ''
as $function$
  select nullif(concat_ws(' · ',
    case when o.paid is distinct from n.paid then 'المطلوب دفعه ' || coalesce(replace(to_char(o.paid, 'FM999,999,999'), ',', '.'), '—') || ' ← ' || coalesce(replace(to_char(n.paid, 'FM999,999,999'), ',', '.'), '—') end,
    case when o.price is distinct from n.price then 'السعر الكلي ' || coalesce(replace(to_char(o.price, 'FM999,999,999'), ',', '.'), '—') || ' ← ' || coalesce(replace(to_char(n.price, 'FM999,999,999'), ',', '.'), '—') end,
    case when o.area_final is distinct from n.area_final then 'المساحة ' || coalesce(o.area_final::text, '—') || ' ← ' || coalesce(n.area_final::text, '—') end,
    case when o.area_orig is distinct from n.area_orig then 'أصل المساحة ' || coalesce(o.area_orig::text, '—') || ' ← ' || coalesce(n.area_orig::text, '—') end,
    case when o.zone is distinct from n.zone or o.district is distinct from n.district then 'المكان ' || coalesce(o.zone, '—') || ' ' || coalesce(o.district::text, '') || ' ← ' || coalesce(n.zone, '—') || ' ' || coalesce(n.district::text, '') end,
    case when o.neighborhood is distinct from n.neighborhood or o.block is distinct from n.block then 'المجاورة/البلوك ' || coalesce(o.neighborhood::text, '—') || '/' || coalesce(o.block, '—') || ' ← ' || coalesce(n.neighborhood::text, '—') || '/' || coalesce(n.block, '—') end
  ), '') $function$;
revoke all on function public._listing_diff(public.listings, public.listings) from public, anon, authenticated;

-- ---------- 3) back inside the band after an edit → goes live by itself ----------
create or replace function public._listings_band() returns trigger language plpgsql security definer set search_path to ''
as $function$
declare b public.price_bands; checkable boolean; over boolean; moved boolean; publish boolean;
begin
  moved := tg_op = 'INSERT' or new.paid is distinct from old.paid or new.zone is distinct from old.zone
    or new.allocated is distinct from old.allocated or new.area_final is distinct from old.area_final or new.area_orig is distinct from old.area_orig;
  if new.band_level = 'bomb' and not (tg_op = 'UPDATE' and old.band_level = 'bomb' and moved) then
    new.over_range := false; new.price_hold := false; return new;
  end if;
  checkable := new.paid is not null and new.zone is not null and new.allocated is not null;
  b := public._band_of(new);
  over := checkable and (b.id is null or new.paid > b.max_paid);
  new.band_level := case when not checkable or b.id is null or new.paid > b.max_paid then null
    when not new.allocated or b.min_paid is null or b.max_paid <= b.min_paid or new.paid < b.min_paid then 'normal'
    when new.paid < b.min_paid + (b.max_paid - b.min_paid) / 3 then 'normal'
    when new.paid < b.min_paid + 2 * (b.max_paid - b.min_paid) / 3 then 'super'
    else 'supreme' end;
  new.over_range := over;
  -- 9/12: a plot held for the price review whose price/area was edited back inside the band goes live (the reason is gone)
  if tg_op = 'UPDATE' and old.price_hold and new.price_hold and new.state = 'hidden' and moved and checkable and not over then
    new.state := 'approved'; new.price_hold := false; new.reviewed_at := now();
    return new;
  end if;
  publish := new.state = 'approved' and (tg_op = 'INSERT' or old.state is distinct from 'approved' or moved);
  if over and publish then
    new.state := 'hidden'; new.price_hold := true;
    perform public._notify(public._users_of('tl') || public._users_of('sadmin') || public._users_of('web') || public._users_of('gm'), null,
      'مراجعة السعر: ' || coalesce(new.code, 'قطعة') || ' ' || case when b.id is null then 'مساحتها مش في جدول النطاق السعري'
        else 'المطلوب دفعه ' || replace(to_char(new.paid, 'FM999,999,999'), ',', '.') || ' فوق الحد الأقصى ' || replace(to_char(b.max_paid, 'FM999,999,999'), ',', '.') end
      || '. اتشالت من الموقع لحد القرار: قنبلة أو أرشيف.');
  elsif new.state <> 'hidden' then
    new.price_hold := false;
  end if;
  return new;
end $function$;

-- ---------- 2) who added the plot, from where, and who the notes go to ----------
create or replace function public._listing_people(p_listing bigint) returns jsonb language sql stable security definer set search_path to ''
as $function$
  with l as (select l.*, pr.phone2 from public.listings l left join public.listing_private pr on pr.listing_id = l.id where l.id = p_listing),
  up_ph as (select s.id, s.name from public.staff s, l where l.phone2 is not null and s.phone = l.phone2 and s.active order by (s.role in ('senior','junior')) desc limit 1),
  up_rq as (select s.id, s.name from public.requests r join public.staff s on s.id = r.sales_id, l where r.listing_id = l.id and r.via in ('verify','offer') and s.active order by r.created_at limit 1),
  up_im as (select s.id, s.name from public.listing_imports i join public.staff s on s.user_id = i.by_uid, l where i.id = l.import_id and s.active limit 1),
  up as (select * from up_ph union all select * from up_rq union all select * from up_im limit 1),
  sp as (select s.id, s.name from public.requests r join public.staff s on s.id = r.sup_id, l where r.listing_id = l.id and r.via in ('verify','offer') and s.active order by r.created_at desc limit 1),
  im as (select i.name, i.by_name from public.listing_imports i, l where i.id = l.import_id)
  select jsonb_build_object(
    'added_at', (select created_at from l),
    'src', (select case when l.pay->>'via' = 'telegram' or (select name from im) like 'تليجرام%' then 'تليجرام'
                        when l.pay->>'via' = 'whatsapp' then 'واتساب'
                        when l.import_id is not null then 'شيت: ' || coalesce((select name from im), '')
                        when l.pay->>'src' = 'import' then 'شيت السيلز'
                        else 'الموقع (اعرض قطعتك)' end from l),
    'by', coalesce((select name from up_ph), (select by_name from im where (select pay->>'via' from l) is distinct from 'telegram'),
                   case when (select import_id from l) is null and (select coalesce(pay->>'src', '') from l) <> 'import' then 'البائع نفسه من الموقع' end),
    'up_id', (select id from up), 'up_name', (select name from up),
    'sup_id', (select id from sp), 'sup_name', (select name from sp)) $function$;
revoke all on function public._listing_people(bigint) from public, anon, authenticated;

create or replace function public.desk_price_reviews() returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'code', l.code, 'zone', l.zone, 'district', l.district, 'allocated', l.allocated,
      'area', public._band_area(l), 'area_orig', l.area_orig, 'area_final', l.area_final, 'paid', l.paid, 'price', l.price,
      'min', b.min_paid, 'max', b.max_paid, 'verified', l.verified, 'photo_path', l.photo_path, 'description', l.description,
      'requests', (select count(*) from public.requests r where r.listing_id = l.id), 'at', l.touched_at,
      'phone', pr.phone, 'phone2', pr.phone2, 'map', l.map_state = 'card',
      'sales', coalesce((select s.name from public.requests r join public.staff s on s.id = r.sales_id
                          where r.listing_id = l.id and r.via in ('verify', 'offer') and r.sales_id is not null order by r.created_at desc limit 1),
                        (select s.name from public.staff s where pr.phone2 is not null and s.phone = pr.phone2 limit 1)),
      'who', public._listing_people(l.id)) order by l.touched_at desc)
    from public.listings l left join public.listing_private pr on pr.listing_id = l.id left join lateral (select * from public._band_of(l)) b on true
    where l.price_hold), '[]'::jsonb);
end $function$;

-- "ابعت ملاحظة": the admin, the super admin and the GM. To: the whole sales team (sales, supervisors, team leaders),
-- the one who uploaded the plot, or its supervisor (the one on its verification/review; if none, the uploader).
create or replace function public.price_review_note(p_listing bigint, p_to text, p_body text) returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare l public.listings; v_body text := btrim(coalesce(p_body, '')); w jsonb; v_uids uuid[]; v_lbl text; v_txt text;
begin
  if not public._can_listings() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_to not in ('all','up','sup') then raise exception 'invalid_target' using errcode = '22023'; end if;
  if v_body = '' then raise exception 'note_required' using errcode = '22023'; end if;
  if char_length(v_body) > 1000 then raise exception 'note_too_long' using errcode = '22023'; end if;
  select * into l from public.listings where id = p_listing;
  if l.id is null then raise exception 'listing_not_found' using errcode = '22023'; end if;
  w := public._listing_people(l.id);
  if p_to = 'all' then
    v_uids := public._users_of('tl') || public._users_of('sup') || public._users_of('senior') || public._users_of('junior'); v_lbl := 'فريق المبيعات كله';
  elsif p_to = 'up' then
    v_uids := public._user_of((w->>'up_id')::bigint); v_lbl := 'اللي رفعها' || coalesce(' (' || (w->>'up_name') || ')', '');
  else
    v_uids := public._user_of(coalesce((w->>'sup_id')::bigint, (w->>'up_id')::bigint));
    v_lbl := case when w->>'sup_id' is not null then 'المشرف (' || (w->>'sup_name') || ')' else 'اللي رفعها' || coalesce(' (' || (w->>'up_name') || ')', '') || '، مفيش مشرف عليها' end;
  end if;
  v_uids := array(select distinct u from unnest(v_uids) u where u is not null and u is distinct from public._viewer_uid());
  if coalesce(array_length(v_uids, 1), 0) = 0 then raise exception 'no_target' using errcode = '22023'; end if;
  v_txt := 'ملاحظة على القطعة ' || coalesce(l.code, '#' || l.id) || ' من ' || public._actor() || ': ' || v_body;
  perform public._notify(v_uids, null, left(v_txt, 600));
  insert into public.push_out (user_id, title, body, url, tag)
    select u, 'ملاحظة على قطعة', left(v_txt, 300), '/admin?bell=1', 'plot-note'
    from unnest(v_uids) u where exists (select 1 from public.push_subs s where s.user_id = u);
  perform public._push_kick();
  insert into public.listing_log (listing_id, by_name, kind, target, body) values (l.id, public._actor(), 'note', v_lbl, v_body);
  return jsonb_build_object('to', v_lbl, 'n', array_length(v_uids, 1));
end $function$;
revoke all on function public.price_review_note(bigint, text, text) from public, anon;
grant execute on function public.price_review_note(bigint, text, text) to authenticated;

-- ---------- fix (same day): admin_update_listing does not set "state", so the "UPDATE OF state" triggers
-- (published_at + "القطعة اتنشرت") don't fire when the band trigger publishes the plot. Do both here. ----------
create or replace function public._listing_pub_send(p_id bigint) returns void language plpgsql security definer set search_path to ''
as $function$
declare l public.listings; v_body text;
begin
  select * into l from public.listings where id = p_id;
  if l.id is null or l.state <> 'approved' then return; end if;
  v_body := 'القطعة ' || coalesce(l.code, '#' || l.id) || ' اتنشرت على الموقع · '
    || coalesce(l.zone, '') || case when l.district is not null then ' · الحي ' || l.district else '' end
    || case when l.paid is not null then ' · المطلوب ' || replace(to_char(l.paid, 'FM999,999,999'), ',', '.') else '' end;
  perform public._notify(public._users_of('tl') || public._users_of('sadmin') || public._users_of('web') || public._users_of('gm'), null, v_body);
  insert into public.push_out (user_id, title, body, url, tag)
    select distinct p.uid, 'قطعة اتنشرت', v_body, '/admin', 'plot-pub'
    from public._push_people() p
    where p.role in ('owner', 'gm', 'super', 'sadmin', 'web', 'tl') and exists (select 1 from public.push_subs s where s.user_id = p.uid);
  perform public._push_kick();
end $function$;
revoke all on function public._listing_pub_send(bigint) from public, anon, authenticated;

do $patch3$
declare f text; a text; b text; n int;
begin
  f := pg_get_functiondef('public.admin_update_listing(bigint,jsonb)'::regprocedure);
  a := 'if v_old.price_hold and not v_new.price_hold and v_new.state = ''approved'' then';
  b := a || E'\n    update public.listings set published_at = now() where id = p_id;\n    perform public._listing_pub_send(p_id);';
  n := (length(f) - length(replace(f, a, ''))) / length(a); if n <> 1 then raise exception 'patch d %', n; end if;
  execute replace(f, a, b);
end $patch3$;
