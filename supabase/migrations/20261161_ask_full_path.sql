-- طلب "بيدوّر على قطعة" (2/12، بـ"نفذ" من صاحب المشروع): بقى يمشي في نفس سلسلة "اطلبها" بالظبط.
-- السيلز أدمن يحوّله ← تيم ليدر ← مشرف ← سيلز ← رجوع لفوق. والويب أدمن بقى يشوفه زي "اطلبها".
-- قبل كده كان عند السيلز أدمن بس، وهو اللي بيعلّم الحالات ويقفله بنفسه.
do $p$
declare d text;
  procedure_patch constant text[] := array[
    -- desk_act: التحويل بقى مسموح
    $a$ or r.stage <> 'new' or r.via = 'ask' then raise exception 'not_allowed'$a$, $b$ or r.stage <> 'new' then raise exception 'not_allowed'$b$,
    -- desk_act: الحالات للسيلز الماسك بس (زي "اطلبها")
    $a$ or (v_role in ('owner','super','sadmin') and r.via = 'ask' and r.stage <> 'closed'), false) then$a$, $b$, false) then$b$,
    $a$if r.via <> 'ask' and r.batch is null then perform public._close_legs(r.id); end if;$a$, $b$if r.batch is null then perform public._close_legs(r.id); end if;$b$,
    -- desk_act: القفل من فوق بس (واتساب لسه بيتقفل من "جديد")
    $a$(r.via in ('ask','wa') and r.stage = 'new') or (r.via = 'ask' and r.stage <> 'closed')$a$, $b$(r.via = 'wa' and r.stage = 'new')$b$];
  i int;
begin
  d := pg_get_functiondef('public.desk_act(bigint,jsonb)'::regprocedure);
  for i in 1 .. array_length(procedure_patch, 1) by 2 loop
    if (length(d) - length(replace(d, procedure_patch[i], ''))) / length(procedure_patch[i]) <> 1 then
      raise exception 'desk_act patch % not found once', (i + 1) / 2; end if;
    d := replace(d, procedure_patch[i], procedure_patch[i + 1]);
  end loop;
  execute d;

  d := pg_get_functiondef('public._can_see(public.requests)'::regprocedure);
  if (length(d) - length(replace(d, $a$when 'web' then r.via <> 'ask'$a$, ''))) / length($a$when 'web' then r.via <> 'ask'$a$) <> 1 then raise exception '_can_see patch'; end if;
  execute replace(d, $a$when 'web' then r.via <> 'ask'$a$, $b$when 'web' then true$b$);

  d := pg_get_functiondef('public._push_holds(text,bigint,public.requests)'::regprocedure);
  if (length(d) - length(replace(d, $a$    when r.via = 'ask' then p_role in ('owner','sadmin','super')
$a$, ''))) <> length($a$    when r.via = 'ask' then p_role in ('owner','sadmin','super')
$a$) then raise exception '_push_holds patch'; end if;
  execute replace(d, $a$    when r.via = 'ask' then p_role in ('owner','sadmin','super')
$a$, '');

  d := pg_get_functiondef('public._req_new()'::regprocedure);
  if (length(d) - length(replace(d, $a$case when new.via = 'ask' then '{}'::uuid[] else public._users_of('web') end$a$, ''))) / length($a$case when new.via = 'ask' then '{}'::uuid[] else public._users_of('web') end$a$) <> 1 then raise exception '_req_new patch'; end if;
  execute replace(d, $a$case when new.via = 'ask' then '{}'::uuid[] else public._users_of('web') end$a$, $b$public._users_of('web')$b$);

  d := pg_get_functiondef('public._push_new_req()'::regprocedure);
  if (length(d) - length(replace(d, $a$(p.role = 'web' and new.via <> 'ask')$a$, ''))) / length($a$(p.role = 'web' and new.via <> 'ask')$a$) <> 1 then raise exception '_push_new_req patch'; end if;
  execute replace(d, $a$(p.role = 'web' and new.via <> 'ask')$a$, $b$p.role = 'web'$b$);
end $p$;
