-- 3/12 (طلب صاحب المشروع): "القطعة قدامها إيه؟" بقت اختيار متعدد. القيم بتتحفظ في view_type مفصولة بـ"، ".
-- الجديد: مسجد، ميدان، محور، ناصية، حديقة، مول خدمي حي، مول خدمي داخلي مجاورة. والقديم (شارع رئيسي، خدمات، داخلي) فاضل مقبول للقطع القديمة.
create or replace function public._fronts_ok(p text) returns boolean language sql immutable set search_path = '' as $$
  select p is null or p = '' or not exists (select 1 from unnest(string_to_array(p, '، ')) x
    where x not in ('مسجد','ميدان','محور','ناصية','حديقة','مول خدمي حي','مول خدمي داخلي مجاورة','شارع رئيسي','خدمات','داخلي')) $$;
alter table public.listings drop constraint if exists listings_view_type_check;
alter table public.listings add constraint listings_view_type_check check (public._fronts_ok(view_type));
