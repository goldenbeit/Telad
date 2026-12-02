-- 2/12 (بـ"نفذ" بعد موكب): فئة القطعة في بطاقة القطعة بدل "ميزتين".
-- رئيسي = على شارع 24 م وطالع، أو على محور مباشرة. غير كده داخلي، والممر = داخلي على شارع 8 م أو أقل.
-- النقط: ناصية/دبل فيس/تربل فيس 3، أمام مسجد/مدرسة 3، تطل على حديقة 3، على محور مباشرة 3، تطل على مساحة خضراء 2،
-- خدمة (مسجد/مدرسة/حديقة/منطقة تجارية) لحد 100 م 1، خطوات من الرئيسي (أقرب قطعة على شارع 24 م+ لحد 100 م، للداخلي) 1.
-- مميزة = 3 نقط وطالع ومش ممر. map_card بيفضل فيه facade/feats/dims القدام، وزيادة: cat, top, pts, why[], w, mm.
create or replace function public._map_card(r public.plot_map) returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_fac text; v_dims text; v_ft jsonb; v_w numeric; v_geom extensions.geometry; v_axis boolean; v_main boolean; v_mm boolean;
  v_why jsonb := '[]'::jsonb; v_pts int := 0; v_near text; v_dn int; v_dm numeric; s text; m text[];
begin
  select f into v_fac from (select value #>> '{}' f, ordinality o from jsonb_array_elements(r.feats) with ordinality) x
    where f ~ '^(واجهة|واجهات|ناصية|دبل فيس|تربل فيس)' order by o limit 1;
  select f into v_dims from (select value #>> '{}' f, ordinality o from jsonb_array_elements(r.feats) with ordinality) x
    where f like 'الأبعاد%' order by o limit 1;
  select jsonb_agg(f order by case when f like 'تطل على حديقة%' then 1 when f like 'أمام %' then 2 when f ~ '^على .* مباشرة' then 3
      when f like 'تطل على مساحة خضراء%' then 4 when f like 'حديقة على بعد%' then 5 when f like 'على بعد حوالي%' then 6 else 7 end, o)
    into v_ft from (select value #>> '{}' f, ordinality o from jsonb_array_elements(r.feats) with ordinality) x
    where f !~ '^(واجهة|واجهات|ناصية|دبل فيس|تربل فيس|الأبعاد)';
  if v_fac is null or v_ft is null then return null; end if;

  select g.street_w, g.geom into v_w, v_geom from public.map_plots g
    where g.district = r.district and g.nb = r.nb and g.block_no = r.block_no and g.plot_no = r.plot_no limit 1;
  v_axis := exists (select 1 from jsonb_array_elements_text(r.feats) f where f ~ '^على .* مباشرة');
  v_main := v_axis or coalesce(v_w >= 24, false);
  v_mm := not v_main and coalesce(v_w <= 8, false);

  if v_fac ~ '^ناصية' then v_why := v_why || jsonb_build_array(jsonb_build_array('ناصية', 3)); end if;
  if v_fac ~ '^دبل فيس' then v_why := v_why || jsonb_build_array(jsonb_build_array('دبل فيس', 3)); end if;
  if v_fac ~ '^تربل فيس' then v_why := v_why || jsonb_build_array(jsonb_build_array('تربل فيس', 3)); end if;
  for s in select f from jsonb_array_elements_text(r.feats) f loop
    if s like 'أمام مسجد%' then v_why := v_why || jsonb_build_array(jsonb_build_array('أمام مسجد', 3));
    elsif s like 'أمام مدرسة%' then v_why := v_why || jsonb_build_array(jsonb_build_array('أمام مدرسة', 3));
    elsif s like 'تطل على حديقة%' then v_why := v_why || jsonb_build_array(jsonb_build_array('تطل على حديقة', 3));
    elsif s ~ '^على .* مباشرة' then v_why := v_why || jsonb_build_array(jsonb_build_array('على المحور مباشرة', 3));
    elsif s like 'تطل على مساحة خضراء%' then v_why := v_why || jsonb_build_array(jsonb_build_array('تطل على مساحة خضراء', 2));
    else
      m := regexp_match(s, '^(مسجد|مدرسة|حديقة|منطقة تجارية) على بعد حوالي (\d+) م');
      if m is not null and m[2]::int <= 100 and (v_dn is null or m[2]::int < v_dn) then v_dn := m[2]::int; v_near := s; end if;
    end if;
  end loop;
  if v_near is not null then v_why := v_why || jsonb_build_array(jsonb_build_array(v_near, 1)); end if;

  if not v_main and v_geom is not null then
    select extensions.st_distance(q.geom, v_geom) into v_dm from public.map_plots q
      where q.district = r.district and q.street_w >= 24 order by q.geom operator(extensions.<->) v_geom limit 1;
    if v_dm <= 100 then
      v_why := v_why || jsonb_build_array(jsonb_build_array('خطوات من الرئيسي (' ||
        case when v_dm < 30 then 'أقل من 30 م' else 'حوالي ' || (round(v_dm / 10) * 10)::int || ' م' end || ')', 1));
    end if;
  end if;
  select coalesce(sum((e ->> 1)::int), 0) into v_pts from jsonb_array_elements(v_why) e;

  return jsonb_build_object('facade', v_fac,
    'feats', (select jsonb_agg(e) from (select e from jsonb_array_elements(v_ft) e limit 2) x),
    'dims', case when r.status = 'حدود تقديرية' then null else v_dims end,
    'cat', case when v_main then 'main' else 'in' end, 'w', v_w, 'mm', v_mm, 'pts', v_pts,
    'top', v_pts >= 3 and not v_mm,
    'why', (select coalesce(jsonb_agg(e ->> 0 order by (e ->> 1)::int desc, o), '[]'::jsonb) from jsonb_array_elements(v_why) with ordinality t(e, o)));
end $$;
revoke execute on function public._map_card(public.plot_map) from public, anon, authenticated;

-- recompute the cards of the matched plots (the listings_map trigger runs on any update; state is untouched so no "published" notice)
update public.listings set map_card = map_card where map_state = 'card';
