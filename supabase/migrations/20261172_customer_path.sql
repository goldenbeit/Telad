-- 3/12 (بـ"نفذ" من صاحب المشروع): "مسار العملاء" أول تبويب التقارير، للتيم ليدر فما فوق.
-- desk_funnel(p_days): الزوار والمتفاعلين (من site_events، من 30/11)، وكل طلب "اطلبها"/"دوّرلي" بأبعد خطوة وصلها وآخره،
--   وكل عرض بائع من الموقع، وطلبات الخدمات، وآخر 300 زائر من غير بيانات شخصية. الواجهة بتعد وتعرض القوايم.
-- desk_story(p_phone, p_vid): قصة واحدة بالترتيب لعميل (برقمه) أو لزائر (برقم جهازه): اللي عمله على الموقع + اللي حصل في طلباته.
create or replace function public._holder_name(r public.requests) returns text language sql stable set search_path = '' as $$
  select coalesce((select s.name from public.staff s where s.id = case r.stage when 'tl' then r.tl_id when 'up_tl' then r.tl_id when 'sup' then r.sup_id when 'up_sup' then r.sup_id when 'sales' then r.sales_id end),
    case r.stage when 'new' then 'السيلز أدمن' when 'up_sa' then 'السيلز أدمن' when 'tl' then 'التيم ليدر' when 'sup' then 'المشرف' when 'up_sup' then 'المشرف' when 'up_tl' then 'التيم ليدر' end) $$;
revoke execute on function public._holder_name(public.requests) from public, anon, authenticated;

