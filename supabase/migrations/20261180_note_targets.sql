-- 4/12: every bell note opens its target. Notes with no request carry the plot (listing_id, from the code in the text)
-- or the tab to open (tab: 'verify' / 'mine'), filled by a trigger so no notifying function has to change.
alter table public.notifications add column if not exists listing_id bigint references public.listings(id) on delete set null;
alter table public.notifications add column if not exists tab text;

create or replace function public._note_target() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_code text;
begin
  if new.request_id is null then
    v_code := substring(new.body from '[QAN][0-9]{4}-[0-9]+');
    if v_code is not null and new.listing_id is null then select id into new.listing_id from public.listings where code = v_code; end if;
    if new.listing_id is null and new.tab is null then
      new.tab := case when new.body like '%داتا السيلز%' then 'mine' when new.body like '%توثيق%' then 'verify' end;
    end if;
  end if;
  return new;
end $$;
revoke all on function public._note_target() from public, anon, authenticated;
drop trigger if exists notifications_target on public.notifications;
create trigger notifications_target before insert on public.notifications for each row execute function public._note_target();

-- the old notes
update public.notifications n set listing_id = l.id from public.listings l
  where n.request_id is null and n.listing_id is null and l.code = substring(n.body from '[QAN][0-9]{4}-[0-9]+');
update public.notifications set tab = case when body like '%داتا السيلز%' then 'mine' when body like '%توثيق%' then 'verify' end
  where request_id is null and listing_id is null and tab is null;

create or replace function public.desk_notifications() returns setof jsonb
language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', n.id, 'request_id', n.request_id, 'listing_id', n.listing_id, 'tab', n.tab,
    'code', (select l.code from public.listings l where l.id = n.listing_id), 'body', n.body, 'at', n.created_at, 'read', n.read_at is not null)
  from public.notifications n where n.user_id = public._viewer_uid() order by n.created_at desc limit 100; $$;
