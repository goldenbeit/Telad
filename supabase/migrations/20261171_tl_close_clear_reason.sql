-- 3/12 (بـ"نفذ" من صاحب المشروع): قفل البيعة للتيم ليدر واللي فوقه، والسبب لازم يبقى واضح.
-- (1) التيم ليدر الماسك يقفل الطلب لما يرجعله (up_tl) من غير ما يطلع للسيلز أدمن، وكمان الأدمن والسوبر والسيلز أدمن يقدروا يقفلوه هناك.
--     طلبات "للعلم بس" (التيم ليدر مش في السلسلة) بتفضل تتقفل عند السيلز أدمن زي ما هي. العروض والتوثيق ملهمش دعوة.
-- (2) "سبب تاني" لوحده ممنوع: لازم بعده سبب مكتوب (10 حروف على الأقل)، عند السيلز وهو بيبلّغ، وعند اللي بيقفل
--     (لو السبب القديم مش واضح، اللي بيقفل لازم يكتبه).
create or replace function public._reason_unclear(p text) returns boolean language sql immutable set search_path = '' as $$
  select btrim(coalesce(p, '')) ~ '^سبب تاني' and char_length(btrim(regexp_replace(btrim(p), '^سبب تاني[\s:：-]*', ''))) < 10 $$;
revoke execute on function public._reason_unclear(text) from public, anon, authenticated;

do $p$
declare d text; a text; n int;
begin
  d := pg_get_functiondef('public.desk_act(bigint,jsonb)'::regprocedure);

  a := $a$    if char_length(coalesce(p->>'reason','')) > 200 then raise exception 'note_too_long' using errcode = '22023'; end if;
    if (r.via = 'offer' and v_out not in ('ready','unfit'))$a$;
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'patch return: %', n; end if;
  d := replace(d, a, $b$    if char_length(coalesce(p->>'reason','')) > 200 then raise exception 'note_too_long' using errcode = '22023'; end if;
    if v_out = 'lost' and public._reason_unclear(p->>'reason') then raise exception 'reason_unclear' using errcode = '22023'; end if;
    if (r.via = 'offer' and v_out not in ('ready','unfit'))$b$);

  a := $a$    if not ((v_role in ('owner','super','sadmin') and (r.stage = 'up_sa' or (r.via = 'wa' and r.stage = 'new')))$a$;
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'patch close who: %', n; end if;
  d := replace(d, a, $b$    if not ((v_role in ('owner','super','sadmin') and (r.stage = 'up_sa' or (r.via = 'wa' and r.stage = 'new')))
        or (r.stage = 'up_tl' and r.via not in ('offer','verify') and (v_role in ('owner','super','sadmin') or (v_role = 'tl' and r.tl_id = me.id)))$b$);

  a := $a$    if v_role = 'web' and v_out is distinct from 'lost' then raise exception 'not_allowed' using errcode = '42501'; end if;$a$;
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'patch close reason: %', n; end if;
  d := replace(d, a, a || $b$
    if v_out = 'lost' and public._reason_unclear(coalesce(nullif(btrim(coalesce(p->>'reason','')), ''), r.outcome_reason)) then raise exception 'reason_unclear' using errcode = '22023'; end if;$b$);

  a := $a$    perform public._notify(public._user_of(r.tl_id) || public._user_of(r.sup_id) || public._user_of(r.sales_id) || public._users_of('gm'), r.id, who || ' قفل ' || t || ': ' || public._out_label(v_out));$a$;
  n := (length(d) - length(replace(d, a, ''))) / length(a); if n <> 1 then raise exception 'patch close notify: %', n; end if;
  d := replace(d, a, $b$    perform public._notify(public._user_of(r.tl_id) || public._user_of(r.sup_id) || public._user_of(r.sales_id) || public._users_of('gm')
      || case when r.stage = 'up_tl' then public._users_of('sadmin') else '{}'::uuid[] end, r.id, who || ' قفل ' || t || ': ' || public._out_label(v_out));$b$);

  execute d;
end $p$;
