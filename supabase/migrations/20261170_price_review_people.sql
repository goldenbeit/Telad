-- 2/12 (طلب صاحب المشروع): في "مراجعة السعر" يظهر اسم السيلز اللي ماسك/رافع القطعة ورقمين التليفون (البائع والرقم التاني).
-- السيلز = آخر سيلز على توثيق أو مراجعة عرض للقطعة، وإلا صاحب الرقم التاني من الفريق (رفعها).
create or replace function public.desk_price_reviews() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'code', l.code, 'zone', l.zone, 'district', l.district, 'allocated', l.allocated,
      'area', public._band_area(l), 'area_orig', l.area_orig, 'area_final', l.area_final, 'paid', l.paid, 'price', l.price,
      'min', b.min_paid, 'max', b.max_paid, 'verified', l.verified, 'photo_path', l.photo_path, 'description', l.description,
      'requests', (select count(*) from public.requests r where r.listing_id = l.id), 'at', l.touched_at,
      'phone', pr.phone, 'phone2', pr.phone2, 'map', l.map_state = 'card',
      'sales', coalesce((select s.name from public.requests r join public.staff s on s.id = r.sales_id
                          where r.listing_id = l.id and r.via in ('verify', 'offer') and r.sales_id is not null order by r.created_at desc limit 1),
                        (select s.name from public.staff s where pr.phone2 is not null and s.phone = pr.phone2 limit 1))) order by l.touched_at desc)
    from public.listings l left join public.listing_private pr on pr.listing_id = l.id left join lateral (select * from public._band_of(l)) b on true
    where l.price_hold), '[]'::jsonb);
end $$;
