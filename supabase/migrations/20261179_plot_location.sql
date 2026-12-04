-- 4/12: the team (sales admin, team leader, supervisor, sales) can fill a plot's neighborhood, block and plot number
-- from inside the requests they see; admin/super/web from the plots tab as before. The plot is matched with the plan
-- right away (the listings_map trigger), and the desk shows the result with a detailed reason and plan candidates.

-- who may change the location of a listing
create or replace function public._loc_ok(p_listing bigint) returns boolean
language sql stable security definer set search_path to '' as $$
  select public._can_plots() or public._can_edit_offer(p_listing)
    or (coalesce(public._role() in ('sadmin','tl','sup','junior','senior'), false)
        and exists (select 1 from public.requests r where r.listing_id = p_listing and public._can_see(r))); $$;
revoke all on function public._loc_ok(bigint) from public, anon, authenticated;

-- the match result for a location, with the reason in detail and candidates from the plan (team only, never the site)
create or replace function public._map_why(p_d int, p_n int, p_block text, p_plot text, p_area numeric) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare b text := public._map_digits(p_block); p text := ltrim(public._map_digits(p_plot), '0');
  v_n int; r public.plot_map; v_miss text[]; v_note text; v_list text; v_c jsonb;
begin
  v_miss := array_remove(array[case when p_d is null then 'الحي' end, case when p_n is null and length(b) < 4 then 'المجاورة' end,
    case when b = '' then 'البلوك' end, case when p = '' then 'رقم القطعة' end], null);
  if cardinality(v_miss) > 0 then return jsonb_build_object('state', 'incomplete', 'note', 'ناقص: ' || array_to_string(v_miss, ' و')); end if;
  select count(*) into v_n from public._map_find(p_d, p_n, p_block, p_plot);
  if v_n = 1 then
    select * into r from public._map_find(p_d, p_n, p_block, p_plot);
    if r.status = 'تحتاج مراجعة' then return jsonb_build_object('state', 'review', 'note', 'المخطط نفسه بيقول القطعة دي تحتاج مراجعة', 'area', r.area); end if;
    if p_area is not null and r.area > 0 and abs(p_area - r.area) / r.area > 0.10 then
      return jsonb_build_object('state', 'review', 'note', 'المساحة المكتوبة ' || round(p_area) || ' م² والمخطط ' || round(r.area) || ' م²', 'area', r.area); end if;
    return jsonb_build_object('state', 'ok', 'note', 'موجودة في المخطط', 'area', r.area);
  end if;
  if v_n > 1 then return jsonb_build_object('state', 'multi', 'note', 'متطابقة مع أكتر من قطعة في المخطط'); end if;
  -- no match: say which part is not in the plan
  if not exists (select 1 from public.plot_map where district = p_d) then
    v_note := 'الحي ' || p_d || ' مش في المخطط';
  elsif length(b) >= 4 then
    if not exists (select 1 from public.plot_map where district = p_d and (block_code = b or (length(b) = 5 and substr(b, 2, 1) = '0' and block_code = left(b, 1) || substr(b, 3)))) then
      v_note := 'كود البلوك ' || b || ' مش موجود في الحي ' || p_d;
    else
      select min(plot_no::int) || ' لـ' || max(plot_no::int) into v_list from public.plot_map
        where district = p_d and (block_code = b or (length(b) = 5 and substr(b, 2, 1) = '0' and block_code = left(b, 1) || substr(b, 3))) and plot_no ~ '^[0-9]{1,6}$';
      v_note := 'رقم القطعة ' || p || ' مش موجود في البلوك ده' || coalesce(' (أرقامه من ' || v_list || ')', ''); end if;
  elsif length(b) = 3 and left(b, 1) <> p_n::text then
    v_note := 'البلوك ' || b || ' بيبدأ برقم مجاورة غير ' || p_n;
  elsif not exists (select 1 from public.plot_map where district = p_d and nb = p_n) then
    select string_agg(n::text, '، ' order by n) into v_list from (select distinct nb n from public.plot_map where district = p_d) s;
    v_note := 'المجاورة ' || p_n || ' مش موجودة في الحي ' || p_d || ' في المخطط (الموجود: ' || coalesce(v_list, '—') || ')';
  elsif not exists (select 1 from public.plot_map where district = p_d and nb = p_n and block_no = (case when length(b) = 3 then right(b, 2) else b end)::int) then
    select string_agg(k::text, '، ' order by k) into v_list from (select distinct block_no k from public.plot_map where district = p_d and nb = p_n) s;
    v_note := 'البلوك ' || (case when length(b) = 3 then right(b, 2) else b end)::int || ' مش موجود في المجاورة ' || p_n || ' (الموجود: ' || coalesce(v_list, '—') || ')';
  else
    select min(plot_no::int) || ' لـ' || max(plot_no::int) into v_list from public.plot_map
      where district = p_d and nb = p_n and block_no = (case when length(b) = 3 then right(b, 2) else b end)::int and plot_no ~ '^[0-9]{1,6}$';
    v_note := 'رقم القطعة ' || p || ' مش موجود في البلوك ده' || coalesce(' (أرقامه من ' || v_list || ')', '');
  end if;
  -- the same plot number elsewhere in the district: likely the right neighborhood / block
  select jsonb_agg(jsonb_build_object('nb', c.nb, 'block', c.block_no, 'code', c.block_code, 'area', c.area) order by c.d, c.nb, c.block_no) into v_c from (
    select m.nb, m.block_no, m.block_code, m.area, case when p_area is null or m.area is null or m.area = 0 then 1 else abs(p_area - m.area) / m.area end d
    from public.plot_map m where m.district = p_d and m.plot_no = p order by 5, m.nb, m.block_no limit 6) c;
  return jsonb_build_object('state', 'nomatch', 'note', v_note, 'cands', coalesce(v_c, '[]'::jsonb));
