-- "جولة العميل" (2/12، بـ"نفذ" من صاحب المشروع): كل طلب من الموقع (اطلبها، دوّرلي، اعرض قطعتك، الخدمات) بيتربط
-- برقم الجهاز العشوائي بتاع عدّاد الإحصائيات (site_events.vid، مش اسم ولا رقم ولا IP)، وجوه الطلب في الداشبورد
-- بيظهر جه منين وشاف إيه. الطلبات القديمة من 30/11 (أول العدّ) اتربطت بالتوقيت: حدث "lead" من جهاز واحد بس في نفس الثواني.

alter table public.requests add column if not exists vid text;
alter table public.service_requests add column if not exists vid text;

-- the device id as the site sends it (letters and digits only)
create or replace function public._vid(p text) returns text language sql immutable set search_path = '' as $$
  select case when lower(btrim(coalesce(p, ''))) ~ '^[a-z0-9]{6,32}$' then lower(btrim(p)) end $$;
revoke execute on function public._vid(text) from public, anon, authenticated;

do $p$
declare d text; a text;
begin
  -- اطلبها / دوّرلي
  d := pg_get_functiondef('public.submit_request(jsonb)'::regprocedure);
  a := $a$insert into public.requests (kind, listing_id, name, phone, zone, district, budget)$a$;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'submit_request patch 1'; end if;
  d := replace(d, a, $b$insert into public.requests (kind, listing_id, name, phone, zone, district, budget, vid)$b$);
  a := $a$nullif(p->>'budget','')::numeric);$a$;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'submit_request patch 2'; end if;
  execute replace(d, a, $b$nullif(p->>'budget','')::numeric, public._vid(p->>'vid'));$b$);

  -- اعرض قطعتك: العرض بيتفتح في _offer_open
  d := pg_get_functiondef('public.submit_offer(jsonb)'::regprocedure);
  a := $a$_offer_open(v_id);$a$;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'submit_offer patch'; end if;
  execute replace(d, a, $b$_offer_open(v_id);
  update public.requests set vid = public._vid(p->>'vid') where listing_id = v_id and via = 'offer' and vid is null;$b$);

  -- طلبات الخدمات
  d := pg_get_functiondef('public.submit_service_request(jsonb)'::regprocedure);
  a := $a$insert into public.service_requests (service, answers, name, phone, channel, contact_time)$a$;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'submit_service_request patch 1'; end if;
  d := replace(d, a, $b$insert into public.service_requests (service, answers, name, phone, channel, contact_time, vid)$b$);
  a := $a$nullif(p->>'contact_time',''))$a$;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'submit_service_request patch 2'; end if;
  execute replace(d, a, $b$nullif(p->>'contact_time',''), public._vid(p->>'vid'))$b$);
end $p$;

-- The journey of the device behind a request: what the desk shows. Who may: whoever sees the request (or the services tab).
create or replace function public.desk_journey(p_kind text, p_id bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v text; r public.requests;
begin
  if p_kind = 'svc' then
    if not public._can_services() then raise exception 'not_allowed' using errcode = '42501'; end if;
    select s.vid into v from public.service_requests s where s.id = p_id;
  else
    select * into r from public.requests where id = p_id;
    if r.id is null or not public._can_see(r) then raise exception 'not_allowed' using errcode = '42501'; end if;
    v := r.vid;
  end if;
  if v is null then return jsonb_build_object('linked', false); end if;
  return jsonb_build_object('linked', true,
    'visits', (select count(*) from public.site_events e where e.vid = v and e.ev = 'visit'),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('at', x.at, 'ev', x.ev, 'src', x.src, 'dev', x.dev, 'ret', x.ret, 'ref', x.ref,
        'plot', (select jsonb_build_object('zone', l.zone, 'district', l.district, 'area', coalesce(l.area_final, l.area_orig), 'paid', l.paid, 'alloc', l.allocated)
                 from public.listings l where x.ev in ('plot', 'share') and l.code = x.ref))
        order by x.at), '[]'::jsonb)
      from (select * from public.site_events e where e.vid = v and e.at > now() - interval '60 days' order by e.at desc limit 300) x));
end $$;
revoke execute on function public.desk_journey(text, bigint) from public, anon;
grant execute on function public.desk_journey(text, bigint) to authenticated;

-- the requests since the counting started (30/11): a "lead" event from exactly one device within 5 seconds of the request
update public.requests r set vid = m.vid from (
  select r2.id, min(e.vid) vid from public.requests r2 join public.site_events e
    on e.ev = 'lead' and e.at between r2.created_at - interval '5 seconds' and r2.created_at + interval '5 seconds'
  where r2.vid is null and r2.via in ('form', 'ask', 'offer') and r2.created_at >= '2026-11-30'
  group by r2.id having count(distinct e.vid) = 1) m
where r.id = m.id;
update public.service_requests s set vid = m.vid from (
  select s2.id, min(e.vid) vid from public.service_requests s2 join public.site_events e
    on e.ev = 'lead' and e.at between s2.created_at - interval '5 seconds' and s2.created_at + interval '5 seconds'
  where s2.vid is null and s2.created_at >= '2026-11-30'
  group by s2.id having count(distinct e.vid) = 1) m
where s.id = m.id;
