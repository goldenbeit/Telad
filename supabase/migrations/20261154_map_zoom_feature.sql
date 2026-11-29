-- خريطة القطعة: الزوم الذكي لأقرب ميزة (29/11، اتعمد من موكب "الزوم الذكي في خريطة القطعة").
-- أقرب حديقة/مسجد/مدرسة (لحد 400 م) بتتلوّن أغمق وعليها لافتة "حديقة · حوالي 100 م" (مسافة تقريبية).
-- لو 150 م أو أقل: الكادر بيكبر على قد ما الميزة تظهر (لحد 175 م من المركز)، ولو كبر عن 60:
--   القطع اللي حواليها بتبقى مساحة واحدة من غير حدود بين القطع، ومن غير أسامي الخدمات.
-- لو أبعد من 150 م: الكادر زي ما هو (110 م) وسهم على الحافة بالاتجاه والمسافة.
-- سهم الشمال فوق يمين، والمقياس فوق شمال (20 / 50 / 100 م حسب الزوم). الأشكال متقصوصة على الكادر.
create or replace function public._map_svg(p_d integer, p_n integer, p_b integer, p_p text)
returns text language plpgsql stable security definer set search_path to '' as $$
declare t public.map_plots; cx float8; cy float8; R float8 := 55; k float8; env extensions.geometry; o text;
  f record; fpx float8; fpy float8; lab text; dl text; lx float8 := 0; ly float8 := 0; sb int; zoomed boolean;
  px float8; py float8; pt extensions.geometry; u text;
  gk constant text[] := array['حديقة صغيرة','حديقة كبيرة','مسجد','مدرسة / تعليمي'];
  gr constant text[] := array['شريط أخضر','حديقة صغيرة','حديقة كبيرة'];
