-- 3/12 (owner said "نفذ"): for a plot that matches the plan, the facade and "القطعة قدامها إيه؟" come from the plan.
-- ميدان and the malls are not in the plan, so the seller's choice of those stays. Plots that don't match keep the seller's answer.

-- What the plan says about one plot: facade direction, the fronts we store (FRONTS values), and the line shown to the seller.
create or replace function public._map_fronts(r public.plot_map)
returns jsonb language plpgsql immutable set search_path to '' as $$
declare v_fac text; v_dir text; v_w text; fr text[] := '{}'; ln text[] := '{}'; s text;
begin
  select f into v_fac from (select value #>> '{}' f, ordinality o from jsonb_array_elements(r.feats) with ordinality) x
    where f ~ '^(واجهة|واجهات|ناصية|دبل فيس|تربل فيس)' order by o limit 1;
  if v_fac is not null then
    v_dir := case (regexp_match(v_fac, '(بحرية|قبلية|شرقية|غربية)'))[1] when 'بحرية' then 'بحري' when 'قبلية' then 'قبلي' when 'شرقية' then 'شرقي' when 'غربية' then 'غربي' end;
    v_w := (regexp_match(v_fac, 'على شارع (\d+) م'))[1];
    if v_fac ~ '^ناصية' then fr := array_append(fr, 'ناصية'); ln := array_append(ln, 'ناصية'); end if;
    if v_fac ~ '^تربل فيس' then fr := array_append(fr, 'ناصية'); ln := array_append(ln, 'تربل فيس'); end if;
    if v_fac ~ '^دبل فيس' then ln := array_append(ln, 'دبل فيس'); end if;
  end if;
  for s in select value #>> '{}' from jsonb_array_elements(r.feats) loop
    if s like 'أمام مسجد%' then fr := array_append(fr, 'مسجد'); ln := array_append(ln, 'أمام مسجد');
    elsif s like 'أمام مدرسة%' then ln := array_append(ln, 'أمام مدرسة');
    elsif s like 'تطل على حديقة%' then fr := array_append(fr, 'حديقة'); ln := array_append(ln, 'تطل على حديقة');
    elsif s ~ '^على .* مباشرة' then fr := array_append(fr, 'محور'); ln := array_append(ln, 'على المحور مباشرة');
    elsif s like 'تطل على مساحة خضراء%' then ln := array_append(ln, 'تطل على مساحة خضراء');
    end if;
  end loop;
  return jsonb_build_object('facade', v_dir, 'street', v_w::int,
    'fronts', to_jsonb(array(select x from unnest(fr) with ordinality t(x, o) group by x order by min(o))), 'line', to_jsonb(array(select x from unnest(ln) with ordinality t(x, o) group by x order by min(o))));
end $$;
revoke all on function public._map_fronts(public.plot_map) from public, anon, authenticated;

-- Fronts to store: what the plan says, plus the seller's ميدان / mall, in the form's order.
create or replace function public._fronts_merge(p_map jsonb, p_old text)
returns text language sql immutable set search_path to '' as $$
  select nullif(array_to_string(array(select x from unnest(array['مسجد','ميدان','محور','ناصية','حديقة','مول خدمي حي','مول خدمي داخلي مجاورة']) with ordinality t(x, o)
    where x in (select jsonb_array_elements_text(p_map -> 'fronts'))
       or (x in ('ميدان','مول خدمي حي','مول خدمي داخلي مجاورة') and x = any(string_to_array(coalesce(p_old, ''), '، ')))
    order by o), '، '), '') $$;
revoke all on function public._fronts_merge(jsonb, text) from public, anon, authenticated;

create or replace function public._listings_map()
 returns trigger language plpgsql security definer set search_path to '' as $function$
declare v_plot text; v_n int; r public.plot_map; v_card jsonb; v_miss text[]; v_mf jsonb;
begin
  new.map_card := null; new.map_note := null;
  select pr.plot_number into v_plot from public.listing_private pr where pr.listing_id = new.id;
  v_miss := array_remove(array[case when new.district is null then 'الحي' end, case when new.neighborhood is null and length(public._map_digits(new.block)) < 4 then 'المجاورة' end,
    case when public._map_digits(new.block) = '' then 'البلوك' end, case when ltrim(public._map_digits(v_plot), '0') = '' then 'رقم القطعة' end], null);
  if cardinality(v_miss) > 0 then new.map_state := 'incomplete'; new.map_note := 'ناقص: ' || array_to_string(v_miss, ' و'); return new; end if;
  select count(*) into v_n from public._map_find(new.district, new.neighborhood, new.block, v_plot);
  if v_n = 0 then new.map_state := 'nomatch'; new.map_note := 'مش موجودة في المخطط'; return new; end if;
  if v_n > 1 then new.map_state := 'multi'; new.map_note := 'متطابقة مع أكتر من قطعة في المخطط'; return new; end if;
  select * into r from public._map_find(new.district, new.neighborhood, new.block, v_plot);
  if r.status = 'تحتاج مراجعة' then new.map_state := 'review'; new.map_note := 'المخطط نفسه بيقول القطعة دي تحتاج مراجعة'; return new; end if;
  if coalesce(new.area_final, new.area_orig) is not null and r.area > 0 and abs(coalesce(new.area_final, new.area_orig) - r.area) / r.area > 0.10 then
    new.map_state := 'review'; new.map_note := 'المساحة المكتوبة ' || round(coalesce(new.area_final, new.area_orig)) || ' م² والمخطط ' || round(r.area) || ' م²'; return new; end if;
  -- a clean match: the facade and the fronts come from the plan (the seller's ميدان / mall stay)
  v_mf := public._map_fronts(r);
  if v_mf ->> 'facade' is not null then new.facade := v_mf ->> 'facade'; end if;
  new.view_type := public._fronts_merge(v_mf, new.view_type);
  v_card := public._map_card(r);
  if v_card is null then new.map_state := 'nocard'; new.map_note := 'المخطط مفيهوش واجهة ومميزات كفاية'; return new; end if;
  new.map_state := 'card'; new.map_card := v_card;
  return new;
end $function$;

-- The form asks once: the drawing plus what the plan says (no plot numbers). Same hourly limit as the preview.
create or replace function public.offer_map_info(p jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_d int; v_n int; v_a numeric; v_b text; v_p text; c int; r public.plot_map;
begin
  begin
    v_d := nullif(p->>'d', '')::int; v_n := nullif(p->>'nb', '')::int; v_a := nullif(p->>'area', '')::numeric;
  exception when others then return null; end;
  v_b := left(coalesce(p->>'block', ''), 40); v_p := left(coalesce(p->>'plot', ''), 40);
  if v_d is null or v_n is null or btrim(v_p) = '' or btrim(v_b) = '' then return null; end if;
  if (select count(*) from public.map_preview_log where at > now() - interval '1 hour') >= 200 then return null; end if;
  insert into public.map_preview_log default values;
  if random() < 0.02 then delete from public.map_preview_log where at < now() - interval '1 day'; end if;
  select count(*) into c from public._map_find(v_d, v_n, v_b, v_p);
  if c <> 1 then return null; end if;
  select * into r from public._map_find(v_d, v_n, v_b, v_p);
  if r.status = 'تحتاج مراجعة' then return null; end if;
  if v_a > 0 and r.area > 0 and abs(v_a - r.area) / r.area > 0.10 then return null; end if;
  return public._map_fronts(r) || jsonb_build_object('svg', public._map_svg(r.district, r.nb, r.block_no, r.plot_no));
end $$;
revoke all on function public.offer_map_info(jsonb) from public;
grant execute on function public.offer_map_info(jsonb) to anon, authenticated;

-- The plots that already match: rewrite their facade and fronts from the plan.
update public.listings set map_state = map_state where map_state in ('card', 'nocard');