create or replace function public.desk_funnel(p_days int default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_since timestamptz := case when p_days is null then '-infinity'::timestamptz else now() - make_interval(days => p_days) end;
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return jsonb_build_object(
    'since_counting', (select min(at) from public.site_events),
    'visitors', (select count(distinct vid) from public.site_events where ev = 'visit' and at >= v_since),
    'engaged', (select count(distinct vid) from public.site_events where ev <> 'visit' and at >= v_since),
    'buyers', (select coalesce(jsonb_agg(jsonb_build_object('rid', r.id, 'via', r.via, 'name', r.name, 'phone', r.phone, 'at', r.created_at, 'code', l.code,
        'zone', coalesce(l.zone, r.zone), 'district', coalesce(l.district, r.district),
        'lvl', greatest(3, case when r.sales_id is not null then 4 else 3 end,
          (select max(case g.label when public._st_label('call_buyer') then 5 when public._st_label('call_seller') then 5 when public._st_label('visit_set') then 6
             when public._st_label('visited') then 7 when public._st_label('nego') then 8 when public._st_label('deposit') then 9 else 4 end)
           from public.request_legs g where g.request_id = r.id and g.kind = 's')),
        'end', case when r.stage <> 'closed' then 'open' when r.outcome = 'sold' then 'sold' when r.outcome = 'dropped' then 'dropped' else 'lost' end,
        'reason', r.outcome_reason, 'holder', case when r.stage <> 'closed' then public._holder_name(r) end, 'closed_at', r.closed_at) order by r.created_at desc), '[]'::jsonb)
      from public.requests r left join public.listings l on l.id = r.listing_id where r.via in ('form', 'ask') and r.created_at >= v_since),
    'sellers', (select coalesce(jsonb_agg(jsonb_build_object('rid', r.id, 'name', r.name, 'phone', r.phone, 'at', r.created_at, 'code', l.code,
        'zone', l.zone, 'district', l.district,
        'lvl', case when exists (select 1 from public.request_legs g where g.request_id = r.id and g.kind = 's') then 3 when r.sales_id is not null then 2 else 1 end,
        'end', case when r.stage <> 'closed' then 'open' when r.outcome = 'ready' then 'pub' when r.outcome = 'dropped' then 'dropped' else 'rej' end,
        'reason', r.outcome_reason, 'holder', case when r.stage <> 'closed' then public._holder_name(r) end) order by r.created_at desc), '[]'::jsonb)
      from public.requests r left join public.listings l on l.id = r.listing_id where r.via = 'offer' and r.created_at >= v_since),
    'services', (select coalesce(jsonb_agg(jsonb_build_object('sid', s.id, 'name', s.name, 'phone', s.phone, 'at', s.created_at, 'svc', s.service, 'state', s.state) order by s.created_at desc), '[]'::jsonb)
      from public.service_requests s where s.created_at >= v_since),
    'devices', (select coalesce(jsonb_agg(d order by d->>'last' desc), '[]'::jsonb) from (
      select jsonb_build_object('vid', e.vid, 'first', min(e.at), 'last', max(e.at),
        'src', (array_agg(e.src order by e.at) filter (where e.ev = 'visit'))[1], 'dev', (array_agg(e.dev order by e.at) filter (where e.ev = 'visit'))[1],
        'visits', count(*) filter (where e.ev = 'visit'), 'acts', count(*) filter (where e.ev <> 'visit'),
        'plots', count(distinct e.ref) filter (where e.ev = 'plot'), 'wa', count(*) filter (where e.ev = 'wa'),
        'lead', exists (select 1 from public.requests q where q.vid = e.vid) or exists (select 1 from public.service_requests q where q.vid = e.vid)) d
      from public.site_events e where e.at >= v_since group by e.vid order by max(e.at) desc limit 300) x));
end $$;
revoke execute on function public.desk_funnel(int) from public, anon;
grant execute on function public.desk_funnel(int) to authenticated;

create or replace function public.desk_story(p_phone text default null, p_vid text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_ph text := nullif(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), ''); v_vids text[]; v_rids bigint[]; v_sids bigint[];
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if v_ph is null and p_vid is null then return '[]'::jsonb; end if;
  select coalesce(array_agg(id), '{}') into v_rids from public.requests
    where (v_ph is not null and regexp_replace(coalesce(phone, ''), '\D', '', 'g') = v_ph and via in ('form', 'ask', 'offer')) or (p_vid is not null and vid = p_vid);
  select coalesce(array_agg(id), '{}') into v_sids from public.service_requests
    where (v_ph is not null and regexp_replace(coalesce(phone, ''), '\D', '', 'g') = v_ph) or (p_vid is not null and vid = p_vid);
  select coalesce(array_agg(distinct v), '{}') into v_vids from (
    select vid v from public.requests where id = any (v_rids) and vid is not null union select vid from public.service_requests where id = any (v_sids) and vid is not null
    union select p_vid where p_vid is not null) x;
  return (select coalesce(jsonb_agg(x.j order by x.at, x.o), '[]'::jsonb) from (
    -- on the site
    select e.at, 1 o, jsonb_build_object('k', 'site', 'at', e.at, 'ev', e.ev, 'src', e.src, 'dev', e.dev, 'ret', e.ret, 'ref', e.ref,
      'plot', (select jsonb_build_object('zone', l.zone, 'district', l.district, 'area', coalesce(l.area_final, l.area_orig), 'paid', l.paid, 'alloc', l.allocated)
               from public.listings l where e.ev in ('plot', 'share') and l.code = e.ref)) j
    from public.site_events e where e.vid = any (v_vids) and e.at > now() - interval '120 days'
    union all
    -- the request itself
    select r.created_at, 2, jsonb_build_object('k', 'lead', 'at', r.created_at, 'rid', r.id, 'via', r.via, 'code', l.code)
    from public.requests r left join public.listings l on l.id = r.listing_id where r.id = any (v_rids)
    union all
    -- what the team did on it
    select v.created_at, 3, jsonb_build_object('k', 'team', 'at', v.created_at, 'rid', v.request_id, 'who', coalesce(s.name, case when v.by_owner then 'الأدمن' end), 'body', v.body)
    from public.request_events v left join public.staff s on s.id = v.staff_id where v.request_id = any (v_rids)
    union all
    select s.created_at, 2, jsonb_build_object('k', 'svc', 'at', s.created_at, 'sid', s.id, 'svc', s.service) from public.service_requests s where s.id = any (v_sids)
    union all
    select g.created_at, 3, jsonb_build_object('k', 'team', 'at', g.created_at, 'sid', g.service_id, 'who', coalesce(t.name, case when g.by_owner then 'الأدمن' end), 'body', g.body)
    from public.service_log g left join public.staff t on t.id = g.staff_id where g.service_id = any (v_sids)
  ) x);
end $$;
revoke execute on function public.desk_story(text, text) from public, anon;
grant execute on function public.desk_story(text, text) to authenticated;
