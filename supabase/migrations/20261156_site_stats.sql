-- تبويب "الإحصائيات" (30/11): عدّاد بتاعنا للزوار والتفاعل، من غير أي اسم ولا رقم ولا IP.
-- الموقع بيسجّل أحداث صغيرة في site_events برقم جهاز عشوائي (vid في localStorage)، والداشبورد بيقرا
-- desk_stats(p_days) للأدمن والـGM والسوبر بس (_can_manage). "سابوا بياناتهم" من الطلبات والعروض والخدمات نفسها.
create table if not exists public.site_events (
  id bigserial primary key,
  at timestamptz not null default now(),
  vid text not null,
  ev text not null check (ev in ('visit','plot','district','filter','compare','guide','service','share','wa','lead')),
  src text, dev text, ret boolean, ref text
);
create index if not exists site_events_at on public.site_events (at desc);
create index if not exists site_events_vid on public.site_events (vid, at);
alter table public.site_events enable row level security;
revoke all on public.site_events from public, anon, authenticated;

create or replace function public.stat_log(p jsonb)
returns void language plpgsql security definer set search_path to '' as $$
declare v text := p->>'vid'; e text := p->>'ev'; r text := left(p->>'ref', 40);
begin
  if v is null or v !~ '^[a-z0-9]{8,24}$' then return; end if;
  if e not in ('visit','plot','district','filter','compare','guide','service','share','wa','lead') then return; end if;
  if r is not null and r !~ '^[A-Za-z0-9_|\- ]*$' then r := null; end if; -- codes, district numbers and keys only
  if (select count(*) from public.site_events where at > now() - interval '1 hour') >= 20000 then return; end if;
  if (select count(*) from public.site_events where vid = v and at > now() - interval '1 hour') >= 300 then return; end if;
  insert into public.site_events (vid, ev, src, dev, ret, ref) values (v, e,
    case when p->>'src' in ('search','whatsapp','social','other','direct') then p->>'src' end,
    case when p->>'dev' in ('m','d') then p->>'dev' end,
    case when e = 'visit' then coalesce((p->>'ret')::boolean, false) end, r);
exception when others then return;
end $$;
revoke all on function public.stat_log(jsonb) from public;
grant execute on function public.stat_log(jsonb) to anon, authenticated;

create or replace function public.desk_stats(p_days int)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare since timestamptz; d int := greatest(1, least(coalesce(p_days, 7), 90)); o jsonb;
begin
  if not public._can_manage() then raise exception 'not_allowed' using errcode = '42501'; end if;
  -- "today" = since midnight Cairo; otherwise the last d days
  since := case when d = 1 then (date_trunc('day', now() at time zone 'Africa/Cairo') at time zone 'Africa/Cairo') else now() - make_interval(days => d) end;
  with e as (select * from public.site_events where at >= since),
  v as (select distinct vid from e where ev = 'visit'),
  act as (select distinct vid from e where ev not in ('visit'))
  select jsonb_build_object(
    'since', since,
    'visitors', (select count(*) from v),
    'visits', (select count(*) from e where ev = 'visit'),
    'returning', (select count(distinct vid) from e where ev = 'visit' and ret),
    'src', coalesce((select jsonb_object_agg(k, n) from (select coalesce(src, 'direct') k, count(distinct vid) n from e where ev = 'visit' group by 1) z), '{}'),
    'dev', coalesce((select jsonb_object_agg(k, n) from (select coalesce(dev, 'm') k, count(distinct vid) n from e where ev = 'visit' group by 1) z), '{}'),
    'engaged', (select count(*) from act),
    'acts', coalesce((select jsonb_object_agg(ev, n) from (select ev, count(distinct vid) n from e where ev <> 'visit' group by 1) z), '{}'),
    'leads', jsonb_build_object(
      'buy', (select count(*) from public.requests where via = 'form' and listing_id is not null and created_at >= since),
      'find', (select count(*) from public.requests where via = 'form' and listing_id is null and created_at >= since),
      'offer', (select count(*) from public.requests where via = 'offer' and created_at >= since),
      'service', (select count(*) from public.service_requests where created_at >= since)),
    'lead_visitors', (select count(distinct vid) from e where ev = 'lead'),
    'top_plots', coalesce((select jsonb_agg(jsonb_build_object('code', ref, 'n', n, 'zone', l.zone, 'district', l.district) order by n desc) from (
        select ref, count(distinct vid) n from e where ev = 'plot' and ref is not null group by ref order by 2 desc limit 10) z
        left join public.listings l on l.code = z.ref), '[]'),
    'top_districts', coalesce((select jsonb_agg(jsonb_build_object('ref', ref, 'n', n) order by n desc) from (
        select ref, count(distinct vid) n from e where ev = 'district' and ref is not null group by ref order by 2 desc limit 10) z), '[]'),
    'top_services', coalesce((select jsonb_agg(jsonb_build_object('ref', ref, 'n', n) order by n desc) from (
        select ref, count(distinct vid) n from e where ev = 'service' and ref is not null group by ref order by 2 desc limit 6) z), '[]'),
    'first', (select min(at) from public.site_events)
  ) into o;
  return o;
end $$;
revoke all on function public.desk_stats(int) from public, anon;
grant execute on function public.desk_stats(int) to authenticated;
