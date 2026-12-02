-- "بنك العملاء" (2/12، بـ"نفذ" من صاحب المشروع): كل رقم موبايل ساب بياناته = عميل واحد، وجواه كل اللي عمله:
-- طلبات الشراء (اطلبها)، و"دوّرلي على قطعة"، وعروض البائعين من الموقع، والبائعين اللي جايين من الشيتات والواتساب
-- والتليجرام (listing_private، ماعدا شيت الوسيط listing_imports id 9)، وطلبات الخدمات. للتيم ليدر فما فوق.
create or replace function public.desk_clients() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return (with items as (
    -- buyers and site sellers (their requests)
    select regexp_replace(r.phone, '\D', '', 'g') ph, btrim(r.name) nm, r.created_at at, r.vid,
      jsonb_build_object('k', case r.via when 'offer' then 'offer' when 'ask' then 'ask' else 'buy' end, 'at', r.created_at, 'rid', r.id,
        'lid', r.listing_id, 'code', l.code, 'zone', coalesce(l.zone, r.zone), 'district', coalesce(l.district, r.district), 'budget', r.budget,
        'area', coalesce(l.area_final, l.area_orig), 'paid', l.paid, 'stage', r.stage, 'outcome', r.outcome, 'lstate', l.state) j
    from public.requests r left join public.listings l on l.id = r.listing_id
    where r.via in ('form', 'ask', 'offer') and r.phone is not null
    union all
    -- sellers from sheets, WhatsApp, Telegram and the old plots (a site offer is already above)
    select regexp_replace(p.phone, '\D', '', 'g'), btrim(p.owner_name), l.created_at, null,
      jsonb_build_object('k', 'seller', 'at', l.created_at, 'lid', l.id, 'code', l.code, 'zone', l.zone, 'district', l.district,
        'area', coalesce(l.area_final, l.area_orig), 'paid', l.paid, 'lstate', l.state,
        'src', case when i.src = 'tg' then 'تليجرام' when i.src = 'wa' or l.pay ->> 'via' = 'whatsapp' then 'واتساب' when i.id is not null then 'شيت: ' || i.name
          when exists (select 1 from public.requests b where b.listing_id = l.id and b.batch like 'sheet-%') then 'شيت السيلز' else 'قطعة قديمة' end)
    from public.listing_private p join public.listings l on l.id = p.listing_id left join public.listing_imports i on i.id = l.import_id
    where p.phone is not null and l.import_id is distinct from 9
      and not exists (select 1 from public.requests o where o.listing_id = l.id and o.via = 'offer')
    union all
    -- "حلول تِلاد"
    select regexp_replace(s.phone, '\D', '', 'g'), btrim(s.name), s.created_at, s.vid,
      jsonb_build_object('k', 'service', 'at', s.created_at, 'sid', s.id, 'svc', s.service, 'sstate', s.state)
    from public.service_requests s where s.phone is not null
  ), c as (
    select ph, (array_agg(nm order by at desc) filter (where nm is not null and nm <> '' and nm <> 'غير مذكور'))[1] nm,
      min(at) first_at, max(at) last_at, jsonb_agg(j order by at desc) items,
      (select e.src from public.site_events e where e.ev = 'visit' and e.vid = any (array_agg(items.vid)) order by e.at limit 1) src,
      bool_or(vid is not null) tracked
    from items where ph ~ '^01[0125][0-9]{8}$' group by ph)
  select coalesce(jsonb_agg(jsonb_build_object('phone', ph, 'name', nm, 'first_at', first_at, 'last_at', last_at, 'items', items, 'src', src, 'tracked', tracked)
    order by last_at desc), '[]'::jsonb) from c);
end $$;
revoke execute on function public.desk_clients() from public, anon;
grant execute on function public.desk_clients() to authenticated;
