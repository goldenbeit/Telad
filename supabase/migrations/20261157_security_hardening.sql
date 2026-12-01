-- مراجعة الأمان (1/12): تقفيل من غير ما الموقع يتغيّر.

-- 1) الزائر يقرا من جدول القطع الأعمدة اللي الموقع بيستخدمها بس (market-ui.js و public-data.js).
--    الوصف والمستوى والملاحظات الداخلية مبقوش بيتقروا من برّه. أي عمود جديد الموقع محتاجه لازم يتضاف هنا.
revoke select on public.listings from anon, authenticated;
grant select (id, code, state, zone, district, neighborhood, block, area_orig, area_final, facade, view_type, price, paid,
  remaining, inst_left, allocated, on_list, check_paid, stage, pay, published_at, created_at, touched_at, map_card, import_id)
  on public.listings to anon, authenticated;

-- 2) حد أقصى للموقع كله في الساعة (غير الحد بتاع كل رقم)، عشان محدش يغرّق الفورمات بأرقام وهمية.
--    أعلى ساعة لحد 1/12: 5 طلبات و3 عروض. الخدمات عليها حد 100 في الساعة من قبل كده.
do $p$
declare d text; a text := $a$  if (select count(*) from public.requests where phone = v_phone and created_at > now() - interval '1 day') >= 20 then$a$;
begin
  d := pg_get_functiondef('public.submit_request(jsonb)'::regprocedure);
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'submit_request patch target not found once'; end if;
  execute replace(d, a, $b$  if (select count(*) from public.requests where via = 'form' and created_at > now() - interval '1 hour') >= 100 then
    raise exception 'site_busy' using errcode = '22023'; end if;
$b$ || a);
end $p$;
do $p$
declare d text; a text := $a$  if (select count(*) from public.listing_private pr join public.listings l on l.id = pr.listing_id$a$;
begin
  d := pg_get_functiondef('public.submit_offer(jsonb)'::regprocedure);
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'submit_offer patch target not found once'; end if;
  execute replace(d, a, $b$  if (select count(*) from public.requests where via = 'offer' and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'site_busy' using errcode = '22023'; end if;
$b$ || a);
end $p$;

-- 3) رفع الصور من الفورم: حد أقصى 300 ملف في الساعة للموقع كله (أعلى ساعة لحد 1/12: 19).
create or replace function public._upload_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(*) from storage.objects where name like 'incoming/%' and created_at > now() - interval '1 hour') < 300;
$$;
revoke all on function public._upload_ok() from public;
grant execute on function public._upload_ok() to anon, authenticated; -- قاعدة الرفع محتاجاها
alter policy "visitors upload offer photos" on storage.objects
  with check ((bucket_id = any (array['listing-photos'::text, 'allocation-letters'::text]))
    and ((storage.foldername(name))[1] = 'incoming'::text) and public._upload_ok());

-- 4) صلاحيات قديمة واسعة على جداول داخلية (كانت مقفولة فعليًا بالـRLS، دي زيادة أمان). محدش برّه بيقراهم مباشرة.
revoke all on public.listing_removals, public.price_bands, public.price_ranges, public.push_errors, public.push_out,
  public.push_state, public.push_subs, public.service_log from anon, authenticated;

-- 5) محاولات كود التفعيل: العدّ بقى خطوة واحدة جوه القاعدة، فالمحاولات اللي في نفس اللحظة متعدّيش الـ5.
--    بتستخدمها Edge Function staff-activate بس (service_role).
create or replace function public._staff_try(p_id bigint) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.staff set code_tries = code_tries + 1 where id = p_id and code_hash is not null returning code_tries into n;
  if n >= 5 then update public.staff set code_hash = null, code_expires = null, code_tries = 0 where id = p_id; end if;
  return n;
end $$;
revoke all on function public._staff_try(bigint) from public, anon, authenticated;
grant execute on function public._staff_try(bigint) to service_role;