begin
  select * into t from public.map_plots m where m.district = p_d and m.nb is not distinct from p_n and m.block_no = p_b and m.plot_no = p_p limit 1;
  if t.geom is null then return null; end if;
  cx := (extensions.st_xmin(t.geom) + extensions.st_xmax(t.geom)) / 2; cy := (extensions.st_ymin(t.geom) + extensions.st_ymax(t.geom)) / 2;
  select s.ctid id, s.kind, s.geom, extensions.st_distance(t.geom, s.geom) dist, extensions.st_closestpoint(s.geom, t.geom) cp into f
    from public.map_services s where s.kind = any(gk) and extensions.st_dwithin(t.geom, s.geom, 400)
    order by extensions.st_distance(t.geom, s.geom) limit 1;
  if f.geom is not null then
    lab := case when f.kind like 'حديقة%' then 'حديقة' when f.kind = 'مسجد' then 'مسجد' else 'مدرسة' end;
    dl := case when f.dist < 30 then 'أقل من 30 م' when f.dist <= 100 then 'حوالي ' || (round(f.dist / 10) * 10)::int || ' م'
      else 'حوالي ' || (round(f.dist / 25) * 25)::int || ' م' end;
    fpx := extensions.st_x(f.cp) - cx; fpy := cy - extensions.st_y(f.cp);
    if f.dist <= 150 then R := round(least(175, greatest(55, abs(fpx) + 22, abs(fpy) + 22))); end if;
  end if;
  k := R / 55; zoomed := R > 60;
  env := extensions.st_makeenvelope(cx - R, cy - R, cx + R, cy + R, extensions.st_srid(t.geom));
  o := format('<svg viewBox="%s %s %s %s" xmlns="http://www.w3.org/2000/svg" class="pmap" role="img" aria-label="خريطة القطعة">', -R, -R, 2 * R, 2 * R)
    || format('<rect x="%s" y="%s" width="%s" height="%s" fill="#FBF8F2"/>', -R, -R, 2 * R, 2 * R);
  -- services, cut to the frame: gardens / green strips green, the rest pale blue, the nearest feature darker
  o := o || coalesce((select string_agg(format('<path d="%s" fill="%s" stroke="%s" stroke-width="%s"/>',
      extensions.st_assvg(extensions.st_translate(g, -cx, -cy), 0, 1),
      case when hl then (case when lab = 'حديقة' then '#B5D69C' else '#BFCBEB' end) when kind = any(gr) then '#D5E6C8' else '#E6E9F2' end,
      case when hl then (case when lab = 'حديقة' then '#2F6B47' else '#22335A' end) when kind = any(gr) then '#9DC08B' else '#C5CBDA' end,
      round(((case when hl then .9 else .35 end) * k)::numeric, 2)), '')
    from (select s.kind, extensions.st_intersection(extensions.st_makevalid(s.geom), env) g, f.geom is not null and s.ctid = f.id hl
      from public.map_services s where s.geom operator(extensions.&&) env and extensions.geometrytype(s.geom) in ('POLYGON', 'MULTIPOLYGON')) z
    where not extensions.st_isempty(g)), '');
  -- the plots around, without numbers; zoomed out: one shape, no borders between plots
  if zoomed then
    begin
      u := (select format('<path d="%s" fill="#EFE8DA"/>', extensions.st_assvg(extensions.st_translate(extensions.st_intersection(
          extensions.st_union(extensions.st_makevalid(p.geom)), env), -cx, -cy), 0, 1))
        from public.map_plots p where p.geom operator(extensions.&&) env
          and not (p.district = t.district and p.nb is not distinct from t.nb and p.block_no = t.block_no and p.plot_no = t.plot_no));
    exception when others then u := null; -- a bad shape in the plan: fall back to the plots one by one, without borders
      u := '<g fill="#EFE8DA">' || coalesce((select string_agg(format('<path d="%s"/>', extensions.st_assvg(extensions.st_translate(p.geom, -cx, -cy), 0, 1)), '')
        from public.map_plots p where p.geom operator(extensions.&&) env
          and not (p.district = t.district and p.nb is not distinct from t.nb and p.block_no = t.block_no and p.plot_no = t.plot_no)), '') || '</g>';
    end;
    o := o || coalesce(u, '');
  else
    o := o || '<g fill="#EFE8DA" stroke="#D6C9B1" stroke-width=".3">' || coalesce((select string_agg(format('<path d="%s"/>',
        extensions.st_assvg(extensions.st_translate(p.geom, -cx, -cy), 0, 1)), '')
      from public.map_plots p where p.geom operator(extensions.&&) env
        and not (p.district = t.district and p.nb is not distinct from t.nb and p.block_no = t.block_no and p.plot_no = t.plot_no)), '') || '</g>';
  end if;
  o := o || format('<path d="%s" fill="#F0A63A" stroke="#15213B" stroke-width="%s" stroke-linejoin="round"/>',
    extensions.st_assvg(extensions.st_translate(t.geom, -cx, -cy), 0, 1), round((.9 * k)::numeric, 2));
  -- service names (not the green ones, not the highlighted one), only when not zoomed out
  if not zoomed then
    o := o || coalesce((select string_agg(format('<text x="%s" y="%s" class="sl">%s</text>', round(x::numeric, 1), round(y::numeric, 1), lbl), '') from (
        select (extensions.st_xmin(s.geom) + extensions.st_xmax(s.geom)) / 2 - cx x, cy - (extensions.st_ymin(s.geom) + extensions.st_ymax(s.geom)) / 2 y,
          case s.kind when 'مسجد' then 'مسجد' when 'مدرسة / تعليمي' then 'مدرسة' when 'حضانة' then 'حضانة' when 'صحي' then 'صحي'
            when 'تجاري / إداري' then 'تجاري' when 'خدمات (غير محددة)' then 'خدمات' when 'رياضي / ترفيهي' then 'نادي' end lbl
        from public.map_services s where s.geom operator(extensions.&&) env and not (f.geom is not null and s.ctid = f.id)) q
      where lbl is not null and abs(x) < R - 6 and abs(y) < R - 4), '');
  end if;
  -- the street width on the facade side
  if t.street_w > 0 and t.facade_dir is not null then
    if t.facade_dir = 'بحرية' then ly := -((extensions.st_ymax(t.geom) - cy) + t.street_w / 2); end if;
    if t.facade_dir = 'قبلية' then ly := (cy - extensions.st_ymin(t.geom)) + t.street_w / 2; end if;
    if t.facade_dir = 'شرقية' then lx := (extensions.st_xmax(t.geom) - cx) + t.street_w / 2; end if;
    if t.facade_dir = 'غربية' then lx := -((cx - extensions.st_xmin(t.geom)) + t.street_w / 2); end if;
    o := o || format('<g transform="translate(%s,%s) scale(%s)"><rect x="-6" y="-3" width="12" height="6" rx="3" fill="#15213B"/><text y="1.4" class="wl">%s م</text></g>',
      round(lx::numeric, 1), round(ly::numeric, 1), round(k::numeric, 3), round(t.street_w)::text);
  end if;
  -- the nearest feature: a label on it (in the frame), or an arrow on the edge (farther than 150 m)
  if f.geom is not null and f.dist <= 150 then
    pt := extensions.st_pointonsurface(extensions.st_intersection(extensions.st_makevalid(f.geom), env));
    px := extensions.st_x(pt) - cx; py := cy - extensions.st_y(pt);
    px := least(greatest(px, -R + 20 * k), R - 20 * k); py := least(greatest(py, -R + 16 * k), R - 7 * k);
    if abs(py) < 14 * k and abs(px) < 40 * k then py := py + (case when py >= 0 then 14 else -14 end) * k; end if;
    o := o || format('<g transform="translate(%s,%s) scale(%s)"><rect x="-19" y="-4.4" width="38" height="8.8" rx="4.4" fill="#2F6B47"/><text y="1.5" class="fl">%s · %s</text></g>',
      round(px::numeric, 1), round(py::numeric, 1), round(k::numeric, 3), lab, dl);
  elsif f.geom is not null then
    if abs(fpy) >= abs(fpx) then px := 8; py := case when fpy > 0 then R - 8.5 else -R + 18 end;
    else px := case when fpx > 0 then R - 24 else -R + 24 end; py := 0; end if;
    o := o || format('<g transform="translate(%s,%s)"><rect x="-22" y="-4.6" width="44" height="9.2" rx="4.6" fill="#2F6B47"/><text y="1.5" class="fl">%s %s · %s</text></g>',
      round(px::numeric, 1), round(py::numeric, 1),
      case when abs(fpy) >= abs(fpx) then (case when fpy > 0 then '↓' else '↑' end) else (case when fpx > 0 then '→' else '←' end) end, lab, dl);
  end if;
  -- north arrow (top right) and scale (top left)
  sb := case when R <= 70 then 20 when R <= 130 then 50 else 100 end;
  o := o || format('<g transform="translate(%s,%s) scale(%s)"><circle r="5" fill="#fff" stroke="#E7DFD0" stroke-width=".4"/><path d="M0,-3.4 L2,1.6 L0,.6 L-2,1.6Z" fill="#15213B"/><text y="8.5" class="nl">ش</text></g>',
      round((R - 7 * k)::numeric, 1), round((-R + 8 * k)::numeric, 1), round(k::numeric, 3))
    || format('<g transform="translate(%s,%s) scale(%s)"><rect x="-1.5" y="-5.5" width="%s" height="7.5" rx="2" fill="#fff" opacity=".9"/><path d="M0,0H%s" stroke="#15213B" stroke-width=".8"/><text x="%s" y="-1.6" class="nl">%s م</text></g></svg>',
      round((-R + 5 * k)::numeric, 1), round((-R + 10 * k)::numeric, 1), round(k::numeric, 3),
      round((sb / k + 3)::numeric, 2), round((sb / k)::numeric, 2), round((sb / k / 2)::numeric, 2), sb);
  return o;
end $$;
revoke all on function public._map_svg(integer, integer, integer, text) from public, anon, authenticated;

-- redraw every plot card map with the new drawing
do $r$
declare l record; v_plot text; m public.plot_map; v_svg text;
begin
  for l in select id, district, neighborhood, block from public.listings where map_state = 'card' loop
    select plot_number into v_plot from public.listing_private where listing_id = l.id;
    select * into m from public._map_find(l.district, l.neighborhood, l.block, v_plot) limit 1;
    begin
      v_svg := case when m.plot_no is not null then public._map_svg(m.district, m.nb, m.block_no, m.plot_no) end;
    exception when others then v_svg := null; raise notice 'map % kept as it was: %', l.id, sqlerrm; -- keep the old drawing
    end;
    if v_svg is not null then
      insert into public.listing_map_svg (listing_id, svg) values (l.id, v_svg) on conflict (listing_id) do update set svg = excluded.svg;
    end if;
  end loop;
end $r$;