end $$;
revoke all on function public._map_why(int, int, text, text, numeric) from public, anon, authenticated;

-- live check while typing (does not save)
create or replace function public.desk_map_check(p_listing bigint, p jsonb) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare l public.listings;
begin
  if not public._loc_ok(p_listing) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into l from public.listings where id = p_listing; if not found then raise exception 'listing_not_found' using errcode = '22023'; end if;
  return public._map_why(l.district, nullif(p->>'neighborhood', '')::int, nullif(btrim(coalesce(p->>'block', '')), ''),
    nullif(btrim(coalesce(p->>'plot_number', '')), ''), coalesce(l.area_final, l.area_orig));
end $$;
revoke all on function public.desk_map_check(bigint, jsonb) from public, anon;
grant execute on function public.desk_map_check(bigint, jsonb) to authenticated;

-- save the location only (neighborhood, block, plot number) and log it on the requests of the plot
create or replace function public.desk_set_location(p_listing bigint, p jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare l public.listings; v_old text; v_n int := nullif(p->>'neighborhood', '')::int;
  v_b text := nullif(btrim(coalesce(p->>'block', '')), ''); v_p text := nullif(btrim(coalesce(p->>'plot_number', '')), '');
  v_ch text[] := '{}'; v_res jsonb;
begin
  if not public._loc_ok(p_listing) then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into l from public.listings where id = p_listing for update; if not found then raise exception 'listing_not_found' using errcode = '22023'; end if;
  if l.district is null then raise exception 'not_allocated' using errcode = '22023'; end if;
  if v_n is not null and (v_n < 1 or v_n > 99) then raise exception 'bad_neighborhood' using errcode = '22023'; end if;
  if length(coalesce(v_b, '')) > 20 or length(coalesce(v_p, '')) > 20 then raise exception 'too_long' using errcode = '22023'; end if;
  select plot_number into v_old from public.listing_private where listing_id = p_listing;
  if l.neighborhood is distinct from v_n then v_ch := v_ch || ('المجاورة ' || coalesce(l.neighborhood::text, '—') || ' ← ' || coalesce(v_n::text, '—')); end if;
  if l.block is distinct from v_b then v_ch := v_ch || ('البلوك ' || coalesce(l.block, '—') || ' ← ' || coalesce(v_b, '—')); end if;
  if v_old is distinct from v_p then v_ch := v_ch || ('رقم القطعة ' || coalesce(v_old, '—') || ' ← ' || coalesce(v_p, '—')); end if;
  if cardinality(v_ch) = 0 then return public.desk_plot_map(p_listing); end if;
  -- plot number first, then the listing row, so the listings_map trigger sees all three
  update public.listing_private set plot_number = v_p where listing_id = p_listing;
  if not found then insert into public.listing_private (listing_id, plot_number) values (p_listing, v_p); end if;
  update public.listings set neighborhood = v_n, block = v_b where id = p_listing;
  update public.listings set missing = public._listing_missing(p_listing) where id = p_listing and missing is not null;
  select public.desk_plot_map(p_listing) into v_res;
  perform public._event(r.id, 'غيّر مكان القطعة: ' || array_to_string(v_ch, ' · ') || ' · المخطط: ' || coalesce(v_res->>'note', case when v_res->>'state' = 'card' then 'متطابقة والبطاقة اتعملت ✓' end, '—'))
    from public.requests r where r.listing_id = p_listing;
  return v_res;
end $$;
revoke all on function public.desk_set_location(bigint, jsonb) from public, anon;
grant execute on function public.desk_set_location(bigint, jsonb) to authenticated;

-- desk_plot_map: + the detailed reason / candidates, and the location for those who may change it
create or replace function public.desk_plot_map(p_listing bigint) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare l public.listings; v_plot text; r public.plot_map; v_why jsonb; v_ok boolean;
begin
  if not public._is_team() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into l from public.listings where id = p_listing; if not found then return null; end if;
  select plot_number into v_plot from public.listing_private where listing_id = p_listing;
  if l.map_state in ('card', 'review', 'nocard') then
    select * into r from public._map_find(l.district, l.neighborhood, l.block, v_plot) limit 1;
  end if;
  if l.map_state = 'nomatch' then v_why := public._map_why(l.district, l.neighborhood, l.block, v_plot, coalesce(l.area_final, l.area_orig)); end if;
  v_ok := l.district is not null and public._loc_ok(p_listing);
  return jsonb_build_object('state', l.map_state, 'note', coalesce(v_why->>'note', l.map_note), 'card', l.map_card, 'cands', v_why->'cands',
    'plan', case when r.plot_no is not null then jsonb_build_object('status', r.status, 'area', r.area, 'feats', r.feats) end,
    'loc', case when v_ok then jsonb_build_object('district', l.district, 'nb', l.neighborhood, 'block', l.block, 'plot', v_plot) end);
end $$;
