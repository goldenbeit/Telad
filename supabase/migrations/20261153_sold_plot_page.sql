-- صفحة القطعة اللي اتباعت (28/11): /plot/[code] لقطعة حالتها sold بتقول "القطعة دي اتباعت" + قطع شبهها،
-- بدل "الصفحة مش موجودة". الزائر مبيقراش غير المنشور (RLS)، فدي بترجّع أقل حاجة بس للقطعة المتباعة
-- اللي كانت منشورة قبل كده: الكود والمنطقة والحي ومخصصة والمساحة. من غير سعر ولا بائع ولا رقم قطعة.
create or replace function public.plot_sold_info(p_code text)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('code', l.code, 'zone', l.zone, 'district', l.district,
    'allocated', l.allocated is not false, 'area', coalesce(l.area_final, l.area_orig))
  from public.listings l
  where l.code = upper(p_code) and l.state = 'sold' and l.published_at is not null
  limit 1
$$;
revoke all on function public.plot_sold_info(text) from public;
grant execute on function public.plot_sold_info(text) to anon, authenticated;
