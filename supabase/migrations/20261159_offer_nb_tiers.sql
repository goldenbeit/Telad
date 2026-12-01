-- فورم "اعرض قطعتك" (1/12): اختيارات "المساحة بعد التقنين" للقطعة المخصصة بتبقى المساحات الموجودة في المجاورة دي في المخطط بس.
-- كل قطعة في المخطط بتتحسب على أقرب شريحة لو مساحتها في حدود 3% منها، والباقي (زي النواصي الكبيرة) بيفضل لـ"مساحة تانية".
-- بترجّع {"حي|مجاورة": [شرائح]} بس، من غير أي أرقام قطع.
create or replace function public.offer_nb_tiers() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, tiers), '{}'::jsonb) from (
    select district || '|' || nb k, to_jsonb(array_agg(distinct tier order by tier)) tiers
    from (select p.district, p.nb, t.tier from public.plot_map p
          cross join lateral (select x tier from unnest(array[209, 276, 300, 350, 400, 450, 500]) x order by abs(x - p.area) limit 1) t
          where p.nb is not null and p.area > 0 and abs(p.area - t.tier) <= p.area * 0.03) s
    group by district, nb) a;
$$;
revoke all on function public.offer_nb_tiers() from public;
grant execute on function public.offer_nb_tiers() to anon, authenticated;
