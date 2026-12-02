-- 2/12: أول بيان حقيقي من تليجرام نزل فاضي (الفانكشن بعتت البيانات كنص JSON مش كـobject، واتصلّحت).
-- _tg_import بقت ترفض أي بيانات مش object أو من غير src_ref بدل ما تعمل قطعة فاضية.
do $p$
declare d text := pg_get_functiondef('public._tg_import(jsonb,jsonb)'::regprocedure);
  a text := $a$if p_row ->> 'src_ref' not like 'tg:%' then raise exception 'bad_src'; end if;$a$;
begin
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception '_tg_import patch'; end if;
  execute replace(d, a, $b$if jsonb_typeof(p_row) is distinct from 'object' or jsonb_typeof(p_meta) is distinct from 'object'
     or coalesce(p_row ->> 'src_ref', '') not like 'tg:%' then raise exception 'bad_src'; end if;$b$);
end $p$;
