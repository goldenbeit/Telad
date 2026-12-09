-- سجل تعديل القطعة بالتفصيل (9/12): مين، عدّل إيه، كانت إيه وبقت إيه، امتى. للتيم ليدر فما فوق.
alter table public.listing_log add column if not exists ch jsonb;

create or replace function public._ll_money(x numeric) returns text language sql immutable set search_path to '' as $f$
  select case when x is null then null else replace(to_char(x, 'FM999,999,999,990'), ',', '.') end $f$;

create or replace function public._ll_v(x jsonb) returns text language sql immutable set search_path to '' as $f$
  select case
    when x is null or x = 'null'::jsonb then null
    when jsonb_typeof(x) = 'boolean' then case when x::text = 'true' then 'أيوه' else 'لأ' end
    when jsonb_typeof(x) = 'number' then public._ll_money((x #>> '{}')::numeric)
    when jsonb_typeof(x) = 'string' then nullif(x #>> '{}', '')
    else 'اتغيّرت' end $f$;

create or replace function public._listing_changes(o public.listings, n public.listings, op public.listing_private, np public.listing_private)
returns jsonb language plpgsql immutable set search_path to '' as $f$
declare a jsonb := '[]'::jsonb; k text; oi jsonb; ni jsonb; ol text; nl text;
  stg constant jsonb := '{"received":"مستلمة","completed":"مستكملة غير مستلمة","not_completed":"غير مستكملة"}';
  zn constant jsonb := '{"qadisiya":"القادسية","amal":"الأمل"}';
  pk constant jsonb := '{"inst_v":"قيمة القسط","completion_due":"موعد الاستكمال","completion_due_date":"تاريخ استحقاق الاستكمال","inst_first":"أول قسط","inst_last":"آخر قسط","inst_last_date":"تاريخ آخر قسط","comp_paid":"الاستكمال اتدفع","comp_value":"قيمة الاستكمال","inst_done":"الأقساط خالصة","inst_paid":"الأقساط المدفوعة","received_at":"تاريخ الاستلام"}';
  ik constant jsonb := '{"check":"شيك التقنين","waiver":"التنازل","comp":"الاستكمال","inst":"الأقساط المتبقية"}';
begin
  -- f = الحقل، a = كانت، b = بقت
  if o.paid is distinct from n.paid then a := a || jsonb_build_object('f','المطلوب دفعه','a',public._ll_money(o.paid),'b',public._ll_money(n.paid)); end if;
  if o.price is distinct from n.price then a := a || jsonb_build_object('f','السعر الكلي','a',public._ll_money(o.price),'b',public._ll_money(n.price)); end if;
  if o.area_final is distinct from n.area_final then a := a || jsonb_build_object('f','المساحة بعد التقنين','a',public._ll_money(o.area_final),'b',public._ll_money(n.area_final)); end if;
  if o.area_orig is distinct from n.area_orig then a := a || jsonb_build_object('f','أصل المساحة','a',public._ll_money(o.area_orig),'b',public._ll_money(n.area_orig)); end if;
  if o.zone is distinct from n.zone then a := a || jsonb_build_object('f','المنطقة','a',coalesce(zn->>o.zone,o.zone),'b',coalesce(zn->>n.zone,n.zone)); end if;
  if o.district is distinct from n.district then a := a || jsonb_build_object('f','الحي','a',o.district::text,'b',n.district::text); end if;
  if o.neighborhood is distinct from n.neighborhood then a := a || jsonb_build_object('f','المجاورة','a',o.neighborhood::text,'b',n.neighborhood::text); end if;
  if o.block is distinct from n.block then a := a || jsonb_build_object('f','البلوك','a',o.block,'b',n.block); end if;
  if op.plot_number is distinct from np.plot_number then a := a || jsonb_build_object('f','رقم القطعة','a',op.plot_number,'b',np.plot_number); end if;
  if o.facade is distinct from n.facade then a := a || jsonb_build_object('f','الواجهة','a',o.facade,'b',n.facade); end if;
  if o.view_type is distinct from n.view_type then a := a || jsonb_build_object('f','القطعة قدامها','a',o.view_type,'b',n.view_type); end if;
  if o.stage is distinct from n.stage then a := a || jsonb_build_object('f','حالة القطعة','a',coalesce(stg->>o.stage,o.stage),'b',coalesce(stg->>n.stage,n.stage)); end if;
  if o.on_list is distinct from n.on_list then a := a || jsonb_build_object('f','على الكشف','a',public._ll_v(to_jsonb(o.on_list)),'b',public._ll_v(to_jsonb(n.on_list))); end if;
  if o.check_paid is distinct from n.check_paid then a := a || jsonb_build_object('f','شيك التقنين مدفوع','a',public._ll_v(to_jsonb(o.check_paid)),'b',public._ll_v(to_jsonb(n.check_paid))); end if;
  if o.inst_left is distinct from n.inst_left then a := a || jsonb_build_object('f','عدد الأقساط المتبقية','a',o.inst_left::text,'b',n.inst_left::text); end if;
  -- بنود المتبقي واحد واحد
  if (o.pay->'items') is distinct from (n.pay->'items') then
    for k in select distinct e->>'k' from (
        select jsonb_array_elements(case when jsonb_typeof(o.pay->'items') = 'array' then o.pay->'items' else '[]' end) e
        union all select jsonb_array_elements(case when jsonb_typeof(n.pay->'items') = 'array' then n.pay->'items' else '[]' end)) s loop
      select e into oi from jsonb_array_elements(case when jsonb_typeof(o.pay->'items') = 'array' then o.pay->'items' else '[]' end) e where e->>'k' is not distinct from k limit 1;
      select e into ni from jsonb_array_elements(case when jsonb_typeof(n.pay->'items') = 'array' then n.pay->'items' else '[]' end) e where e->>'k' is not distinct from k limit 1;
      if (oi->'amt') is distinct from (ni->'amt') then
        a := a || jsonb_build_object('f', coalesce(ik->>k, ni->>'t', oi->>'t', k), 'a', public._ll_v(oi->'amt'), 'b', public._ll_v(ni->'amt'));
      end if;
      oi := null; ni := null;
    end loop;
  end if;
  for k in select key from (select jsonb_object_keys(coalesce(o.pay,'{}')) key union select jsonb_object_keys(coalesce(n.pay,'{}'))) s
      where key not in ('items','v','src','via','auto') order by key loop
    if (o.pay->k) is distinct from (n.pay->k) then
      a := a || jsonb_build_object('f', coalesce(pk->>k, k), 'a', public._ll_v(o.pay->k), 'b', public._ll_v(n.pay->k));
    end if;
  end loop;
  if op.owner_name is distinct from np.owner_name then a := a || jsonb_build_object('f','اسم البائع','a',op.owner_name,'b',np.owner_name); end if;
  if op.phone is distinct from np.phone then a := a || jsonb_build_object('f','رقم البائع','a',op.phone,'b',np.phone); end if;
  if op.phone2 is distinct from np.phone2 then a := a || jsonb_build_object('f','الرقم التاني','a',op.phone2,'b',np.phone2); end if;
  if o.description is distinct from n.description then
    a := a || jsonb_build_object('f','الوصف','a',left(nullif(o.description,''),200),'b',left(nullif(n.description,''),200));
  end if;
  return a;
end $f$;

revoke all on function public._ll_money(numeric), public._ll_v(jsonb),
  public._listing_changes(public.listings, public.listings, public.listing_private, public.listing_private) from public, anon, authenticated;

-- admin_update_listing: نحفظ القديم والجديد من listing_private كمان، ونسجّل التغييرات بالتفصيل
do $p$
declare d text := pg_get_functiondef('public.admin_update_listing(bigint,jsonb)'::regprocedure);
  pr text[][] := array[
    ['v_old public.listings; v_new public.listings; v_ch text;', 'v_old public.listings; v_new public.listings; v_ch text; v_op public.listing_private; v_np public.listing_private; v_cj jsonb;'],
    ['  select * into v_old from public.listings where id = p_id;', '  select * into v_old from public.listings where id = p_id;
  select * into v_op from public.listing_private where listing_id = p_id;'],
    ['  v_ch := public._listing_diff(v_old, v_new);
  insert into public.listing_log (listing_id, by_name, kind, body) values (p_id, public._actor(), ''edit'', ''عدّل بيانات القطعة'' || coalesce('': '' || v_ch, ''''));',
     '  select * into v_np from public.listing_private where listing_id = p_id;
  v_ch := public._listing_diff(v_old, v_new);
  v_cj := public._listing_changes(v_old, v_new, v_op, v_np);
  if jsonb_array_length(v_cj) > 0 then
    insert into public.listing_log (listing_id, by_name, kind, body, ch) values (p_id, public._actor(), ''edit'', ''عدّل بيانات القطعة'' || coalesce('': '' || v_ch, ''''), v_cj);
  end if;']
  ];
  i int;
begin
  for i in 1..array_length(pr, 1) loop
    if (length(d) - length(replace(d, pr[i][1], ''))) / length(pr[i][1]) <> 1 then
      raise exception 'patch % not found exactly once', i;
    end if;
    d := replace(d, pr[i][1], pr[i][2]);
  end loop;
  execute d;
end $p$;

create or replace function public.desk_listing_log(p_listing bigint)
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
begin
  if not (public._can_plots_view() or public._can_price_review()) then raise exception 'not_allowed' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('at', g.at, 'by', g.by_name, 'kind', g.kind, 'target', g.target, 'body', g.body, 'ch', g.ch) order by g.at desc)
    from public.listing_log g where g.listing_id = p_listing), '[]'::jsonb);
end $function$;
