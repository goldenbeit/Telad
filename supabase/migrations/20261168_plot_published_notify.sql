-- 2/12 (طلب صاحب المشروع): أي قطعة بتتنشر (تبقى approved من أي طريق: نشر عرض، اعتماد توثيق، "انشرها تاني"، قنبلة، شيت
-- بيتنشر) ← published_at = دلوقتي (عشان "الأحدث" في بنك القطع يبقى آخر قطعة اتنشرت)، وتنبيه في الجرس + إشعار على الموبايل
-- للتيم ليدر فما فوق: "القطعة كود كذا اتنشرت".

-- BEFORE (after listings_band by name, so a plot held for price review is not counted as published)
create or replace function public._listing_pub_at() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.state = 'approved' and (tg_op = 'INSERT' or old.state is distinct from 'approved') then new.published_at := now(); end if;
  return new;
end $$;
revoke execute on function public._listing_pub_at() from public, anon, authenticated;
drop trigger if exists listings_zpub on public.listings;
create trigger listings_zpub before insert or update of state on public.listings for each row execute function public._listing_pub_at();

create or replace function public._listing_pub_notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_body text;
begin
  if new.state <> 'approved' or (tg_op = 'UPDATE' and old.state is not distinct from 'approved') then return new; end if;
  v_body := 'القطعة ' || coalesce(new.code, '#' || new.id) || ' اتنشرت على الموقع · '
    || coalesce(new.zone, '') || case when new.district is not null then ' · الحي ' || new.district else '' end
    || case when new.paid is not null then ' · المطلوب ' || to_char(new.paid, 'FM999,999,999') else '' end;
  perform public._notify(public._users_of('tl') || public._users_of('sadmin') || public._users_of('web') || public._users_of('gm'), null, v_body);
  insert into public.push_out (user_id, title, body, url, tag)
    select distinct p.uid, 'قطعة اتنشرت', v_body, '/admin', 'plot-pub'
    from public._push_people() p
    where p.role in ('owner', 'gm', 'super', 'sadmin', 'web', 'tl') and exists (select 1 from public.push_subs s where s.user_id = p.uid);
  perform public._push_kick();
  return new;
end $$;
revoke execute on function public._listing_pub_notify() from public, anon, authenticated;
drop trigger if exists listings_pub_notify on public.listings;
create trigger listings_pub_notify after insert or update of state on public.listings for each row execute function public._listing_pub_notify();
