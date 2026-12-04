-- مميزات القطعة من مخطط العبور الجديدة (4/12، بـ"نفذ" من صاحب المشروع): للبحث في الموقع والداشبورد.
-- بتتحسب من رسمة القطع (map_plots) والخدمات (map_services) وملف المميزات (plot_map.feats)، وتتحفظ في map_traits،
-- وبتوصل للموقع جوه listings.map_card -> 'tr' (العمود متاح للزوار من قبل).
--   n  : بحري: 'x' صريح، 'e' بحري شرقي، 'w' بحري غربي (من زاوية الواجهة في الرسمة، فوق = الشمال)
--   nc : ناصية بحري            c : ناصية (أو تربل فيس)      cl : ناصية ممر (شارع منهم 8 م أو أقل)
--   g  : تطل على حديقة (اللي قدام الواجهة عبر الشارع حديقة، أو الملف بيقول كده)
--   s  : تطل على خدمات (مسجد/مدرسة/حضانة/صحي/تجاري/رياضي/استثماري/غير محددة؛ مش المرافق)
--   t  : حرف T (قدام الواجهة شارع نازل عمودي، واللي على يمينه وشماله مبني)

create table if not exists public.map_traits (
  district smallint, nb smallint, block_no smallint, plot_no text, tr jsonb not null,
  primary key (district, nb, block_no, plot_no));
alter table public.map_traits enable row level security;
revoke all on public.map_traits from public, anon, authenticated;

create or replace function public._map_traits_build() returns integer
language plpgsql security definer set search_path to '' as $$
declare v_n int;
begin
  set local statement_timeout = '600s';
  delete from public.map_traits where true;
  with b as (
    select m.district, m.nb, m.block_no, m.plot_no, m.street_w, m.facade_dir, m.geom,
      extensions.st_orientedenvelope(m.geom) e, extensions.st_centroid(m.geom) c,
      case m.facade_dir when 'بحرية' then 0 when 'شرقية' then 90 when 'قبلية' then 180 when 'غربية' then 270 end tgt,
      coalesce(pm.feats::text, '') ft
    from public.map_plots m
    left join lateral (select p.feats from public.plot_map p where p.district = m.district and p.nb = m.nb
      and p.block_no = m.block_no and p.plot_no = m.plot_no limit 1) pm on true
    where m.geom is not null),
  ed as (
    select b.district, b.nb, b.block_no, b.plot_no, b.geom, b.c, b.tgt, b.street_w, i,
      extensions.st_lineinterpolatepoint(extensions.st_makeline(extensions.st_pointn(extensions.st_exteriorring(b.e), i), extensions.st_pointn(extensions.st_exteriorring(b.e), i + 1)), 0.5) m,
      extensions.st_distance(extensions.st_pointn(extensions.st_exteriorring(b.e), i), extensions.st_pointn(extensions.st_exteriorring(b.e), i + 1)) wl
    from b, generate_series(1, 4) i),
  az as (select ed.*, degrees(extensions.st_azimuth(ed.c, ed.m)) a from ed),
  -- the facade edge: the one whose outward direction is nearest the plan's facade direction
  pick as (
    select distinct on (district, nb, block_no, plot_no) az.* from az
    where tgt is not null and street_w > 0
    order by district, nb, block_no, plot_no, least(abs(a - tgt), 360 - abs(a - tgt))),
  pr as (
    select pick.*,
      extensions.st_translate(m, sin(radians(a)) * (street_w + 4), cos(radians(a)) * (street_w + 4)) p1,
      extensions.st_translate(m, sin(radians(a)) * (street_w + 18), cos(radians(a)) * (street_w + 18)) p2,
      extensions.st_translate(m, sin(radians(a)) * (street_w + 4) + sin(radians(a + 90)) * (wl / 2 + 10), cos(radians(a)) * (street_w + 4) + cos(radians(a + 90)) * (wl / 2 + 10)) pl,
      extensions.st_translate(m, sin(radians(a)) * (street_w + 4) - sin(radians(a + 90)) * (wl / 2 + 10), cos(radians(a)) * (street_w + 4) - cos(radians(a + 90)) * (wl / 2 + 10)) pr_
    from pick),
  fr as (
    select pr.district, pr.nb, pr.block_no, pr.plot_no, pr.a,
      (select s.kind from public.map_services s where extensions.st_intersects(s.geom, pr.p1) limit 1) sk,
      exists (select 1 from public.map_plots q where extensions.st_intersects(q.geom, pr.p1)) q1,
      exists (select 1 from public.map_plots q where extensions.st_intersects(q.geom, pr.p2))
        or exists (select 1 from public.map_services s where extensions.st_intersects(s.geom, pr.p2)) h2,
      exists (select 1 from public.map_plots q where extensions.st_intersects(q.geom, pr.pl))
        or exists (select 1 from public.map_services s where extensions.st_intersects(s.geom, pr.pl)) hl,
      exists (select 1 from public.map_plots q where extensions.st_intersects(q.geom, pr.pr_))
        or exists (select 1 from public.map_services s where extensions.st_intersects(s.geom, pr.pr_)) hr
    from pr),
  -- corners: the width of each open side, to find "ناصية ممر"
  cg as (
    select ed.district, ed.nb, ed.block_no, ed.plot_no,
      bool_or(gp.d > 2 and gp.d <= 8.5) lane
    from ed join b using (district, nb, block_no, plot_no)
    cross join lateral (
      select min(extensions.st_distance(ed.m, extensions.st_intersection(r.l, q.geom))) d
      from (select extensions.st_makeline(ed.m, extensions.st_translate(ed.m, sin(extensions.st_azimuth(ed.c, ed.m)) * 60, cos(extensions.st_azimuth(ed.c, ed.m)) * 60)) l) r,
        (select geom from public.map_plots union all select geom from public.map_services) q
      where extensions.st_intersects(q.geom, r.l) and not extensions.st_equals(q.geom, ed.geom)) gp
    where b.ft ~ 'ناصية|تربل فيس'
    group by 1, 2, 3, 4),
  t as (
    select b.district, b.nb, b.block_no, b.plot_no,
      case when fr.a is null then null when fr.a >= 337.5 or fr.a < 22.5 then 'x' when fr.a >= 22.5 and fr.a < 67.5 then 'e'
           when fr.a >= 292.5 and fr.a < 337.5 then 'w' end n,
      b.ft ~ 'ناصية|تربل فيس' c,
      b.ft ~ '"(ناصية|تربل فيس)[^"]*بحرية' nc,
      b.ft ~ 'ناصية|تربل فيس' and (coalesce(cg.lane, false) or coalesce(b.street_w <= 8, false)) cl,
      coalesce(fr.sk in ('حديقة صغيرة', 'حديقة كبيرة'), false) or b.ft ~ 'تطل على حديقة' g,
      coalesce(fr.sk in ('خدمات (غير محددة)', 'تجاري / إداري', 'مسجد', 'مدرسة / تعليمي', 'صحي', 'حضانة', 'رياضي / ترفيهي', 'استثماري'), false)
        or b.ft ~ 'أمام مسجد|أمام مدرسة' s,
      coalesce(fr.sk is null and not fr.q1 and not fr.h2 and fr.hl and fr.hr, false) tt
    from b left join fr using (district, nb, block_no, plot_no) left join cg using (district, nb, block_no, plot_no))
  insert into public.map_traits (district, nb, block_no, plot_no, tr)
  select distinct on (district, nb, block_no, plot_no) district, nb, block_no, plot_no,
    jsonb_strip_nulls(jsonb_build_object('n', n, 'nc', case when c and (nc or n is not null) then true end,
      'c', case when c then true end, 'cl', case when cl then true end, 'g', case when g then true end,
      's', case when s then true end, 't', case when tt then true end))
  from t where district is not null and nb is not null and block_no is not null and plot_no is not null
  order by district, nb, block_no, plot_no;
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public._map_traits_build() from public, anon, authenticated;

