-- IndexNow retry (3/12): pg_net is async, so each send is remembered; the next run reads its response and puts the
-- URLs back in the queue unless IndexNow said 200/202 (e.g. 403 "SiteVerificationNotCompleted" on the first day).
-- A URL is dropped after 24 tries (2 hours). Content-Type must be exactly "application/json" for pg_net.
alter table private.indexnow_q add column if not exists tries int not null default 0;
create table if not exists private.indexnow_sent (id bigint primary key, urls text[] not null, tries int not null default 0,
  at timestamptz not null default now(), status int);
revoke all on private.indexnow_sent from public, anon, authenticated;

create or replace function public._indexnow_send() returns int
language plpgsql security definer set search_path = public as $$
declare u text[]; t int; s record; st int; rid bigint;
begin
  -- 1) check earlier sends
  for s in select * from private.indexnow_sent where status is null and at < now() - interval '1 minute' loop
    select status_code into st from net._http_response where id = s.id;
    if st in (200, 202) then
      update private.indexnow_sent set status = st where id = s.id;
    elsif st is not null or s.at < now() - interval '1 hour' then
      update private.indexnow_sent set status = coalesce(st, 0) where id = s.id;
      if s.tries < 24 then
        insert into private.indexnow_q(url, at, tries) select x, now() - interval '7 minutes', s.tries + 1 from unnest(s.urls) x
          on conflict (url) do nothing;
      end if;
    end if;
  end loop;
  delete from private.indexnow_sent where at < now() - interval '7 days';
  -- 2) send what's due
  with q as (
    select url, tries from private.indexnow_q where at < now() - interval '6 minutes' order by at limit 1000
  ), d as (
    delete from private.indexnow_q x using q where x.url = q.url returning x.url, x.tries
  ) select array_agg(url), max(tries) into u, t from d;
  if u is null then return 0; end if;
  rid := net.http_post(
    url := 'https://api.indexnow.org/indexnow',
    body := jsonb_build_object('host', 'www.telad-group.com', 'key', '3ab2d14a056020b756ee0091f9c14cb2',
      'keyLocation', 'https://www.telad-group.com/3ab2d14a056020b756ee0091f9c14cb2.txt', 'urlList', to_jsonb(u)),
    headers := '{"Content-Type": "application/json"}'::jsonb);
  insert into private.indexnow_sent(id, urls, tries) values (rid, u, coalesce(t, 0));
  return array_length(u, 1);
end $$;
revoke all on function public._indexnow_send() from public, anon, authenticated;

-- the first batch got 403 (verification not done yet): queue every page again
insert into private.indexnow_q(url, at)
  select distinct x, now() - interval '7 minutes' from public.listings l, unnest(public._indexnow_urls(l)) x where l.state = 'approved'
  on conflict do nothing;
