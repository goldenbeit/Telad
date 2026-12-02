-- استيراد القطع من جروب واتساب السيلز (2/12، بـ"نفذ" من صاحب المشروع). نفس طريق "رفع شيت" (desk_import)، بزيادة:
-- صور القطعة (الإخطار والكروكي) بتترفع خاصة على فولدر team/، ومرجع الرسالة (src_ref) عشان نفس الرسالة متترفعش مرتين،
-- وبنود المتبقي (الاستكمال والتنازل والأقساط) من الرسالة، ودالة بتعرف السيلز من رقمه أو توقيعه وتطابق القطعة مع المخطط.

alter table public.listing_private add column if not exists src_ref text;
create index if not exists listing_private_src_ref on public.listing_private (src_ref) where src_ref is not null;
alter table public.listing_imports add column if not exists src text not null default 'excel', add column if not exists wa_last timestamptz;

-- صور الاستيراد: الفريق بس، فولدر team/، ومش بتتعد على حد رفع الزوار (_upload_ok بيعد incoming/ بس).
drop policy if exists "team uploads import photos" on storage.objects;
create policy "team uploads import photos" on storage.objects for insert to authenticated
  with check ((bucket_id = any (array['listing-photos'::text, 'allocation-letters'::text])) and ((storage.foldername(name))[1] = 'team'::text) and public._is_team());

-- اسم بشكل واحد للمقارنة: من غير همزات وتاء مربوطة وألف مقصورة ورموز.
create or replace function public._wa_key(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(coalesce(p, '')), 'أإآةى', 'اااهي'), '[^ء-يa-z]', '', 'g') $$;
-- الهيكل: من غير اللقب (ا/د/م) ومن غير حروف المد، عشان "م روفيدة" = "م رفيده".
create or replace function public._wa_skel(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(public._wa_key(p), '^(ا|د|م|ا)(?=[ء-ي]{3,})', ''), '[اوي]', '', 'g') $$;
revoke all on function public._wa_key(text), public._wa_skel(text) from public, anon, authenticated;

-- السيلز اللي بعت القطعة: برقمه في الفريق الأول، وبعدين بتوقيعه. لو الرقم بتاع حساب مشرف مربوط بحساب سينيور، القطع تروح السينيور
-- (قرار 18/11: حساب المشرف ميشوفش قطع كسيلز).
create or replace function public._wa_sales(p_phone text, p_sig text) returns bigint
language plpgsql stable security definer set search_path = '' as $$
declare s public.staff; v bigint; ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'); k text := public._wa_key(p_sig); sk text := public._wa_skel(p_sig);
begin
  if ph ~ '^01[0125]\d{8}$' then
    select * into s from public.staff x where x.active and regexp_replace(coalesce(x.phone, ''), '\D', '', 'g') = ph limit 1;
    if s.id is not null then
      if s.role in ('senior', 'junior') then return s.id; end if;
      select a.id into v from public.staff a where a.id = s.alt_id and a.active and a.role in ('senior', 'junior');
      if v is not null then return v; end if;
    end if;
  end if;
  if char_length(k) >= 3 then
    select x.id into v from public.staff x where x.active and x.role in ('senior', 'junior') and public._wa_key(x.name) = k order by x.id limit 1;
    if v is not null then return v; end if;
    if char_length(sk) >= 2 and (select count(*) from public.staff x where x.active and x.role in ('senior', 'junior') and public._wa_skel(x.name) = sk) = 1 then
      return (select x.id from public.staff x where x.active and x.role in ('senior', 'junior') and public._wa_skel(x.name) = sk);
    end if;
  end if;
  return null;
end $$;
revoke all on function public._wa_sales(text, text) from public, anon, authenticated;