-- the card carries the traits
do $p$
declare d text; n int;
begin
  d := pg_get_functiondef('public._map_card(public.plot_map)'::regprocedure);
  n := (length(d) - length(replace(d, '''top'', v_pts >= 3 and not v_mm,', ''))) / length('''top'', v_pts >= 3 and not v_mm,');
  if n <> 1 then raise exception 'map_card patch: % matches', n; end if;
  d := replace(d, '''top'', v_pts >= 3 and not v_mm,', '''top'', v_pts >= 3 and not v_mm,
    ''tr'', (select t.tr from public.map_traits t where t.district = r.district and t.nb = r.nb and t.block_no = r.block_no and t.plot_no = r.plot_no),');
  execute d;
end $p$;

-- a new plan drawing or a new plan file: rebuild the traits, then the cards
do $p$
declare d text; n int;
begin
  d := pg_get_functiondef('public.desk_map_finish()'::regprocedure);
  n := (length(d) - length(replace(d, 'delete from public.listing_map_svg where true;', ''))) / length('delete from public.listing_map_svg where true;');
  if n <> 1 then raise exception 'map_finish patch: % matches', n; end if;
  d := replace(d, 'delete from public.listing_map_svg where true;', 'perform public._map_traits_build();
  delete from public.listing_map_svg where true;');
  execute d;
end $p$;

-- the seller can say "حرف T" too (خدمات was already allowed)
create or replace function public._fronts_ok(p text) returns boolean
language sql immutable set search_path to '' as $$
  select p is null or p = '' or not exists (select 1 from unnest(string_to_array(p, '، ')) x
    where x not in ('مسجد','ميدان','محور','ناصية','حديقة','مول خدمي حي','مول خدمي داخلي مجاورة','حرف T','شارع رئيسي','خدمات','داخلي')) $$;

-- once now: the traits for the whole plan, then the cards of the matched plots
select public._map_traits_build();
update public.listings set map_state = map_state where map_state = 'card';
