-- IndexNow (3/12): tell Bing/Yandex (and through Bing: Yahoo, DuckDuckGo, Ecosia) right away when a public page changes.
-- A plot that gets published, leaves the site (sold/hidden/archived) or changes what the site shows queues its URLs;
-- every 5 minutes the URLs older than 6 minutes (the SEO pages revalidate every 5) go out in one POST via pg_net.
-- The key is public by design (it's served at /<key>.txt).
create table if not exists private.indexnow_q (url text primary key, at timestamptz not null default now());
revoke all on private.indexnow_q from public, anon, authenticated;

create or replace function public._indexnow_urls(l public.listings) returns text[]
language sql immutable set search_path = public as $$
  select array_remove(array[
    case when l.code is not null then 'https://www.telad-group.com/plot/' || l.code end,
    case l.zone when 'القادسية' then 'https://www.telad-group.com/qadisiya' when 'الأمل' then 'https://www.telad-group.com/amal' end,
    case when l.zone = 'القادسية' and l.allocated is not false and l.district in (8,9,10,12,17,20,22,23)
           then 'https://www.telad-group.com/qadisiya/' || l.district
         when l.zone = 'الأمل' and l.allocated is not false and l.district in (28,29,30,31,32,33,35,36)
           then 'https://www.telad-group.com/amal/' || l.district
         when l.zone = 'الأمل' and l.allocated is false then 'https://www.telad-group.com/amal/unallocated'
         when l.zone = 'القادسية' and l.allocated is false then 'https://www.telad-group.com/qadisiya/unallocated' end,
    'https://www.telad-group.com'], null)
$$;

create or replace function public._indexnow_mark() returns trigger
language plpgsql security definer set search_path = public as $$
declare u text[];
begin
  if tg_op = 'INSERT' then
    if new.state <> 'approved' then return null; end if;
    u := _indexnow_urls(new);
  elsif old.state is distinct from new.state then
    if old.state <> 'approved' and new.state <> 'approved' then return null; end if;
    u := _indexnow_urls(old) || _indexnow_urls(new);
  elsif new.state = 'approved' and (old.code, old.zone, old.district, old.allocated, old.area_orig, old.area_final, old.facade,
        old.view_type, old.price, old.paid, old.remaining, old.inst_left, old.stage, old.map_card, old.pay)
      is distinct from (new.code, new.zone, new.district, new.allocated, new.area_orig, new.area_final, new.facade,
        new.view_type, new.price, new.paid, new.remaining, new.inst_left, new.stage, new.map_card, new.pay) then
    u := _indexnow_urls(old) || _indexnow_urls(new);
  else
    return null;
  end if;
  insert into private.indexnow_q(url) select distinct x from unnest(u) x
    on conflict (url) do update set at = now();
  return null;
exception when others then return null;  -- never block a listing change
end $$;

drop trigger if exists listings_indexnow on public.listings;
create trigger listings_indexnow after insert or update on public.listings
  for each row execute function public._indexnow_mark();

create or replace function public._indexnow_send() returns int
language plpgsql security definer set search_path = public as $$
declare u text[];
begin
  with s as (
    select url from private.indexnow_q where at < now() - interval '6 minutes' order by at limit 1000
  ), d as (
    delete from private.indexnow_q q using s where q.url = s.url returning q.url
  ) select array_agg(url) into u from d;
  if u is null then return 0; end if;
  perform net.http_post(
    url := 'https://api.indexnow.org/indexnow',
    body := jsonb_build_object('host', 'www.telad-group.com', 'key', '3ab2d14a056020b756ee0091f9c14cb2',
      'keyLocation', 'https://www.telad-group.com/3ab2d14a056020b756ee0091f9c14cb2.txt', 'urlList', to_jsonb(u)),
    headers := '{"Content-Type": "application/json; charset=utf-8"}'::jsonb);
  return array_length(u, 1);
end $$;

revoke all on function public._indexnow_urls(public.listings) from public, anon, authenticated;
revoke all on function public._indexnow_mark() from public, anon, authenticated;
revoke all on function public._indexnow_send() from public, anon, authenticated;

select cron.schedule('telad-indexnow', '*/5 * * * *', 'select public._indexnow_send()');

-- first run: every page that's on the site now
insert into private.indexnow_q(url)
  select distinct x from public.listings l, unnest(public._indexnow_urls(l)) x where l.state = 'approved'
  on conflict do nothing;