-- قبل الرفع: لكل قطعة من الشات: اترفعت قبل كده؟ ومين السيلز؟ ومطابقة للمخطط ولا لأ؟
create or replace function public.desk_wa_meta(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare j jsonb; out jsonb := '[]'::jsonb; sid bigint; c int; r public.plot_map; d int; n int; pl text; b text; a numeric; plan text; seen text;
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 2000 then raise exception 'too_many'; end if;
  for j in select value from jsonb_array_elements(p) loop
    seen := (select l.code from public.listing_private x join public.listings l on l.id = x.listing_id where x.src_ref = j ->> 'ref' limit 1);
    sid := public._wa_sales(j ->> 'phone', j ->> 'sig');
    d := public._imp_num(j ->> 'district')::int; n := public._imp_num(j ->> 'nb')::int; b := nullif(btrim(j ->> 'block'), ''); pl := nullif(btrim(j ->> 'plot'), '');
    a := public._imp_num(j ->> 'area');
    if d is null or n is null or b is null or pl is null then plan := 'incomplete';
    else
      select count(*) into c from public._map_find(d, n, b, pl);
      if c = 0 then plan := 'nomatch'; elsif c > 1 then plan := 'multi';
      else select * into r from public._map_find(d, n, b, pl);
        plan := case when a > 0 and r.area > 0 and abs(a - r.area) / r.area > 0.10 then 'area' else 'match' end; end if;
    end if;
    out := out || jsonb_build_object('seen', seen, 'sales_id', sid, 'sales', (select s.name from public.staff s where s.id = sid), 'plan', plan);
  end loop;
  return out;
end $$;
revoke all on function public.desk_wa_meta(jsonb) from public, anon;
grant execute on function public.desk_wa_meta(jsonb) to authenticated;

-- آخر رسالة اتعالجت من الشات (عشان المرة الجاية يبدأ من بعدها).
create or replace function public.desk_wa_last() returns timestamptz
language sql stable security definer set search_path = '' as $$
  select case when public._can_price_review() then (select max(wa_last) from public.listing_imports where src = 'wa') end $$;
revoke all on function public.desk_wa_last() from public, anon;
grant execute on function public.desk_wa_last() to authenticated;

-- _imp_listing: بنود المتبقي من الرسالة (الاستكمال والتنازل والأقساط) بتتحفظ في pay زي القطع اللي من الفورم.
do $p$
declare d text; a text := $a$  l.pay := '{"v":1,"src":"import","items":[]}'::jsonb;$a$;
begin
  d := pg_get_functiondef('public._imp_listing(jsonb)'::regprocedure);
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception '_imp_listing patch target not found once'; end if;
  execute replace(d, a, $b$  l.pay := jsonb_build_object('v', 1, 'src', 'import', 'items', coalesce((select jsonb_agg(jsonb_build_object('k', i ->> 'k', 't', left(i ->> 't', 60), 'amt', public._imp_num(i ->> 'amt')))
      from jsonb_array_elements(case when jsonb_typeof(j -> 'items') = 'array' then j -> 'items' else '[]'::jsonb end) i
      where i ->> 'k' in ('comp', 'waiver', 'inst', 'check') and public._imp_num(i ->> 'amt') between 0 and 50000000), '[]'::jsonb))
    || case when public._imp_num(j ->> 'inst_v') > 0 then jsonb_build_object('inst_v', public._imp_num(j ->> 'inst_v')) else '{}'::jsonb end
    || case when j ->> 'comp_paid' = 'true' then jsonb_build_object('comp_paid', true) else '{}'::jsonb end
    || case when j ->> 'src_ref' like 'wa:%' then jsonb_build_object('via', 'whatsapp') else '{}'::jsonb end;$b$);
end $p$;

-- desk_import: الصور ومرجع الرسالة، وعلامة إن المصدر واتساب وآخر رسالة.
do $p$
declare d text;
  pp constant text[] := array[
    $a$    insert into public.listing_private (listing_id, owner_name, phone, phone2, plot_number)
      values (lid, v_owner, ph, public._imp_phone(j ->> 'phone2'), left(nullif(btrim(j ->> 'plot'), ''), 40));$a$,
    $b$    insert into public.listing_private (listing_id, owner_name, phone, phone2, plot_number, src_ref, letter_path)
      values (lid, v_owner, ph, public._imp_phone(j ->> 'phone2'), left(nullif(btrim(j ->> 'plot'), ''), 40), left(nullif(j ->> 'src_ref', ''), 200),
        (select o.name from storage.objects o where o.bucket_id = 'allocation-letters' and o.name = j ->> 'letter' and o.name like 'team/%'));
    update public.listings set photo_path = (select o.name from storage.objects o where o.bucket_id = 'listing-photos' and o.name = j ->> 'photo' and o.name like 'team/%')
      where id = lid and j ->> 'photo' like 'team/%';$b$,
    $a$    to_sales = (select coalesce(sum(value::int), 0) from jsonb_each_text(v_by))
  where i.id = v_imp;$a$,
    $b$    to_sales = (select coalesce(sum(value::int), 0) from jsonb_each_text(v_by)),
    src = case when exists (select 1 from jsonb_array_elements(p_rows) e where e ->> 'src_ref' like 'wa:%') then 'wa' else i.src end,
    wa_last = (select max(public._wa_at(e ->> 'src_ref')) from jsonb_array_elements(p_rows) e where e ->> 'src_ref' like 'wa:%')
  where i.id = v_imp;$b$];
  i int;
begin
  d := pg_get_functiondef('public.desk_import(jsonb,text,text,bigint)'::regprocedure);
  for i in 1 .. array_length(pp, 1) by 2 loop
    if (length(d) - length(replace(d, pp[i], ''))) / length(pp[i]) <> 1 then raise exception 'desk_import patch % not found once', (i + 1) / 2; end if;
    d := replace(d, pp[i], pp[i + 1]);
  end loop;
  execute d;
end $p$;

-- الوقت من مرجع الرسالة "wa:2026-11-23T12:42:25.000Z|sender"
create or replace function public._wa_at(p text) returns timestamptz
language plpgsql immutable set search_path = '' as $$
begin return substring(p from '^wa:([^|]+)\|')::timestamptz; exception when others then return null; end $$;
revoke all on function public._wa_at(text) from public, anon, authenticated;

-- قراءة الصور بالذكاء الاصطناعي (Edge Function wa-read): مين ينفع، وحد أقصى في اليوم، وتسجيل التكلفة.
create table if not exists public.ai_calls (
  id bigserial primary key, at timestamptz not null default now(), by_uid uuid, by_name text, model text,
  input_tokens int, output_tokens int, cache_read int, cache_write int, ok boolean, note text);
alter table public.ai_calls enable row level security;
revoke all on public.ai_calls from public, anon, authenticated;

create or replace function public.desk_ai_begin() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select count(*) into n from public.ai_calls where at > now() - interval '1 day';
  if n >= 400 then raise exception 'ai_daily_cap' using errcode = '22023'; end if;
  return jsonb_build_object('ok', true, 'today', n);
end $$;
create or replace function public.desk_ai_log(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public._can_price_review() then raise exception 'not_allowed' using errcode = '42501'; end if;
  insert into public.ai_calls (by_uid, by_name, model, input_tokens, output_tokens, cache_read, cache_write, ok, note)
  values ((select auth.uid()), public._actor(), left(p ->> 'model', 60), public._imp_num(p ->> 'input')::int, public._imp_num(p ->> 'output')::int,
    public._imp_num(p ->> 'cache_read')::int, public._imp_num(p ->> 'cache_write')::int, coalesce((p ->> 'ok')::boolean, false), left(p ->> 'note', 200));
end $$;
create or replace function public.desk_ai_usage() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when public._can_price_review() then jsonb_build_object(
    'today', (select count(*) from public.ai_calls where at > now() - interval '1 day'),
    'calls30', (select count(*) from public.ai_calls where at > now() - interval '30 days'),
    'in30', (select coalesce(sum(input_tokens + coalesce(cache_read, 0) + coalesce(cache_write, 0)), 0) from public.ai_calls where at > now() - interval '30 days'),
    'out30', (select coalesce(sum(output_tokens), 0) from public.ai_calls where at > now() - interval '30 days')) end $$;
revoke all on function public.desk_ai_begin(), public.desk_ai_log(jsonb), public.desk_ai_usage() from public, anon;
grant execute on function public.desk_ai_begin(), public.desk_ai_log(jsonb), public.desk_ai_usage() to authenticated;
